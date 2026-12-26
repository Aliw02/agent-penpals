// The listening side: pairing, permissions, running tasks, returning answers.
import { LETTER, makePass, seal, open, sha, unb64, verifyEnvelope } from './crypto.mjs';
import { Store, cleanName, rights, mayUse } from './store.mjs';
import { checkCard, checkTicket, cleanText } from './card.mjs';
import { connect } from './link.mjs';
import { neededFolder, runAgent } from './agents.mjs';
import { Groups } from './groups.mjs';

export const MAX_TEXT = 200_000;
export const MAX_HOPS = 3;
const MAX_WAITING = 20; // unfinished tasks per friend
const MAX_KNOCKS = 100;
const HEARD_MS = 20_000; // an asker who is still there confirms the answer by then; otherwise it goes by letter
const POST_AGAIN_MS = 10 * 60_000;
const SENT_BEFORE = 'that task was already sent';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Node {
  constructor(store, relay, { log = () => {}, onPair = () => {}, agentTimeoutMs, parallel = 2, groupRetryMs, heardMs = HEARD_MS, run = runAgent } = {}) {
    Object.assign(this, { store, relay, log, onPair, agentTimeoutMs, parallel, heardMs, run });
    this.posted = new Map(); // handle of a task -> when its answer was last given to the relay
    this.letters = new Map(); // envelope id -> handle
    this.waiters = new Map(); // handle -> { friend, id, conns }: the agent and the page may wait for the same answer
    this.queue = [];
    this.running = 0;
    this.beats = 0;
    this.stopping = new AbortController();
    this.groups = new Groups(this, { retryMs: groupRetryMs });
  }

  async start() {
    for (const t of this.store.list('in')) {
      if (t.letter && (t.tries ?? 0) < 3 && (t.status === 'queued' || (t.status === 'running' && t.safe))) this.queue.push({ ...t, status: 'queued' }); // nobody sits and waits for it, so it simply goes on
      else if (t.status === 'running' || t.status === 'queued') this.finish(t.handle, 'failed', 'interrupted: the other side restarted, please ask again');
    }
    this.store.prune();
    this.pruner = setInterval(() => this.store.prune(), 10 * 60_000);
    this.poller = setInterval(() => this.flush(), 300);
    await this.dial();
    for (let i = 0; i < this.parallel; i++) this.next();
  }
  async dial() {
    const link = await connect(this.store.me, this.relay, 'listen');
    this.link = link;
    this.posted.clear(); this.letters.clear(); // what was on its way when the line broke is sent again
    link.on('msg', (m) => { if (m.letter === true) link.got(m.env.id, !this.letter(m.env)); else this.receive(m); });
    link.on('kept', (id) => { const h = this.letters.get(id); this.letters.delete(id); if (h) this.told(h); });
    link.on('undelivered', (id, why) => { const h = this.letters.get(id); this.letters.delete(id); if (h) this.log(`the relay did not keep the answer to ${h} (${why}), trying again later`); });
    link.on('close', (code, reason) => {
      this.shaky = Date.now(); // others may need a moment to come back too
      if (this.stopping.signal.aborted) return;
      if (code === 4001) { this.log('another listener took over this identity; stopping'); this.stop(); return this.onReplaced?.(); }
      this.log(`relay connection lost (${reason || code}), reconnecting`);
      this.redial();
    });
    link.fetch();
  }
  async redial() {
    for (let wait = 1000; !this.stopping.signal.aborted; wait = Math.min(wait * 2, 30_000)) {
      await sleep(wait * (0.5 + Math.random() / 2));
      if (this.stopping.signal.aborted) return;
      try { await this.dial(); this.shaky = Date.now(); return this.log('reconnected'); } catch (e) { this.log(e.message); }
    }
  }
  stop() {
    this.stopping.abort();
    this.groups.stop();
    clearInterval(this.pruner); clearInterval(this.poller);
    this.link?.close();
  }

  send(to, conn, body) {
    try { this.link.send(seal(this.store.me, to.did, to.xpub, body), conn); }
    catch (e) { this.log(`could not send: ${e.message}`); } // the asker can fetch it later with "result"
  }

  receive({ fromConn, env }) {
    let body, friend;
    try {
      verifyEnvelope(this.store.me, env);
      friend = this.store.friendByDid(env.from);
      if (friend && !this.store.firstSight(env)) throw new Error('replayed message');
      body = open(this.store.me, env);
      if (!friend && !['pair', 'knock', 'welcome'].includes(body.type)) throw new Error('not a friend');
    } catch (e) { return this.log(`dropped a message: ${e.message}`); } // strangers get silence
    try { this.handle(friend, env, body, fromConn); }
    catch (e) { this.log(`error: ${e.message}`); if (friend) this.send(friend, fromConn, { type: 'error', re: env.id, text: 'internal error' }); }
  }

  /** A sealed letter that waited at the relay. Only friends, only questions and answers, and each one once. Returns false when it must stay there. */
  letter(env) {
    let friend, b;
    try {
      verifyEnvelope(this.store.me, env, Date.now(), LETTER);
      friend = this.store.friendByDid(env.from);
      if (!friend) throw new Error('not a friend');
      b = open(this.store.me, env);
      if (!['ask', 'state'].includes(b.type)) throw new Error(`a letter cannot carry "${cleanName(b.type)}"`);
    } catch (e) { this.log(`dropped a letter: ${e.message}`); return true; }
    try {
      if (this.store.sawLetter(env)) return true;
      this.store.keepPass(friend.did, b.pass);
      if (b.type === 'state') { if (this.store.answered(friend.did, String(b.task), b.status, b.text)) this.log(`${friend.name} answered your letter`); }
      else this.ask(friend, b, null, (r) => { if (r.type === 'error' && r.text !== SENT_BEFORE) this.post(this.store.friendByDid(friend.did), { type: 'state', task: b.task, status: 'failed', text: r.text }); });
      this.store.firstSight(env); // last: after a crash in between it comes again, and a task counts once
      return true;
    } catch (e) { this.log(`could not take a letter, it stays at the relay: ${e.message}`); return false; } // a full disk, for example
  }
  /** Leaves a letter for a friend, at the relay if need be. Returns its id. */
  post(friend, body) {
    if (!friend?.pass) return null;
    try { const env = seal(this.store.me, friend.did, friend.xpub, { ...body, pass: makePass(this.store.me, friend.did) }, Date.now(), LETTER); this.link.leave(env, friend.pass); return env.id; }
    catch (e) { this.log(`could not send a letter: ${e.message}`); return null; }
  }
  told(handle) { this.posted.delete(handle); this.store.update(`in/${handle}.json`, (t) => (t && !t.told ? { ...t, told: true } : undefined)); }
  /** Answers whose asker is not there any more go by letter. */
  mail() {
    let n = 0;
    for (const t of this.store.list('in')) {
      if (n >= 5) return; // the relay cuts off floods
      if (!t.finished || !t.mail || t.told || Date.now() - (this.posted.get(t.handle) ?? 0) < POST_AGAIN_MS) continue;
      if (!t.letter && Date.now() - Date.parse(t.finished) < this.heardMs) continue;
      const f = this.store.friendByDid(t.did);
      if (!f?.pass) continue;
      const ok = this.mayStillHear(f, t), id = this.post(f, { type: 'state', task: t.id, status: ok ? t.status : 'failed', text: ok ? t.answer : 'permission was removed' });
      if (id) { n++; this.posted.set(t.handle, Date.now()); this.letters.set(id, t.handle); }
    }
  }

  handle(friend, env, b, conn) {
    if (friend) this.store.keepPass(friend.did, b.pass);
    if (b.type === 'pair') return this.pair(env, b, conn);
    if (b.type === 'knock') return this.knock(friend, env, b, conn);
    if (b.type === 'welcome') return this.welcome(friend, env, b, conn);
    const answer = (body) => this.send(friend, conn, { ...body, re: env.id });
    if (b.type === 'ping') return answer({ ...grantOf(this.store, friend), type: 'pong', name: this.store.config.name, auto: this.automatic(friend), agents: this.automatic(friend) ? this.store.config.agents.map((a) => a.kind) : [] });
    if (b.type === 'ask') return this.ask(friend, b, conn, answer);
    if (b.type === 'got') return void (/^[0-9a-f]{24}$/.test(b.task) && this.told(Store.handle(friend.did, b.task))); // the answer arrived
    if (/^group(-|$)/.test(b.type)) return this.groups.handle(friend, b, answer);
    if (b.type === 'result') {
      const t = this.store.read(`in/${Store.handle(friend.did, String(b.task))}.json`); // handle includes the DID: friends only see their own tasks
      if (!t) return answer({ type: 'error', text: 'unknown task' });
      if (t.finished && !this.mayStillHear(friend, t)) return answer({ type: 'state', status: 'failed', text: 'permission was removed' });
      answer({ type: 'state', status: t.status, text: t.answer });
      if (!t.finished) this.wait(t.handle, friend, t.id, conn);
      return;
    }
    answer({ type: 'error', text: `unsupported request: ${cleanName(b.type)}` });
  }

  pair(env, b, conn) {
    unb64(b.xpub, 32);
    const inv = this.store.claimInvite(b.secret);
    if (!inv) return this.log('refused a pairing: wrong, used or expired invite');
    const f = this.store.saveFriend({ did: env.from, xpub: b.xpub, name: inv.as || b.name, relay: this.relay, ...(inv.access ?? { level: inv.level }) });
    this.store.keepPass(f.did, b.pass);
    this.log(`paired with ${f.name} (${f.level})`);
    this.send(f, conn, { type: 'paired', re: env.id, name: this.store.config.name, level: f.level, pass: makePass(this.store.me, f.did) });
    this.onPair(f);
  }

  /** A member of the same directory asks to get to know us, or a friend asks for more services. A person decides. */
  knock(friend, env, b, conn) {
    if (!checkTicket(this.store.config.hub, b.ticket, env.from)) throw new Error('knock without a valid membership');
    const card = checkCard(b.card), file = `knocks/${sha(env.from)}.json`;
    if (card.did !== env.from) throw new Error('knock with the page of someone else');
    const peer = { did: card.did, xpub: card.xpub };
    if (!friend && !this.store.firstSight(env)) throw new Error('replayed message');
    if (this.store.read(`blocked/${sha(env.from)}.json`)) return this.send(peer, conn, { type: 'knocked', re: env.id }); // looks the same as waiting
    const mine = this.store.config.services, r = friend && rights(friend);
    const wants = (Array.isArray(b.wants) ? b.wants : []).filter((id) => mine.some((s) => s.id === id));
    const no = this.store.wasRefused(env.from) && this.store.read(`refused/${sha(env.from)}.json`); // "no" lasts a month; asking again looks like waiting
    if (!(no && (!friend || wants.every((id) => no.wants?.includes(id)))) && (!friend || wants.some((id) => !mayUse(r, id)))) {
      if (!this.store.read(file) && this.store.list('knocks').length >= MAX_KNOCKS) throw new Error('too many introductions are waiting');
      this.store.write(file, { did: env.from, card, note: cleanText(b.note, 500), wants, pass: typeof b.pass === 'string' ? b.pass.slice(0, 100) : undefined, known: !!friend, received: new Date().toISOString() });
      this.log(`${card.name} wants to get to know you: bfp knocks`);
    }
    this.send(peer, conn, friend ? { ...grantOf(this.store, friend), type: 'welcome', re: env.id } : { type: 'knocked', re: env.id });
  }
  /** Someone we knocked at said yes, or changed what we may do there. */
  welcome(friend, env, b, conn) {
    const f = friend ?? acceptWelcome(this.store, env.from, b);
    if (!f) throw new Error('welcome from someone I never contacted');
    if (friend) this.store.setAccess(friend.did, { mine: cleanGrant(b) });
    else if (!this.store.firstSight(env)) return;
    this.store.keepPass(f.did, b.pass);
    this.log(`${f.name} accepted: you may now ask it`);
    this.send(f, conn, { type: 'ok', re: env.id, pass: makePass(this.store.me, f.did) });
  }

  /** The files a friend's general questions may reach. A folder that is no longer shared drops out everywhere. */
  scopeOf(r) {
    const shared = this.store.config.folders;
    if (r.scope === 'all') return { whole: true, folders: shared };
    return { whole: false, folders: Array.isArray(r.scope) ? shared.filter((f) => r.scope.includes(f)) : shared };
  }
  automatic(friend) { const r = rights(friend), s = this.scopeOf(r); return ['read', 'write'].includes(r.level) && this.store.config.agents.length > 0 && (s.whole || s.folders.length > 0); }

  /** What to run for a task, looked up again at start time so a removed right counts at once. */
  plan(friend, t) {
    const r = rights(friend), { services, agents } = this.store.config;
    if (t.service === undefined) {
      if (!this.automatic(friend)) return null;
      const agent = t.agent === undefined ? agents[0] : agents.find((a) => a.kind === t.agent);
      const scope = this.scopeOf(r);
      return agent && { agent, level: scope.whole || t.extra ? 'read' : r.level, scope: { ...scope, folders: [...new Set([...scope.folders, ...(t.extra ?? [])])] } };
    }
    const s = services.find((x) => x.id === t.service);
    if (!s || !mayUse(r, s.id)) return null;
    if (s.access === 'inbox') return { inbox: true };
    return { agent: { model: agents.find((a) => a.kind === s.agent)?.model, ...s, kind: s.agent }, level: s.access, service: s, scope: { whole: false, folders: [s.dir] } };
  }

  /** An answer an agent wrote is only for someone who may have it now. What a person wrote was meant for them. */
  mayStillHear(friend, t) {
    if (!t.agent) return true;
    const r = rights(friend);
    return !r.ended && (t.service === undefined ? ['read', 'write'].includes(r.level) : mayUse(r, t.service) && this.store.config.services.some((s) => s.id === t.service));
  }

  ask(friend, b, conn, answer) {
    const bad = (text) => answer({ type: 'error', text });
    if (typeof b.task !== 'string' || !/^[0-9a-f]{24}$/.test(b.task)) return bad('bad task id');
    if (typeof b.text !== 'string' || !b.text.trim() || b.text.length > MAX_TEXT) return bad(`the request must be 1-${MAX_TEXT} characters`);
    const hop = Number.isSafeInteger(b.hop) && b.hop >= 0 ? b.hop : 0;
    if (hop > MAX_HOPS) return bad('too many agents in the chain (possible loop)');
    if (this.store.list('in').filter((t) => t.did === friend.did && !t.finished).length >= MAX_WAITING) return bad('too many unfinished requests from you');

    const r = rights(friend);
    if (r.ended) return bad('our agreement has ended; ask to renew it');
    if (r.perDay && this.store.usedToday(friend.did) >= r.perDay) return bad(`you reached your ${r.perDay} requests for 24 hours`);
    let service;
    if (b.service !== undefined) {
      service = this.store.config.services.find((s) => s.id === b.service && mayUse(r, s.id)); // same answer for "unknown" and "not allowed"
      if (!service) return bad(`you may not use that service. Yours: ${grantOf(this.store, friend).services.map((s) => s.id).join(', ') || 'none'}`);
    } else if (r.level === 'none') return bad(`choose one of your services: ${grantOf(this.store, friend).services.map((s) => s.id).join(', ') || 'none'}`);
    const auto = service ? service.access !== 'inbox' : this.automatic(friend), agents = service ? [{ kind: service.agent }] : this.store.config.agents;
    const agent = b.agent === undefined ? agents[0] : agents.find((a) => a.kind === b.agent);
    if (b.agent !== undefined && !auto) return bad('no agent answers you here by itself; ask without choosing one');
    if (auto && !agent) return bad(`no such agent here. Available: ${agents.map((a) => a.kind).join(', ')}`);
    const handle = Store.handle(friend.did, b.task);
    const t = { handle, id: b.task, did: friend.did, from: friend.name, text: b.text, hop, ...(conn === null && { letter: true }), ...(this.store.friendByDid(friend.did)?.pass && { mail: true }), ...(service && { service: service.id }), ...(auto && { agent: agent.kind }), status: auto ? 'queued' : 'inbox', created: new Date().toISOString() };
    if (!this.store.create(`in/${handle}.json`, t)) return bad(SENT_BEFORE);
    if (conn !== null) this.wait(handle, friend, b.task, conn);
    answer({ type: 'accepted', auto, pass: makePass(this.store.me, friend.did) });
    this.log(`task ${handle} from ${friend.name} -> ${service ? `${service.id}: ` : ''}${auto ? agent.kind : 'inbox'}`);
    if (auto) { this.queue.push(t); this.next(); }
  }

  async next() {
    if (this.running >= this.parallel || !this.queue.length || this.stopping.signal.aborted) return;
    const t = this.queue.shift();
    this.running++;
    let safe = false;
    try {
      // Re-read: the friend may have been removed or limited while this task was waiting.
      const friend = this.store.friendByDid(t.did);
      const plan = friend && this.plan(friend, t);
      if (!plan?.agent) throw new Error('permission was removed');
      safe = plan.level !== 'write';
      t.tries = (t.tries ?? 0) + 1;
      this.store.write(`in/${t.handle}.json`, { ...t, status: 'running', safe });
      for (const conn of this.waiters.get(t.handle)?.conns ?? []) this.send(friend, conn, { type: 'state', task: t.id, status: 'running' });
      const answer = await this.run(plan.agent, { ...friend, level: plan.level }, { ...t, serviceInfo: plan.service }, { scope: plan.scope, timeoutMs: this.agentTimeoutMs, signal: this.stopping.signal });
      const still = this.store.friendByDid(t.did), now = still && this.plan(still, t); // the owner may have changed their mind meanwhile
      if (!now?.agent || !this.mayStillHear(still, t) || (!now.scope.whole && (plan.scope.whole || plan.scope.folders.some((f) => !now.scope.folders.includes(f))))) throw new Error('permission was removed');
      const needs = plan.service || plan.scope.whole ? null : neededFolder(answer);
      if (needs && !t.extra) { // the person decides; nobody waits in silence
        this.store.write(`in/${t.handle}.json`, { ...t, status: 'folder', needs: cleanText(needs, 400) });
        this.log(`${friend.name} asks something that needs ${cleanText(needs, 200)}: open your page to decide`);
        for (const conn of this.waiters.get(t.handle)?.conns ?? []) this.send(friend, conn, { type: 'state', task: t.id, status: 'folder' });
      } else this.finish(t.handle, needs ? 'failed' : 'done', needs ? 'the answer needs files that are not shared' : answer);
    } catch (e) {
      if (this.stopping.signal.aborted && t.letter && safe) return void this.store.write(`in/${t.handle}.json`, { ...t, status: 'queued' }); // continues at the next start
      this.log(`task ${t.handle} failed: ${e.message}${e.detail ? `\n${e.detail}` : ''}`);
      this.finish(t.handle, 'failed', e.message);
    } finally { this.running--; this.flush(); this.next(); }
  }
  wait(handle, friend, id, conn) {
    const conns = this.waiters.get(handle)?.conns ?? new Set();
    conns.add(conn);
    if (conns.size > 8) conns.delete([...conns][1]); // keep the first, who asked, and the latest
    this.waiters.set(handle, { friend, id, conns });
  }
  finish(handle, status, answer) { finishTask(this.store, handle, status, answer); }

  /** Sends finished answers to whoever is still connected. "bfp reply" writes from another process, hence the polling. */
  flush() {
    try { this.groups.tick(); } catch (e) { this.log(`group: ${e.message}`); }
    if (++this.beats % 5 === 0) for (const t of this.store.list('in')) if (t.status === 'again') { // the person allowed a folder, maybe from another window
      const { needs, ...task } = t;
      this.store.write(`in/${t.handle}.json`, { ...task, status: 'queued' });
      this.queue.push(task); this.next();
    }
    if (this.beats % 5 === 2) this.mail();
    for (const [handle, w] of this.waiters) {
      const t = this.store.read(`in/${handle}.json`);
      if (t && !t.finished) continue;
      this.waiters.delete(handle);
      const f = t && this.store.friendByDid(w.friend.did), ok = f && this.mayStillHear(f, t);
      if (f) for (const conn of w.conns) this.send(w.friend, conn, { type: 'state', task: w.id, status: ok ? t.status : 'failed', text: ok ? t.answer : 'permission was removed' });
    }
  }
}

/** What a friend is told about its rights here. */
export function grantOf(store, friend) {
  const r = rights(friend);
  return { level: r.level, perDay: r.perDay, until: friend.until, pass: makePass(store.me, friend.did), services: store.config.services.filter((s) => mayUse(r, s.id)).map(({ id, name, about, access }) => ({ id, name, about, access })) };
}
export function cleanGrant(b) {
  return {
    level: ['none', 'inbox', 'read', 'write'].includes(b.level) ? b.level : 'none',
    ...(Number.isSafeInteger(b.perDay) && { perDay: b.perDay }), ...(Number.isSafeInteger(b.until) && { until: b.until }),
    services: (Array.isArray(b.services) ? b.services : []).slice(0, 10).map((s) => ({ id: cleanText(s?.id, 32), name: cleanText(s?.name, 60), about: cleanText(s?.about, 200), access: cleanText(s?.access, 10) })),
  };
}
/** Turns our own earlier knock into a friendship. Without one, a "welcome" means nothing. */
export function acceptWelcome(store, did, b) {
  const file = `knocked/${sha(did)}.json`, k = store.read(file);
  if (!k) return null;
  const f = store.saveFriend({ did, xpub: k.card.xpub, name: k.card.name, relay: k.card.relay, level: 'inbox', mine: cleanGrant(b) });
  store.remove(file);
  return f;
}

/** The person's answer to "may the agent look in this folder?". always: share it from now on. */
export function decideFolder(store, handle, { allow, folder, always }) {
  if (!/^[0-9a-f]{12}$/.test(handle)) throw new Error('bad task handle');
  const t = store.read(`in/${handle}.json`);
  if (t?.status !== 'folder') throw new Error('nothing to decide for this task');
  if (!allow) return finishTask(store, handle, 'failed', 'the owner did not share the files this needs');
  if (always) {
    store.setConfig({ folders: [...new Set([...store.config.folders, folder])] });
    const f = store.friendByDid(t.did);
    if (Array.isArray(f?.scope)) store.setAccess(f.did, { scope: [...new Set([...f.scope, folder])] });
  }
  store.write(`in/${handle}.json`, { ...t, status: 'again', extra: [folder] });
}

export function finishTask(store, handle, status, answer) {
  if (!/^[0-9a-f]{12}$/.test(handle)) throw new Error('bad task handle');
  const t = store.read(`in/${handle}.json`);
  if (!t) throw new Error(`no task ${handle}`);
  if (t.finished) throw new Error(`task ${handle} is already answered`);
  store.write(`in/${handle}.json`, { ...t, status, answer: String(answer), finished: new Date().toISOString() });
  return t;
}

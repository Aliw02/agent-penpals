// The listening side: pairing, permissions, running tasks, returning answers.
import { seal, open, unb64, verifyEnvelope } from './crypto.mjs';
import { Store, cleanName } from './store.mjs';
import { connect } from './link.mjs';
import { runAgent } from './agents.mjs';

export const MAX_TEXT = 200_000;
export const MAX_HOPS = 3;
const MAX_WAITING = 20; // unfinished tasks per friend
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Node {
  constructor(store, relay, { log = () => {}, onPair = () => {}, agentTimeoutMs, parallel = 2 } = {}) {
    Object.assign(this, { store, relay, log, onPair, agentTimeoutMs, parallel });
    this.waiters = new Map(); // handle -> { friend, conn, id }
    this.queue = [];
    this.running = 0;
    this.stopping = new AbortController();
  }

  async start() {
    for (const t of this.store.list('in')) {
      if (t.status === 'running' || t.status === 'queued') this.finish(t.handle, 'failed', 'interrupted: the other side restarted, please ask again');
    }
    this.store.prune();
    this.pruner = setInterval(() => this.store.prune(), 10 * 60_000);
    this.poller = setInterval(() => this.flush(), 300);
    await this.dial();
  }
  async dial() {
    const link = await connect(this.store.me, this.relay, 'listen');
    this.link = link;
    link.on('msg', (m) => this.receive(m));
    link.on('close', (code, reason) => {
      if (this.stopping.signal.aborted) return;
      if (code === 4001) { this.log('another listener took over this identity; stopping'); this.stop(); return this.onReplaced?.(); }
      this.log(`relay connection lost (${reason || code}), reconnecting`);
      this.redial();
    });
  }
  async redial() {
    for (let wait = 1000; !this.stopping.signal.aborted; wait = Math.min(wait * 2, 30_000)) {
      await sleep(wait * (0.5 + Math.random() / 2));
      if (this.stopping.signal.aborted) return;
      try { await this.dial(); return this.log('reconnected'); } catch (e) { this.log(e.message); }
    }
  }
  stop() {
    this.stopping.abort();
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
      if (!friend && body.type !== 'pair') throw new Error('not a friend');
    } catch (e) { return this.log(`dropped a message: ${e.message}`); } // strangers get silence
    try { this.handle(friend, env, body, fromConn); }
    catch (e) { this.log(`error: ${e.message}`); if (friend) this.send(friend, fromConn, { type: 'error', re: env.id, text: 'internal error' }); }
  }

  handle(friend, env, b, conn) {
    if (b.type === 'pair') return this.pair(env, b, conn);
    const answer = (body) => this.send(friend, conn, { ...body, re: env.id });
    if (b.type === 'ping') return answer({ type: 'pong', name: this.store.config.name, level: friend.level, auto: this.automatic(friend), agents: this.automatic(friend) ? this.store.config.agents.map((a) => a.kind) : [] });
    if (b.type === 'ask') return this.ask(friend, b, conn, answer);
    if (b.type === 'result') {
      const t = this.store.read(`in/${Store.handle(friend.did, String(b.task))}.json`); // handle includes the DID: friends only see their own tasks
      if (!t) return answer({ type: 'error', text: 'unknown task' });
      answer({ type: 'state', status: t.status, text: t.answer });
      if (!t.finished) this.waiters.set(t.handle, { friend, conn, id: t.id });
      return;
    }
    answer({ type: 'error', text: `unsupported request: ${cleanName(b.type)}` });
  }

  pair(env, b, conn) {
    unb64(b.xpub, 32);
    const inv = this.store.claimInvite(b.secret);
    if (!inv) return this.log('refused a pairing: wrong, used or expired invite');
    const f = this.store.saveFriend({ did: env.from, xpub: b.xpub, name: inv.as || b.name, relay: this.relay, level: inv.level });
    this.log(`paired with ${f.name} (${f.level})`);
    this.send(f, conn, { type: 'paired', re: env.id, name: this.store.config.name, level: f.level });
    this.onPair(f);
  }

  automatic(friend) { return friend.level !== 'inbox' && this.store.config.agents.length > 0; }

  ask(friend, b, conn, answer) {
    const bad = (text) => answer({ type: 'error', text });
    if (typeof b.task !== 'string' || !/^[0-9a-f]{24}$/.test(b.task)) return bad('bad task id');
    if (typeof b.text !== 'string' || !b.text.trim() || b.text.length > MAX_TEXT) return bad(`the request must be 1-${MAX_TEXT} characters`);
    const hop = Number.isSafeInteger(b.hop) && b.hop >= 0 ? b.hop : 0;
    if (hop > MAX_HOPS) return bad('too many agents in the chain (possible loop)');
    if (this.store.list('in').filter((t) => t.did === friend.did && !t.finished).length >= MAX_WAITING) return bad('too many unfinished requests from you');

    const auto = this.automatic(friend), agents = this.store.config.agents;
    const agent = b.agent === undefined ? agents[0] : agents.find((a) => a.kind === b.agent);
    if (b.agent !== undefined && !auto) return bad('no agent answers you here by itself; ask without choosing one');
    if (auto && !agent) return bad(`no such agent here. Available: ${agents.map((a) => a.kind).join(', ')}`);
    const handle = Store.handle(friend.did, b.task);
    const t = { handle, id: b.task, did: friend.did, from: friend.name, text: b.text, hop, ...(auto && { agent: agent.kind }), status: auto ? 'queued' : 'inbox', created: new Date().toISOString() };
    if (!this.store.create(`in/${handle}.json`, t)) return bad('that task was already sent');
    this.waiters.set(handle, { friend, conn, id: b.task });
    answer({ type: 'accepted', auto });
    this.log(`task ${handle} from ${friend.name} -> ${auto ? agent.kind : 'inbox'}`);
    if (auto) { this.queue.push(t); this.next(); }
  }

  async next() {
    if (this.running >= this.parallel || !this.queue.length || this.stopping.signal.aborted) return;
    const t = this.queue.shift();
    this.running++;
    try {
      // Re-read: the friend may have been removed or limited while this task was waiting.
      const friend = this.store.friendByDid(t.did);
      if (!friend || !this.automatic(friend)) throw new Error('permission was removed');
      const agent = this.store.config.agents.find((a) => a.kind === t.agent);
      if (!agent) throw new Error(`${t.agent} no longer answers here`);
      this.store.write(`in/${t.handle}.json`, { ...t, status: 'running' });
      this.finish(t.handle, 'done', await runAgent(agent, friend, t, { timeoutMs: this.agentTimeoutMs, signal: this.stopping.signal }));
    } catch (e) {
      this.log(`task ${t.handle} failed: ${e.message}${e.detail ? `\n${e.detail}` : ''}`);
      this.finish(t.handle, 'failed', e.message);
    } finally { this.running--; this.flush(); this.next(); }
  }
  finish(handle, status, answer) { finishTask(this.store, handle, status, answer); }

  /** Sends finished answers to whoever is still connected. "bfp reply" writes from another process, hence the polling. */
  flush() {
    for (const [handle, w] of this.waiters) {
      const t = this.store.read(`in/${handle}.json`);
      if (t && !t.finished) continue;
      this.waiters.delete(handle);
      if (t && this.store.friendByDid(w.friend.did)) this.send(w.friend, w.conn, { type: 'state', task: w.id, status: t.status, text: t.answer });
    }
  }
}

export function finishTask(store, handle, status, answer) {
  if (!/^[0-9a-f]{12}$/.test(handle)) throw new Error('bad task handle');
  const t = store.read(`in/${handle}.json`);
  if (!t) throw new Error(`no task ${handle}`);
  if (t.finished) throw new Error(`task ${handle} is already answered`);
  store.write(`in/${handle}.json`, { ...t, status, answer: String(answer), finished: new Date().toISOString() });
  return t;
}

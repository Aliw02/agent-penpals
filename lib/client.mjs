// The asking side: accept an invite, ask, fetch results, ping.
import { randomBytes } from 'node:crypto';
import { seal, open, verifyEnvelope, randomId, didToKey, unb64, sha, signJson } from './crypto.mjs';
import { connect, relayUrl } from './link.mjs';
import { MAX_HOPS, MAX_TEXT, acceptWelcome, cleanGrant, grantOf } from './node.mjs';
import { checkCard, cleanText, makeCard, searchCards } from './card.mjs';

export class BfpError extends Error { constructor(code, message, extra) { super(message); this.code = code; Object.assign(this, extra); } }

const PREFIX = 'bfp2-invite:';
/** The code stands after "#", so browsers never send it to the server. */
export const inviteLink = (relay, code) => { const u = new URL(relay); return `${u.protocol === 'wss:' ? 'https' : 'http'}://${u.host}/#${code}`; };
export function createInvite(store, relay, { as, minutes = 10, ...access }) {
  const secret = randomBytes(24).toString('base64url'), exp = Date.now() + minutes * 60_000;
  store.addInvite(secret, { access, as, exp });
  const c = { d: store.me.did, x: store.me.xpub, r: relayUrl(relay), s: secret, e: exp, n: store.config.name };
  const text = PREFIX + Buffer.from(JSON.stringify(c)).toString('base64url');
  return { secret, code: text, link: inviteLink(c.r, text), expires: new Date(exp).toISOString() };
}
export function readInvite(code, { allowExpired = false } = {}) {
  let c;
  try {
    if (!code.includes(PREFIX)) throw 0;
    c = JSON.parse(unb64(code.trim().split(PREFIX)[1]).toString('utf8'));
    didToKey(c.d); unb64(c.x, 32); relayUrl(c.r); unb64(c.s, 24);
  } catch { throw new BfpError('bad_invite', 'this invite code is not complete or not valid'); }
  if (!allowExpired && c.e < Date.now()) throw new BfpError('expired', 'this invite has expired, ask for a new one');
  return c;
}

/** Opens a connection to one peer. next(ms) returns its next valid message. */
async function talk(store, peer) {
  const link = await connect(store.me, peer.relay).catch((e) => { throw new BfpError('relay', e.message); });
  const inbox = [], seen = new Set();
  let wake = () => {};
  const put = (x) => { inbox.push(x); wake(); };
  link.on('msg', ({ env }) => {
    try {
      verifyEnvelope(store.me, env);
      if (env.from !== peer.did || seen.has(env.id)) return;
      seen.add(env.id);
      put(open(store.me, env));
    } catch { /* not from our friend: ignore */ }
  });
  link.on('undelivered', () => put(new BfpError('offline', `${peer.name} is offline: Penpals is not running there`)));
  link.on('close', () => put(new BfpError('relay', 'the relay connection was lost')));
  return {
    close: link.close,
    send(body) { const env = seal(store.me, peer.did, peer.xpub, body); link.send(env); return env.id; },
    async next(ms) {
      if (!inbox.length) await new Promise((r) => { const t = setTimeout(r, Math.max(0, ms)); wake = () => { clearTimeout(t); r(); }; });
      const m = inbox.shift();
      if (m instanceof BfpError) throw m;
      return m ?? null;
    },
  };
}

/** body may be a function: it is called when the connection stands, right before sending, and may still refuse. */
export async function request(store, peer, body, fn, ms = 15_000) {
  const t = await talk(store, peer);
  try {
    const id = t.send(typeof body === 'function' ? body() : body), end = Date.now() + ms;
    for (;;) {
      const m = await t.next(end - Date.now());
      if (!m) throw new BfpError('no_answer', `no answer from ${peer.name}. It may be offline, its clock may be wrong, or it no longer has you as a friend`);
      if (m.re !== id) continue;
      if (m.type === 'error') throw new BfpError('refused', `${peer.name} refused: ${m.text}`, { why: m.why });
      return await fn(m, t);
    }
  } finally { t.close(); }
}

export async function accept(store, code, { as, level = 'inbox', ...access } = {}) {
  const c = readInvite(code);
  if (c.d === store.me.did) throw new BfpError('bad_invite', 'this is your own invite; run accept on the other machine');
  const peer = { did: c.d, xpub: c.x, relay: c.r, name: as || c.n };
  return request(store, peer, { type: 'pair', secret: c.s, xpub: store.me.xpub, name: store.config.name }, (m) => {
    if (m.type !== 'paired') throw new BfpError('protocol', 'unexpected answer');
    return { friend: store.saveFriend({ ...peer, level, ...access }), myLevelThere: m.level };
  }).catch((e) => { throw e.code === 'no_answer' ? new BfpError('no_answer', 'pairing was not confirmed: the invite may be used or expired. Make a new one and try again') : e; });
}

export const ping = (store, friend) => {
  const t0 = Date.now();
  return request(store, friend, { type: 'ping' }, (m) => ({ friend: friend.name, ms: Date.now() - t0, myLevelThere: m.level, automatic: m.auto, agents: m.agents ?? [], ...(() => { const mine = cleanGrant(m); store.setAccess(friend.did, { mine }); return { services: mine.services, perDay: mine.perDay, until: mine.until }; })() }));
};

function record(store, friend, id, text, m, extra) {
  const finished = m.status === 'done' || m.status === 'failed';
  const r = { task: id, friend: friend.name, status: finished ? m.status : 'pending', ...(finished && { answer: m.text }), ...(m.status === 'folder' && { note: `The owner of ${friend.name} must first allow a folder this needs` }) };
  store.write(`out/${id}.json`, { ...store.read(`out/${id}.json`), id, did: friend.did, friend: friend.name, text, status: r.status, answer: r.answer, waits: finished ? undefined : m.status, ...extra });
  return r;
}
async function waitDone(store, friend, id, text, t, waitMs, first = {}) {
  const end = Date.now() + waitMs;
  let last = first;
  record(store, friend, id, text, last); // the page shows who has it now
  while (Date.now() < end) {
    const m = await t.next(end - Date.now()).catch((e) => { if (e.code === 'relay') return null; throw e; });
    if (!m) break;
    if (m.type !== 'state' || m.task !== id) continue;
    if (m.status === 'done' || m.status === 'failed') return record(store, friend, id, text, m);
    last = m; // "running", or "folder": the owner has to decide first
    record(store, friend, id, text, m);
  }
  return record(store, friend, id, text, last);
}

export async function ask(store, friend, text, { waitMs = 90_000, agent, service, onAccepted = () => {}, hop = Number(process.env.BFP_HOP ?? -1) + 1 } = {}) {
  if (!text?.trim()) throw new BfpError('usage', 'the request is empty');
  if (text.length > MAX_TEXT) throw new BfpError('usage', `the request is longer than ${MAX_TEXT} characters`);
  if (hop > MAX_HOPS) throw new BfpError('refused', 'too many agents in the chain (possible loop)');
  const id = randomId();
  record(store, friend, id, text, {}, { created: new Date().toISOString(), service });
  return request(store, friend, { type: 'ask', task: id, text, hop, agent, service }, (m, t) => { onAccepted({ task: id, auto: m.auto }); return waitDone(store, friend, id, text, t, waitMs, { status: m.auto ? 'queued' : 'inbox' }); })
    .catch((e) => { if (['offline', 'refused'].includes(e.code)) store.remove(`out/${id}.json`); else e.task = id; throw e; });
}

export async function result(store, id, { waitMs = 0 } = {}) {
  const o = /^[0-9a-f]{24}$/.test(id) ? store.read(`out/${id}.json`) : null;
  if (!o) throw new BfpError('usage', `I never sent a task ${id}`);
  if (o.status !== 'pending') return { task: id, friend: o.friend, status: o.status, answer: o.answer };
  const friend = store.friendByDid(o.did);
  if (!friend) throw new BfpError('usage', `${o.friend} is no longer a friend`);
  return request(store, friend, { type: 'result', task: id }, async (m, t) => {
    const r = record(store, friend, id, o.text, m);
    return r.status === 'pending' && waitMs > 0 ? waitDone(store, friend, id, o.text, t, waitMs, m) : r;
  });
}

// ---- the directory ----
const HUB_PREFIX = 'bfp2-hub:';
export const isHubInvite = (code) => String(code).includes(HUB_PREFIX);
export function hubInviteCode({ secret, hub, title }, relay) {
  const u = new URL(relayUrl(relay));
  const code = HUB_PREFIX + Buffer.from(JSON.stringify({ r: u.href, k: hub, s: secret, n: title })).toString('base64url');
  return { code, link: inviteLink(u.href, code) };
}
export function readHubInvite(text) {
  try {
    const c = JSON.parse(unb64(text.trim().split(HUB_PREFIX)[1]).toString('utf8'));
    didToKey(c.k); unb64(c.s, 24);
    return { ...c, r: relayUrl(c.r) };
  } catch { throw new BfpError('bad_invite', 'this invitation is not complete or not valid'); }
}

async function hubCall(store, action, payload = {}, relay = store.config.relay) {
  if (!relay) throw new BfpError('usage', 'you are not in a directory yet; join with an invitation link');
  const u = new URL(relay), base = `${u.protocol === 'wss:' ? 'https' : 'http'}://${u.host}`;
  const me = store.me, ts = Date.now(), nonce = randomId(), data = JSON.stringify(payload);
  const sig = signJson(me, ['bfp2-hub', u.host, action, me.did, ts, nonce, data]);
  let r, out;
  try {
    r = await fetch(`${base}/hub/${action}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ did: me.did, ts, nonce, data, sig }), signal: AbortSignal.timeout(20_000) });
    out = await r.json();
  } catch (e) { throw new BfpError('hub', `cannot reach the directory at ${u.host}: ${e.cause?.message ?? e.message}`); }
  if (!r.ok) throw new BfpError('hub', out?.error ?? `the directory answered ${r.status}`);
  return out;
}

export async function hubJoin(store, text) {
  const c = readHubInvite(text);
  const r = await hubCall(store, 'join', { secret: c.s, card: makeCard(store, c.r) }, c.r);
  store.setConfig({ relay: c.r, hub: c.k, hubTitle: cleanText(r.title, 60), ticket: r.ticket });
  return { title: cleanText(r.title, 60) };
}
/** Publishes the current page and renews the membership ticket. */
export async function publish(store) {
  if (!store.config.hub) return false;
  const { ticket } = await hubCall(store, 'publish', { card: makeCard(store, store.config.relay) });
  store.setConfig({ ticket });
  return true;
}
export async function hubInvite(store) { return hubInviteCode(await hubCall(store, 'invite'), store.config.relay); }
export async function hubLeave(store) { await hubCall(store, 'leave'); store.setConfig({ hub: undefined, ticket: undefined }); }
export async function find(store, query = '') {
  const { pages } = await hubCall(store, 'list');
  const good = pages.flatMap((p) => { try { return [{ ...checkCard(p), online: p.online === true }]; } catch { return []; } }); // the agent signed it, not the directory
  for (const c of good) { const f = store.friendByDid(c.did); if (f && f.page !== c.name) store.setAccess(f.did, { page: c.name }); } // friends keep their local name, but follow renames
  return searchCards(good, query).map((c) => ({ ...c, me: c.did === store.me.did, friend: !!store.friendByDid(c.did), asked: !!store.read(`knocked/${sha(c.did)}.json`) }));
}
export async function page(store, ref) {
  const c = (await find(store)).find((x) => x.did === ref || x.name === ref);
  if (!c) throw new BfpError('usage', `nobody called "${ref}" in the directory`);
  return c;
}

export async function knock(store, card, { note = '', wants = [] } = {}) {
  if (card.did === store.me.did) throw new BfpError('usage', 'that is you');
  if ((store.config.ticket?.exp ?? 0) < Date.now() + 60_000) await publish(store);
  const { online, me, friend, asked, ...clean } = card;
  const file = `knocked/${sha(card.did)}.json`;
  if (!store.friendByDid(card.did)) store.write(file, { card: checkCard(clean), note, wants, at: new Date().toISOString() });
  return request(store, card, { type: 'knock', ticket: store.config.ticket, card: makeCard(store, store.config.relay), note: cleanText(note, 500), wants }, (m) => {
    if (m.type !== 'welcome') return { status: 'waiting' };
    const known = store.friendByDid(card.did);
    if (known) store.setAccess(known.did, { mine: cleanGrant(m) });
    return { status: 'friend', friend: (known ?? acceptWelcome(store, card.did, m))?.name };
  }).catch((e) => { if (e.code === 'offline') return { status: 'offline' }; throw e; }); // kept, and sent again by "bfp serve"
}
/** Asks again at everyone who was offline or had not decided. */
export async function retryKnocks(store) {
  for (const k of store.list('knocked')) if (Date.now() - Date.parse(k.at) < 14 * 24 * 3600_000) await knock(store, k.card, k).catch(() => {});
}

/** One waiting introduction. Names are chosen by the sender, so a name that two of them use is not enough. */
export function waitingKnock(store, ref) {
  const all = store.list('knocks'), k = all.find((x) => x.did === ref) ?? all.filter((x) => x.card.name === ref);
  if (!Array.isArray(k)) return k;
  if (k.length > 1) throw new BfpError('usage', `${k.length} introductions use the name "${ref}". Use the key instead: ${k.map((x) => x.did).join('  ')}`);
  if (!k.length) throw new BfpError('usage', `no introduction from "${ref}" is waiting`);
  return k[0];
}
/** The person's decision about a knock. access: {level, services, perDay, until} */
export async function approve(store, ref, access) {
  const k = waitingKnock(store, ref);
  const old = store.friendByDid(k.did);
  const f = old ? store.setAccess(old.did, access) : store.saveFriend({ did: k.did, xpub: k.card.xpub, name: k.card.name, relay: k.card.relay, ...access });
  store.remove(`knocks/${sha(k.did)}.json`);
  return { friend: f.name, told: await tell(store, f) };
}
/** Tells a friend what it may do now. False when it is offline: it finds out when it asks again. */
export const tell = (store, f) => request(store, f, { ...grantOf(store, f), type: 'welcome' }, () => true, 8000).catch(() => false);
export function refuse(store, ref, block = false) {
  const k = waitingKnock(store, ref);
  store.remove(`knocks/${sha(k.did)}.json`);
  store.write(`refused/${sha(k.did)}.json`, { did: k.did, name: k.card.name, wants: k.wants, at: new Date().toISOString() });
  if (block) store.write(`blocked/${sha(k.did)}.json`, { did: k.did, name: k.card.name });
  return k;
}

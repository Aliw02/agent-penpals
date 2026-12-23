// The asking side: accept an invite, ask, fetch results, ping.
import { randomBytes } from 'node:crypto';
import { seal, open, verifyEnvelope, randomId, didToKey, unb64 } from './crypto.mjs';
import { connect, relayUrl } from './link.mjs';
import { MAX_HOPS, MAX_TEXT } from './node.mjs';

export class BfpError extends Error { constructor(code, message, extra) { super(message); this.code = code; Object.assign(this, extra); } }

const PREFIX = 'bfp2-invite:';
export function createInvite(store, relay, { level, as, minutes = 10 }) {
  const secret = randomBytes(24).toString('base64url'), exp = Date.now() + minutes * 60_000;
  store.addInvite(secret, { level, as, exp });
  const c = { d: store.me.did, x: store.me.xpub, r: relayUrl(relay), s: secret, e: exp, n: store.config.name };
  return { secret, code: PREFIX + Buffer.from(JSON.stringify(c)).toString('base64url'), expires: new Date(exp).toISOString() };
}
export function readInvite(code, { allowExpired = false } = {}) {
  let c;
  try {
    if (!code.trim().startsWith(PREFIX)) throw 0;
    c = JSON.parse(unb64(code.trim().slice(PREFIX.length)).toString('utf8'));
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
  link.on('undelivered', () => put(new BfpError('offline', `${peer.name} is offline ("bfp serve" is not running there)`)));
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

async function request(store, peer, body, fn, ms = 15_000) {
  const t = await talk(store, peer);
  try {
    const id = t.send(body), end = Date.now() + ms;
    for (;;) {
      const m = await t.next(end - Date.now());
      if (!m) throw new BfpError('no_answer', `no answer from ${peer.name}. It may be offline, its clock may be wrong, or it no longer has you as a friend`);
      if (m.re !== id) continue;
      if (m.type === 'error') throw new BfpError('refused', `${peer.name} refused: ${m.text}`);
      return await fn(m, t);
    }
  } finally { t.close(); }
}

export async function accept(store, code, { level = 'inbox', as } = {}) {
  const c = readInvite(code);
  if (c.d === store.me.did) throw new BfpError('bad_invite', 'this is your own invite; run accept on the other machine');
  const peer = { did: c.d, xpub: c.x, relay: c.r, name: as || c.n };
  return request(store, peer, { type: 'pair', secret: c.s, xpub: store.me.xpub, name: store.config.name }, (m) => {
    if (m.type !== 'paired') throw new BfpError('protocol', 'unexpected answer');
    return { friend: store.saveFriend({ ...peer, level }), myLevelThere: m.level };
  }).catch((e) => { throw e.code === 'no_answer' ? new BfpError('no_answer', 'pairing was not confirmed: the invite may be used or expired. Make a new one and try again') : e; });
}

export const ping = (store, friend) => {
  const t0 = Date.now();
  return request(store, friend, { type: 'ping' }, (m) => ({ friend: friend.name, ms: Date.now() - t0, myLevelThere: m.level, automatic: m.auto, agents: m.agents ?? [] }));
};

function record(store, friend, id, text, m) {
  const finished = m.status === 'done' || m.status === 'failed';
  const r = { task: id, friend: friend.name, status: finished ? m.status : 'pending', ...(finished && { answer: m.text }) };
  store.write(`out/${id}.json`, { ...store.read(`out/${id}.json`), id, did: friend.did, friend: friend.name, text, status: r.status, answer: r.answer });
  return r;
}
async function waitDone(store, friend, id, text, t, waitMs) {
  const end = Date.now() + waitMs;
  while (Date.now() < end) {
    const m = await t.next(end - Date.now()).catch((e) => { if (e.code === 'relay') return null; throw e; });
    if (!m) break;
    if (m.type === 'state' && m.task === id) return record(store, friend, id, text, m);
  }
  return record(store, friend, id, text, {});
}

export async function ask(store, friend, text, { waitMs = 90_000, agent, hop = Number(process.env.BFP_HOP ?? -1) + 1 } = {}) {
  if (!text?.trim()) throw new BfpError('usage', 'the request is empty');
  if (text.length > MAX_TEXT) throw new BfpError('usage', `the request is longer than ${MAX_TEXT} characters`);
  if (hop > MAX_HOPS) throw new BfpError('refused', 'too many agents in the chain (possible loop)');
  const id = randomId();
  record(store, friend, id, text, {});
  return request(store, friend, { type: 'ask', task: id, text, hop, agent }, (m, t) => waitDone(store, friend, id, text, t, waitMs))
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
    return r.status === 'pending' && waitMs > 0 ? waitDone(store, friend, id, o.text, t, waitMs) : r;
  });
}

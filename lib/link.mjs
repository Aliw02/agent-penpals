// One authenticated connection to a relay.
import WebSocket from 'ws';
import { EventEmitter } from 'node:events';
import { MAX_ENVELOPE, signAuth } from './crypto.mjs';

export function relayUrl(s) {
  let u;
  try { u = new URL(s); } catch { throw new Error(`bad relay address: ${s}`); }
  if (u.protocol === 'https:') u.protocol = 'wss:';
  if (u.protocol === 'http:') u.protocol = 'ws:';
  if (!['ws:', 'wss:'].includes(u.protocol)) throw new Error('relay address must start with wss:// or ws://');
  return u.href;
}

/** Emits 'msg' ({fromConn, env}), 'undelivered' (envelope id) and 'close' (code, reason). */
export function connect(me, relay, role = 'client', timeout = 15_000) {
  const url = new URL(relayUrl(relay));
  const ws = new WebSocket(url, { maxPayload: MAX_ENVELOPE + 4096, handshakeTimeout: timeout });
  const link = new EventEmitter();
  let alive = true;
  const beat = setInterval(() => {
    if (!alive) return ws.terminate();
    alive = false;
    if (ws.readyState === 1) ws.ping();
  }, 30_000);
  link.send = (env, toConn) => { ws.send(JSON.stringify({ t: 'send', env, toConn })); };
  link.close = () => ws.close();

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { ws.terminate(); reject(new Error('relay did not answer in time')); }, timeout);
    const fail = (m) => { clearTimeout(timer); clearInterval(beat); reject(new Error(`cannot use relay ${url.host}: ${m}`)); };
    ws.on('error', (e) => fail(e.message || e.code));
    ws.on('pong', () => { alive = true; });
    ws.on('close', (code, reason) => { fail(String(reason) || `closed (${code})`); link.emit('close', code, String(reason)); });
    ws.on('message', (raw) => {
      let m;
      try { m = JSON.parse(raw); } catch { return; }
      if (m.t === 'challenge') ws.send(JSON.stringify({ t: 'auth', did: me.did, role, sig: signAuth(me, url.host, m.nonce, role) }));
      else if (m.t === 'ready') { clearTimeout(timer); resolve(link); }
      else if (m.t === 'msg') link.emit('msg', m);
      else if (m.t === 'undelivered') link.emit('undelivered', m.id);
    });
  });
}

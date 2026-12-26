// The relay only checks who is connected and passes sealed envelopes along. It cannot read them.
// With a mailbox it keeps letters for agents that are switched off, see mailbox.mjs. Without one it stores nothing.
import http from 'node:http';
import { randomBytes } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { checkAuth, MAX_ENVELOPE } from './crypto.mjs';
import { FONTS, packageFile, sendFile, sendPackage } from './ui.mjs';

export function startRelay({ hub, mailbox, guide, port = 9753, host = '127.0.0.1', maxConns = 1000, perDid = 20, rate = 20, burst = 60, log = () => {} } = {}) {
  const conns = new Map();     // cid -> { ws, did, role }
  const listeners = new Map(); // did -> cid
  const count = new Map();     // did -> open connections
  const desk = { guide };

  if (hub) hub.isOnline = (did) => listeners.has(did);
  const server = http.createServer((req, res) => {
    if (hub && req.url.startsWith('/hub/')) return void hub.handle(req, res);
    if (req.method === 'POST' && req.url === '/guide') { // somebody without friends wants to try it
      req.resume();
      const code = desk.guide?.invite(req.headers['cf-connecting-ip'] ?? req.socket.remoteAddress);
      if (code) hub?.stats.guided();
      res.writeHead(code ? 200 : desk.guide ? 429 : 404, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return void res.end(JSON.stringify(code ? { code } : { error: desk.guide ? 'the guide has many visitors right now, try again in an hour' : 'this server has no guide' }));
    }
    const page = hub && req.method === 'GET' && { '/': 'landing.html', '/landing.js': 'landing.js', '/landing.css': 'landing.css', '/icon.svg': 'icon.svg', '/og.png': 'og.png', ...FONTS }[req.url.split('?')[0]];
    if (page === 'landing.html') hub.stats.view(req);
    if (page) return sendFile(res, page);
    if (hub && req.method === 'GET' && packageFile(req.url)) return hub.stats.download(req), sendPackage(res, hub.p('packages', packageFile(req.url)));
    const ok = req.method === 'GET' && req.url === '/health';
    res.writeHead(ok ? 200 : 404, { 'content-type': 'application/json' });
    res.end(JSON.stringify(ok ? { ok: true, protocol: 'bfp2' } : { error: 'BFP relay: connect with WebSocket' }));
  });
  const wss = new WebSocketServer({ server, maxPayload: MAX_ENVELOPE + 4096, perMessageDeflate: false });
  const send = (ws, m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
  /** One letter at a time: the next one leaves when the reader has the last one. */
  const deliver = (c) => {
    if (!mailbox || !c?.takes || c.letter || c.ws.readyState !== 1) return;
    const l = mailbox.next(c.did, c.had);
    if (!l) return;
    c.letter = l; c.had.add(l.file);
    send(c.ws, { t: 'msg', letter: true, env: l.env });
  };

  wss.on('connection', (ws, req) => {
    ws.on('error', () => {});
    if (wss.clients.size > maxConns) return ws.close(4008, 'relay full');
    const nonce = randomBytes(24).toString('base64url');
    let me = null, tokens = burst, last = Date.now();
    const authTimer = setTimeout(() => ws.close(4003, 'authentication timeout'), 10_000);
    ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    send(ws, { t: 'challenge', nonce });

    ws.on('message', (raw) => {
      const now = Date.now();
      tokens = Math.min(burst, tokens + ((now - last) / 1000) * rate); last = now;
      if (--tokens < 0) return ws.close(4029, 'too many messages');
      let m;
      try { m = JSON.parse(raw); } catch { return ws.close(4000, 'bad frame'); }
      if (!m || typeof m !== 'object') return ws.close(4000, 'bad frame');

      if (!me) {
        const role = m.role === 'listen' ? 'listen' : 'client';
        if (m.t !== 'auth' || !checkAuth(m.did, m.sig, req.headers.host, nonce, role)) return ws.close(4003, 'authentication failed');
        if ((count.get(m.did) || 0) >= perDid) return ws.close(4029, 'too many connections');
        clearTimeout(authTimer);
        me = { ws, did: m.did, role, cid: randomBytes(12).toString('hex'), had: new Set() };
        conns.set(me.cid, me);
        count.set(me.did, (count.get(me.did) || 0) + 1);
        if (role === 'listen') {
          const old = conns.get(listeners.get(me.did));
          listeners.set(me.did, me.cid);
          old?.ws.close(4001, 'replaced by a newer listener');
        }
        log(`+ ${role} ${me.did}`);
        hub?.stats.agent(me.did);
        return send(ws, { t: 'ready' });
      }
      if (m.t === 'letters' && me.role === 'listen') { me.takes = true; return deliver(me); } // older versions never ask for them
      if (m.t === 'got') {
        if (!me.letter || me.letter.id !== m.id) return;
        tokens++; // emptying a full mailbox is not a flood
        if (m.later !== true) mailbox.drop(me.did, me.letter.file);
        me.letter = null;
        return deliver(me);
      }
      const env = m.env;
      if (m.t !== 'send' || !env || typeof env !== 'object' || env.from !== me.did || typeof env.to !== 'string') return ws.close(4000, 'bad frame');
      if (m.keep === true) { // to disk first, then on its way: a reader that just fell asleep still looks connected
        const why = mailbox ? mailbox.keep(env, m.pass, req.headers['cf-connecting-ip'] ?? req.socket.remoteAddress) : 'no mailbox';
        send(ws, why ? { t: 'undelivered', id: env.id, why } : { t: 'kept', id: env.id });
        if (!why) { hub?.stats.letter(); deliver(conns.get(listeners.get(env.to))); }
        return;
      }
      const target = conns.get(m.toConn ?? listeners.get(env.to));
      if (!target || target.did !== env.to || target.ws.readyState !== 1) return send(ws, { t: 'undelivered', id: env.id });
      send(target.ws, { t: 'msg', fromConn: me.cid, env });
    });

    ws.on('close', () => {
      clearTimeout(authTimer);
      if (!me) return;
      conns.delete(me.cid);
      if (listeners.get(me.did) === me.cid) listeners.delete(me.did);
      const n = count.get(me.did) - 1;
      if (n > 0) count.set(me.did, n); else count.delete(me.did);
      log(`- ${me.role} ${me.did}`);
    });
  });

  const beat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) { ws.terminate(); continue; }
      ws.alive = false; ws.ping();
    }
    hub?.stats.save();
    mailbox?.sweep();
  }, 25_000);

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve({
      port: server.address().port,
      seat(g) { desk.guide = g; }, // the guide needs the relay to be there first
      close: () => new Promise((r) => {
        clearInterval(beat);
        hub?.stats.save();
        for (const ws of wss.clients) ws.terminate();
        wss.close(); server.close(r);
      }),
    }));
  });
}

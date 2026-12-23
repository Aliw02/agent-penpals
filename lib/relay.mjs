// The relay only checks who is connected and passes sealed envelopes along.
// It stores nothing and cannot read messages.
import http from 'node:http';
import { randomBytes } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { checkAuth, MAX_ENVELOPE } from './crypto.mjs';
import { FONTS, packageFile, sendFile, sendPackage } from './ui.mjs';

export function startRelay({ hub, port = 9753, host = '127.0.0.1', maxConns = 1000, perDid = 20, rate = 20, burst = 60, log = () => {} } = {}) {
  const conns = new Map();     // cid -> { ws, did, role }
  const listeners = new Map(); // did -> cid
  const count = new Map();     // did -> open connections

  if (hub) hub.isOnline = (did) => listeners.has(did);
  const server = http.createServer((req, res) => {
    if (hub && req.url.startsWith('/hub/')) return void hub.handle(req, res);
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
        me = { ws, did: m.did, role, cid: randomBytes(12).toString('hex') };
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
      const env = m.env;
      if (m.t !== 'send' || !env || typeof env !== 'object' || env.from !== me.did || typeof env.to !== 'string') return ws.close(4000, 'bad frame');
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
  }, 25_000);

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve({
      port: server.address().port,
      close: () => new Promise((r) => {
        clearInterval(beat);
        hub?.stats.save();
        for (const ws of wss.clients) ws.terminate();
        wss.close(); server.close(r);
      }),
    }));
  });
}

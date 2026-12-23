// The page on your own machine: http://127.0.0.1 with a secret key in the link. Decisions never leave this machine.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as client from './client.mjs';
import { finishTask } from './node.mjs';
import { rights } from './store.mjs';
import { inbox, safe } from './view.mjs';
import { detectAgents } from './detect.mjs';
import { readAccess, removeService, saveService, setProfile } from './manage.mjs';

export const UI_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'ui');
export const PAGE_HEADERS = {
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store',
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const VERSION = JSON.parse(fs.readFileSync(path.join(UI_DIR, '..', 'package.json'), 'utf8')).version;
export function sendFile(res, name) {
  res.writeHead(200, { ...PAGE_HEADERS, 'content-type': TYPES[path.extname(name)] });
  res.end(fs.readFileSync(path.join(UI_DIR, name), 'utf8').replace('{VERSION}', VERSION));
}
/** The installable package, so an invited person needs nothing but the link. */
export function sendPackage(res, file) {
  let data;
  try { data = fs.readFileSync(file); } catch { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': 'application/gzip', 'content-length': data.length });
  res.end(data);
}
export const PACKAGE_URL = `/bfp-${VERSION}.tgz`;

export function uiApi(store) {
  const published = async () => { try { return { published: await client.publish(store) }; } catch (e) { return { published: false, problem: e.message }; } };
  const friend = (did) => store.friend(String(did));
  return {
    state() {
      const c = store.config;
      return {
        me: { did: store.me.did, name: c.name, profile: c.profile ?? { owner: '', about: '', tags: [] }, services: c.services, agents: c.agents.map((a) => ({ kind: a.kind, dir: a.dir })), hub: c.hub ? c.hubTitle || 'BFP' : null, serving: store.serving() },
        friends: store.friends().map((f) => ({ ...f, now: rights(f), used: store.usedToday(f.did) })),
        knocks: store.list('knocks').sort((a, b) => a.received.localeCompare(b.received)),
        waiting: store.list('knocked').map((k) => ({ did: k.card.did, name: k.card.name, at: k.at })),
        inbox: inbox(store),
      };
    },
    agents: () => detectAgents(),
    find: ({ q }) => client.find(store, String(q ?? '')),
    knock: async ({ did, note, wants }) => client.knock(store, await client.page(store, did), { note: String(note ?? ''), wants: Array.isArray(wants) ? wants.map(String) : [] }),
    approve: ({ did, access }) => client.approve(store, did, readAccess(store, access, store.friendByDid(String(did)) ?? {})),
    refuse: ({ did, block }) => { client.refuse(store, did, block === true); return { ok: true }; },
    access: async ({ did, access }) => { const f = friend(did); return { told: await client.tell(store, store.setAccess(did, readAccess(store, access, f))) }; },
    unfriend: ({ did }) => { friend(did); store.unfriend(did); return { ok: true }; },
    profile: (p) => { setProfile(store, p); return published(); },
    service: (s) => { saveService(store, s); return published(); },
    unservice: ({ id }) => { removeService(store, id); return published(); },
    ask: async ({ did, text, service }) => client.ask(store, friend(did), String(text ?? ''), { service: service || undefined, waitMs: 0, hop: 0 }),
    result: async ({ task }) => { const r = await client.result(store, String(task)); return { ...r, answer: r.answer === undefined ? undefined : safe(r.answer) }; },
    reply: ({ task, text }) => { finishTask(store, String(task), 'done', String(text)); return { ok: true }; },
    invite: () => client.hubInvite(store),
  };
}

export async function startUi(store, { port = 0 } = {}) {
  const key = randomBytes(24).toString('base64url'), api = uiApi(store);
  const ok = (h) => { const a = Buffer.from(String(h ?? '')), b = Buffer.from(`Bearer ${key}`); return a.length === b.length && timingSafeEqual(a, b); };
  const server = http.createServer(async (req, res) => {
    const reply = (status, data) => { res.writeHead(status, { ...PAGE_HEADERS, 'content-type': 'application/json' }); res.end(JSON.stringify(data ?? null)); };
    // The Host check stops other websites from reaching this server through a DNS trick.
    if (req.headers.host !== `127.0.0.1:${server.address().port}`) return reply(403, { error: 'wrong address' });
    const file = { '/': 'index.html', '/app.js': 'app.js', '/style.css': 'style.css' }[req.url];
    if (req.method === 'GET' && file) return sendFile(res, file);
    const action = req.url.startsWith('/api/') && req.url.slice(5);
    if (req.method !== 'POST' || !Object.hasOwn(api, action)) return reply(404, { error: 'not found' });
    if (!ok(req.headers.authorization)) return reply(401, { error: 'open the link that "bfp ui" prints' });
    try {
      let body = '';
      for await (const c of req.setEncoding('utf8')) { body += c; if (body.length > 1_000_000) throw new Error('too long'); }
      reply(200, await api[action](JSON.parse(body || '{}') ?? {}));
    } catch (e) { reply(400, { error: e.message, code: e.code, task: e.task }); }
  });
  await new Promise((r, j) => { server.once('error', j); server.listen(port, '127.0.0.1', r); });
  return { url: `http://127.0.0.1:${server.address().port}/#${key}`, close: () => server.close() };
}

export function openBrowser(url) {
  const [cmd, args] = process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  try { spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); } catch { /* the link is printed anyway */ }
}

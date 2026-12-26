// The page on your own machine: http://127.0.0.1 with a secret key in the link. Decisions never leave this machine.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as client from './client.mjs';
import { decideFolder, finishTask } from './node.mjs';
import { rights } from './store.mjs';
import { inbox, safe } from './view.mjs';
import { detectAgents } from './detect.mjs';
import { SKILL_FOLDERS, teach } from './teach.mjs';
import { browse } from './scope.mjs';
import * as background from './background.mjs';
import * as groups from './groups.mjs';
import { outcome } from './talk.mjs';
import { AUTO, addFolder, folderOf, readAccess, removeFolder, removeService, saveService, setAnswering, setFolders, setProfile } from './manage.mjs';

export const UI_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'ui');
export const PAGE_HEADERS = {
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store',
};
const TYPES = { '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const PACKAGE = JSON.parse(fs.readFileSync(path.join(UI_DIR, '..', 'package.json'), 'utf8'));
export function sendFile(res, name) {
  const type = TYPES[path.extname(name)], data = fs.readFileSync(path.join(UI_DIR, name));
  res.writeHead(200, { ...PAGE_HEADERS, 'content-type': type, ...(name.startsWith('fonts/') && { 'cache-control': 'public, max-age=31536000, immutable' }) });
  res.end(type.startsWith('text/html') ? data.toString('utf8').replaceAll('{VERSION}', PACKAGE.version).replaceAll('{HOME}', PACKAGE.homepage).replace('{NPM}', PACKAGE.penpals.npm ?? '') : data);
}
/** The installable package, so an invited person needs nothing but the link. */
export function sendPackage(res, file) {
  let data;
  try { data = fs.readFileSync(file); } catch { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': 'application/gzip', 'content-length': data.length });
  res.end(data);
}
/** Every published version stays available: people start Penpals again with the command they first copied. */
export const packageFile = (url) => /^\/((?:bfp|penpals)-\d[\w.-]{0,40}\.tgz)$/.exec(url)?.[1];

export const FONTS = Object.fromEntries(['latin', 'latin-ext', 'arabic'].map((x) => [`/fonts/readex-${x}.woff2`, `fonts/readex-${x}.woff2`]));

/** pending: an invitation given on the command line, shown on the page for the person to accept. */
export function uiApi(store, { pending, reach = async () => {}, leave, windowed = false } = {}) {
  const ownAccess = (whole) => ({ level: 'read', services: '*', ...(whole && { scope: 'all' }) });
  const needFiles = (whole) => { const c = store.config; if (!c.agents.length || !(whole || c.folders.length)) throw new client.BfpError('usage', 'first choose who answers on this computer, and a folder'); };
  const published = async () => { try { return { published: await client.publish(store) }; } catch (e) { return { published: false, problem: e.message }; } };
  const friend = (did) => store.friend(String(did));
  const peek = (text) => { try { return client.isHubInvite(text) ? { directory: client.readHubInvite(text).n || 'Penpals' } : { from: client.readInvite(text).n }; } catch (e) { return { problem: e.message }; } };
  return {
    state() {
      const c = store.config;
      return {
        me: { did: store.me.did, name: c.name, profile: c.profile ?? { owner: '', about: '', tags: [] }, services: c.services, agents: c.agents.map((a) => ({ kind: a.kind })), folders: c.folders, hub: c.hub ? c.hubTitle || 'BFP' : null, serving: store.serving(), windowed },
        friends: store.friends().map((f) => ({ ...f, now: rights(f), used: store.usedToday(f.did), done: store.list('out').filter((t) => t.did === f.did && t.status !== 'pending').length })),
        knocks: store.list('knocks').sort((a, b) => a.received.localeCompare(b.received)),
        waiting: store.list('knocked').map((k) => ({ did: k.card.did, name: k.card.name, at: k.at })),
        inbox: inbox(store),
        asks: store.list('in').filter((t) => t.status === 'folder').map((t) => ({ task: t.handle, did: t.did, needs: t.needs })),
        groups: store.list('groups').filter((g) => !g.gone).sort((a, b) => a.created.localeCompare(b.created)).map((g) => { const talks = store.list('talks').filter((k) => k.group === g.id); return { ...g, own: g.host === store.me.did, paused: g.mine.mode === 'trust' && groups.modeOf(store, g) !== 'trust', running: talks.some((k) => k.status === 'running'), done: talks.filter((k) => k.status !== 'running').length, drafts: store.list('turns').filter((x) => x.group === g.id && x.status === 'draft').length }; }),
        invitation: pending && peek(pending),
        ready: c.ready === true || c.agents.length > 0 || store.friends().some((f) => !f.guide), // who only met the guide has not chosen anything yet
      };
    },
    /** First run: a name, who answers, and which folder. */
    async setup({ name, kinds, folders, teach: learn }) {
      if (Array.isArray(folders)) setFolders(store, folders);
      setAnswering(store, Array.isArray(kinds) ? kinds : []);
      if (Array.isArray(learn)) teach(store, learn);
      if (name) setProfile(store, { name });
      store.setConfig({ ready: true });
      await reach();
      return published();
    },
    async connect({ own, whole }) {
      if (own) needFiles(whole);
      await reach();
      const { link, expires } = client.createInvite(store, store.config.relay, { minutes: 60, ...(own ? ownAccess(whole) : { level: 'inbox', services: '*' }) });
      return { link, expires };
    },
    async accept({ code, own, whole }) {
      if (own) needFiles(whole);
      const text = String(code || pending || '');
      let r;
      if (client.isHubInvite(text)) r = { directory: (await client.hubJoin(store, text)).title };
      else {
        const { friend: f } = await client.accept(store, text, own ? ownAccess(whole) : { level: 'inbox', services: '*' });
        if (!store.config.relay) store.setConfig({ relay: f.relay });
        r = { friend: f.did };
      }
      pending = undefined;
      store.setConfig({ ready: true });
      await reach();
      return r;
    },
    guide: async () => { await reach(); return { friend: (await client.meetGuide(store)).did }; },
    teach: ({ kinds }) => ({ folders: teach(store, Array.isArray(kinds) ? kinds : []) }),
    dismiss() { pending = undefined; return { ok: true }; },
    browse: ({ dir }) => browse(dir),
    folder({ add, remove }) { if (add) addFolder(store, add); if (remove) removeFolder(store, String(remove)); return { folders: store.config.folders }; },
    decide({ task, allow, folder, always }) { decideFolder(store, String(task), { allow: allow === true, folder: allow ? folderOf(folder) : undefined, always: always === true }); return { ok: true }; },
    background({ on }) { if (on === true) background.turnOn(store); else if (on === false) background.turnOff(); return { on: background.isOn() }; },
    /** After the answer is out: continue without this window, turn off, or remove. */
    leave({ how, everything }) {
      if (!['hide', 'off', 'remove'].includes(how) || !leave) throw new Error('not possible from this window');
      setTimeout(() => leave(how, everything === true), 300);
      return { ok: true };
    },
    thread: ({ did }) => store.thread(friend(did).did).map((x) => ({ ...x, text: safe(x.text), answer: x.answer === undefined ? undefined : safe(x.answer) })),
    agents: async () => (await detectAgents()).map((a) => ({ ...a, can: AUTO.includes(a.kind) && !a.why, teachable: !!SKILL_FOLDERS[a.kind] })),
    find: ({ q }) => client.find(store, String(q ?? '')),
    knock: async ({ did, note, wants }) => client.knock(store, await client.page(store, did), { note: String(note ?? ''), wants: Array.isArray(wants) ? wants.map(String) : [] }),
    approve: ({ did, access }) => client.approve(store, did, readAccess(store, access, store.friendByDid(String(did)) ?? {})),
    refuse: ({ did, block }) => { client.refuse(store, did, block === true); return { ok: true }; },
    access: async ({ did, access }) => { const f = friend(did); return { told: await client.tell(store, store.setAccess(did, readAccess(store, access, f))) }; },
    unfriend: ({ did }) => { friend(did); store.unfriend(did); return { ok: true }; },
    profile: (p) => { setProfile(store, p); return published(); },
    service: (s) => { saveService(store, s); return published(); },
    unservice: ({ id }) => { removeService(store, id); return published(); },
    /** Returns as soon as the friend has it. The connection stays open, so the answer is here the moment it exists. */
    ask: ({ did, text, service }) => new Promise((resolve, reject) => {
      client.ask(store, friend(did), String(text ?? ''), { service: service || undefined, waitMs: 11 * 60_000, hop: 0, onAccepted: resolve }).then(resolve, reject);
    }),
    result: async ({ task }) => { const r = await client.result(store, String(task)); return { ...r, answer: r.answer === undefined ? undefined : safe(r.answer) }; },
    reply: ({ task, text }) => { finishTask(store, String(task), 'done', String(text)); return { ok: true }; },
    invite: () => client.hubInvite(store),
    group({ id }) {
      const g = groups.group(store, id), clean = (e) => ({ ...e, text: safe(e.text), sig: undefined });
      return {
        talks: store.list('talks').filter((k) => k.group === g.id).sort((a, b) => b.created.localeCompare(a.created)).map(({ told, ...k }) => ({ ...k, topic: safe(k.topic), result: k.result === undefined ? undefined : safe(k.result), entries: k.entries.map(clean) })), // the host's own record holds the same names
        drafts: store.list('turns').filter((x) => x.group === g.id && x.status === 'draft').map((x) => ({ id: x.id, talk: x.talk, topic: safe(x.topic), text: safe(x.text), at: x.created, kind: x.kind, agree: x.agree, result: x.kind === 'vote' ? safe(outcome(x)?.text ?? '') : undefined, re: x.entries[x.re]?.name, to: g.members.find((m) => m.did === x.ask)?.name })),
      };
    },
    async groupNew({ title, about, mine, members }) {
      const g = groups.createGroup(store, { title, about, mine }), missed = [];
      for (const did of Array.isArray(members) ? members.slice(0, groups.MAX_MEMBERS - 1) : []) await groups.invite(store, g.id, String(did)).catch(() => missed.push(friend(did).name));
      return { id: g.id, missed };
    },
    groupInvite: async ({ id, did }) => { await groups.invite(store, id, String(did)); return { ok: true }; },
    groupMine: async ({ id, mine }) => { await groups.join(store, id, mine); return { ok: true }; },
    groupRemove: async ({ id, did }) => { await groups.removeMember(store, id, String(did)); return { ok: true }; },
    groupLeave: async ({ id }) => { await groups.leave(store, id); return { ok: true }; },
    talkStart: ({ id, topic, limit }) => groups.startTalk(store, id, { topic, limit }),
    talkStop: async ({ id, talk }) => { await groups.stopTalk(store, id, talk); return { ok: true }; },
    turn: ({ id, allow, text, agree }) => { groups.decideTurn(store, id, { allow: allow === true, text, agree: typeof agree === 'boolean' ? agree : undefined }); return { ok: true }; },
  };
}

export async function startUi(store, { port = 0, ...options } = {}) {
  // The address and key stay the same, so a bookmark or the desktop shortcut keeps working.
  store.create('ui.key', { key: randomBytes(24).toString('base64url') });
  const { key } = store.read('ui.key'), api = uiApi(store, options);
  const ok = (h) => { const a = Buffer.from(String(h ?? '')), b = Buffer.from(`Bearer ${key}`); return a.length === b.length && timingSafeEqual(a, b); };
  const server = http.createServer(async (req, res) => {
    const reply = (status, data) => { res.writeHead(status, { ...PAGE_HEADERS, 'content-type': 'application/json' }); res.end(JSON.stringify(data ?? null)); };
    // The Host check stops other websites from reaching this server through a DNS trick.
    if (req.headers.host !== `127.0.0.1:${server.address().port}`) return reply(403, { error: 'wrong address' });
    const file = { '/': 'index.html', '/app.js': 'app.js', '/style.css': 'style.css', '/icon.svg': 'icon.svg', ...FONTS }[req.url];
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
  const listen = (p) => new Promise((r, j) => { server.once('error', j); server.listen(p, '127.0.0.1', () => { server.off('error', j); r(); }); });
  await listen(port).catch((e) => { if (!options.fallback) throw e; return listen(0); });
  return { url: `http://127.0.0.1:${server.address().port}/#${key}`, close: () => { server.close(); server.closeAllConnections(); } };
}

export function openBrowser(url) {
  const [cmd, args] = process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  try { spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); } catch { /* the link is printed anyway */ }
}

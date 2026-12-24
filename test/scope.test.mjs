import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { Store } from '../lib/store.mjs';
import { startRelay } from '../lib/relay.mjs';
import { Node, decideFolder } from '../lib/node.mjs';
import * as client from '../lib/client.mjs';
import { browse, claudeAccess, opencodeRules } from '../lib/scope.mjs';
import { agentCommand, neededFolder } from '../lib/agents.mjs';
import { addFolder, readAccess, removeFolder } from '../lib/manage.mjs';

const tmp = () => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'pp-')));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BIN = path.resolve('bin/bfp.mjs');
/** Prints its level and folders. Asks for a folder when the request says "need:PATH" and that folder is not open. */
const AGENT = `let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const c=JSON.parse(process.env.BFP_SCOPE),n=/need:(\\S+)/.exec(s)?.[1];console.log(n&&!c.folders.includes(n)?'NEEDS_FOLDER: '+n:process.env.BFP_LEVEL+'|'+(c.whole?'ALL':c.folders.join(',')))})`;

async function world(t, folders) {
  const relay = await startRelay({ port: 0 }), url = `ws://127.0.0.1:${relay.port}`, home = new Store(tmp()), lap = new Store(tmp());
  home.setConfig({ name: 'home', agents: [{ kind: 'cmd', argv: [process.execPath, '-e', AGENT] }], folders }); lap.setConfig({ name: 'lap' });
  const node = new Node(home, url); await node.start();
  t.after(async () => { node.stop(); await relay.close(); });
  const { friend } = await client.accept(lap, client.createInvite(home, url, { level: 'read' }).code);
  return { home, lap, node, friend, ask: async (text, o) => (await client.ask(lap, friend, text, { waitMs: 8000, ...o })) };
}

test('folders: all shared ones, chosen ones, and none after they are removed', async (t) => {
  const [a, b] = [tmp(), tmp()], w = await world(t, [a, b]);
  assert.equal((await w.ask('x')).answer, `read|${a},${b}`);
  w.home.setAccess('lap', readAccess(w.home, { level: 'write', scope: [b] }, w.home.friend('lap')));
  assert.equal((await w.ask('x')).answer, `write|${b}`);
  removeFolder(w.home, b); // not shared any more: this friend has nothing left, not "everything else"
  assert.equal((await w.ask('x', { waitMs: 300 })).status, 'pending');
  assert.throws(() => readAccess(w.home, { level: 'read', scope: [b] }), /folders you share/);
});

test('whole computer: only looking, only for the friend it was given to', async (t) => {
  const a = tmp(), w = await world(t, [a]);
  assert.throws(() => readAccess(w.home, { level: 'write', scope: 'all' }), /not on the whole computer/);
  w.home.setAccess('lap', { level: 'write', scope: 'all' }); // even if a file was edited by hand
  assert.equal((await w.ask('x')).answer, 'read|ALL');
  const other = new Store(tmp()); other.setConfig({ name: 'other' });
  const { friend } = await client.accept(other, client.createInvite(w.home, w.friend.relay, { level: 'read' }).code);
  assert.equal((await client.ask(other, friend, 'x')).answer, `read|${a}`);
});

test('an agent that needs a folder asks the owner: once, always, or no', async (t) => {
  const [a, b, c] = [tmp(), tmp(), tmp()], w = await world(t, [a]);
  const pendingTask = async () => { for (let i = 0; i < 40; i++) { const x = w.home.list('in').find((q) => q.status === 'folder'); if (x) return x; await sleep(50); } throw new Error('no question'); };
  let p = w.ask(`need:${b}`), q = await pendingTask();
  assert.equal(q.needs, b);
  decideFolder(w.home, q.handle, { allow: true, folder: b });
  assert.equal((await p).answer, `read|${a},${b}`);
  assert.deepEqual(w.home.config.folders, [a]); // once means once
  p = w.ask(`need:${b}`); decideFolder(w.home, (await pendingTask()).handle, { allow: false });
  assert.deepEqual([(await p).status, w.home.config.folders.length], ['failed', 1]);
  p = w.ask(`need:${c}`); decideFolder(w.home, (await pendingTask()).handle, { allow: true, folder: c, always: true });
  assert.equal((await p).answer, `read|${a},${c}`);
  assert.deepEqual(w.home.config.folders, [a, c]);
  assert.throws(() => decideFolder(w.home, q.handle, { allow: true, folder: b }), /nothing to decide/);
  const late = await w.ask(`need:${b}`, { waitMs: 1500 }); // the asker hears why it takes longer
  assert.match(late.note, /must first allow a folder/);
});

test('what the agents are told: folders, secrets, quoting', () => {
  const scope = { whole: false, folders: ['/a', '/b c'] }, file = path.join(tmp(), 's.json');
  const cmd = agentCommand({ kind: 'claude' }, 'read', scope, file), { deny } = JSON.parse(fs.readFileSync(file, 'utf8')).permissions;
  assert.deepEqual(cmd.slice(cmd.indexOf('--add-dir'), cmd.indexOf('--add-dir') + 2), ['--add-dir', '/b c']);
  assert.ok(deny.includes('Read(//**/.env)') && deny.includes('Read(//**/.ssh/**)') && deny.includes('Read(//proc/**)'));
  assert.ok(!deny.some((d) => d.includes('AppData')) && claudeAccess({ whole: true, folders: [] }).settings.permissions.deny.some((d) => d.includes('AppData')));
  const rules = opencodeRules('read', scope), last = (perm, value) => rules.findLast((r) => ['*', perm].includes(r.permission) && new RegExp(`^${r.pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*')}$`).test(value)).action;
  assert.deepEqual([last('read', '/b c/x.txt'), last('read', '/b c/.env'), last('read', '/b c/.ssh/id'), last('read', 'C:\\p\\.ssh\\id'), last('external_directory', '/b c/*'), last('external_directory', '/b cc/*'), last('edit', 'x'), last('bash', 'ls'), last('grep', 'x')], ['allow', 'deny', 'deny', 'deny', 'allow', 'deny', 'deny', 'deny', 'deny']);
  assert.equal(neededFolder('NEEDS_FOLDER: `C:\\My Docs`'), 'C:\\My Docs');
  assert.equal(neededFolder('You could write NEEDS_FOLDER: x\nbut no'), null);
  const d = tmp(); fs.mkdirSync(path.join(d, 'sub')); fs.mkdirSync(path.join(d, '.hidden')); fs.writeFileSync(path.join(d, 'f'), '');
  assert.deepEqual(browse(d).folders.map((x) => x.name), ['sub']);
});

test('settings from beta.9 keep their folder', () => {
  const s = new Store(tmp()); s.setConfig({ agents: [{ kind: 'claude', dir: '/x' }, { kind: 'opencode', dir: '/x' }] });
  assert.deepEqual(s.config.folders, ['/x']);
  assert.throws(() => addFolder(s, '/no/such'), /no such folder/);
});

test('background: runs without a window, one address, stop, and a clean removal', { skip: process.platform === 'win32' }, async (t) => {
  const relay = await startRelay({ port: 0 }), H = tmp(), env = { ...process.env, HOME: H, BFP_HOME: path.join(H, '.bfp') };
  delete env.XDG_CONFIG_HOME;
  t.after(() => relay.close());
  const run = (...a) => new Promise((r) => { const p = spawn(process.execPath, [BIN, ...a], { env }); let o = ''; p.stdout.on('data', (d) => { o += d; }); p.stderr.on('data', (d) => { o += d; }); p.on('close', (c) => r({ c, o })); });
  await run('setup', '--relay', `ws://127.0.0.1:${relay.port}`);
  assert.equal(JSON.parse((await run('autostart', 'on', '--json')).o).on, true);
  const first = await run('start', '--detached');
  assert.equal(first.c, 0);
  assert.match(first.o, /in the background[\s\S]*http:\/\/127/);
  let url; for (let i = 0; i < 100 && !url; i++) { await sleep(100); url = /http\S+/.exec((await run('open', '--json')).o)?.[0].replace(/"}$/, ''); }
  const [base, key] = url.split('/#'), call = async (a, b) => (await fetch(`${base}/api/${a}`, { method: 'POST', headers: { authorization: `Bearer ${key}` }, body: JSON.stringify(b ?? {}) })).json();
  for (let i = 0; i < 50 && !(await call('state')).me.serving; i++) await sleep(100);
  assert.equal((await call('state')).me.serving, true);
  assert.match((await run('start', '--no-ui')).o, /already running/);
  assert.equal(JSON.parse((await run('stop', '--json')).o).stopped, true);
  assert.match((await run('stop')).o, /was not running/);
  await assert.rejects(fetch(base));
  await run('start', '-d');
  assert.match((await run('logs')).o, /running, page on port/);
  const again = JSON.parse((await run('open', '--json')).o).url;
  assert.equal(again.split('#')[1], key); // the shortcut still works
  await call('leave', { how: 'remove', everything: true }).catch(() => {});
  for (let i = 0; i < 50 && fs.existsSync(env.BFP_HOME); i++) await sleep(100);
  const left = fs.readdirSync(H, { recursive: true }).filter((f) => /penpals|bfp/i.test(f));
  assert.deepEqual(left, []);
});

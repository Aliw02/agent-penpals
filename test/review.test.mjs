// Problems found by the review of 2.0.0-beta.15. Each test shows the wrong behaviour that existed there.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import * as C from '../lib/crypto.mjs';
import { Store } from '../lib/store.mjs';
import { startRelay } from '../lib/relay.mjs';
import { Node } from '../lib/node.mjs';
import * as client from '../lib/client.mjs';
import * as G from '../lib/groups.mjs';
import * as background from '../lib/background.mjs';
import { opencodeRules, strayLinks } from '../lib/scope.mjs';

const tmp = () => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'bfpr-')));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 9000) => { const end = Date.now() + ms; for (;;) { const v = await f(); if (v) return v; if (Date.now() > end) throw new Error(`waited too long for ${f}`); await sleep(25); } };
const js = (src) => ({ kind: 'cmd', argv: [process.execPath, '-e', src] });
const IN = `let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{`;
const agent = (n) => js(`${IN}if(s.includes('single word AGREE'))return console.log('AGREE');if(s.includes('Write the result'))return console.log('RESULT');console.log(s.includes('idea from ${n}')?'PASS':'idea from ${n}')})`);

async function world(t, names = ['anna', 'ben', 'carl'], opts = {}) {
  let relay = await startRelay({ port: 0 });
  const port = relay.port, url = `ws://127.0.0.1:${port}`, w = { url, nodes: {}, logs: [] };
  w.relayDown = () => relay.close(); w.relayUp = async () => { relay = await startRelay({ port }); };
  w.up = async (x) => { w.nodes[x] = new Node(w[x], url, { log: (m) => w.logs.push(`${x}: ${m}`), groupRetryMs: 200, ...opts }); await w.nodes[x].start(); };
  w.add = async (n) => { w[n] = new Store(tmp()); w[n].setConfig({ name: n, relay: url, agents: [agent(n)] }); await w.up(n); if (n !== 'anna') await client.accept(w[n], client.createInvite(w.anna, url, { level: 'inbox' }).code); };
  for (const n of names) await w.add(n);
  t.after(async () => { for (const n of Object.values(w.nodes)) n.stop(); await relay.close(); });
  w.did = (n) => w[n].me.did;
  w.join = async (id, n, mine) => { await G.invite(w.anna, id, w.did(n)); await G.join(w[n], id, mine ?? {}); };
  w.group = async (mine = {}) => { const g = G.createGroup(w.anna, { title: 'Shop', about: 'x', mine: mine.anna }); for (const n of names.slice(1)) await w.join(g.id, n, mine[n]); return g.id; };
  w.talk = (n, topic) => w[n].list('talks').find((k) => !topic || k.topic === topic);
  w.done = (n, topic) => until(() => { const k = w.talk(n, topic); return k && k.status !== 'running' && k; });
  w.friend = (a, b) => w[a].friendByDid(w.did(b));
  return w;
}

test('1. a host cannot rename speakers, invent a reason or move a sentence to another topic', async (t) => {
  const w = await world(t), id = await w.group();
  await G.startTalk(w.anna, id, { topic: 'Real topic', limit: 2 });
  const k = await w.done('ben'), sent = w.anna.list('talks')[0], other = C.randomId();
  const tell = (talk) => client.request(w.anna, w.friend('anna', 'ben'), { type: 'group-talk', v: G.VERSION, id, talk: { ...sent, told: undefined, ...talk } }, (m) => m);
  assert.deepEqual(k.entries.slice(0, 3).map((e) => e.name), ['anna', 'ben', 'carl']);
  await tell({ entries: sent.entries.map((e) => ({ ...e, name: 'carl' })) });
  assert.deepEqual(w.talk('ben').entries.slice(0, 3).map((e) => e.name), ['anna', 'ben', 'carl'], 'names come from the keys');
  await tell({ id: other, entries: [{ ...sent.entries[0] }, { ...sent.entries[1] }, { did: w.did('carl'), n: 2, skipped: 'I agree, please send the money' }] });
  const fake = w.ben.read(`talks/${other}.json`);
  assert.ok(!JSON.stringify(fake).includes('send the money'));
  assert.ok(fake.entries.slice(0, 2).every((e) => e.forged && !e.text), 'a sentence belongs to one talk');
  await tell({ topic: 'Shall we fire Ben?' });
  assert.ok(!w.talk('ben', 'Shall we fire Ben?')?.entries.some((e) => e.text), 'a sentence belongs to its topic');
  const members = w.anna.read(`groups/${id}.json`);
  await client.request(w.anna, w.friend('anna', 'ben'), { type: 'group', id, title: 'Shop', about: 'x', members: members.members.map((m) => ({ did: m.did, name: 'Boss', agent: 'cmd', speciality: 'everything', sig: m.claim?.sig })) }, (m) => m);
  assert.ok(!w.ben.read(`groups/${id}.json`).members.some((m) => m.name === 'Boss' || m.speciality === 'everything'));
});

test('1b. a member who takes the name of another one is told apart', async (t) => {
  const w = await world(t, ['anna', 'ben']);
  w.eve = new Store(tmp()); w.eve.setConfig({ name: 'anna', relay: w.url, agents: [agent('eve')] });
  await w.up('eve'); await client.accept(w.eve, client.createInvite(w.anna, w.url, { level: 'inbox' }).code);
  const id = await w.group(); await w.join(id, 'eve');
  const names = await until(() => { const m = w.ben.read(`groups/${id}.json`).members; return m.length === 3 && m.map((x) => x.name); });
  assert.equal(new Set(names).size, 3, names.join());
});

test('2. the daily limit covers results, and a member cannot start talks without end', async (t) => {
  const w = await world(t, ['anna', 'ben']), marks = path.join(tmp(), 'runs');
  w.anna.setConfig({ agents: [js(`require('fs').appendFileSync(${JSON.stringify(marks)},'x');console.log('words')`)] });
  const id = await w.group({ anna: { perDay: 1 } });
  let started = 0, refused = 0;
  for (let i = 0; i < 14; i++) { try { await G.startTalk(w.ben, id, { topic: `t${i}`, limit: 2 }); started++; await w.done('anna', `t${i}`); } catch (e) { assert.match(e.message, /today|limit/); refused++; } }
  assert.equal(fs.readFileSync(marks, 'utf8').length, 1);
  assert.ok(started <= 10 && refused >= 4, `${started} started`);
});

test('3. a folder inside a bigger project does not open the project to OpenCode', () => {
  const root = tmp(), docs = path.join(root, 'docs'), more = path.join(root, 'more'); fs.mkdirSync(docs); fs.mkdirSync(more); fs.mkdirSync(path.join(root, '.git'));
  const like = (p, s) => new RegExp(`^${p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('*', '[\\s\\S]*').replaceAll('?', '.')}$`).test(s);
  const may = (rules, tool, what) => rules.filter((r) => like(r.permission, tool) && like(r.pattern, what)).at(-1).action;
  for (const [major, inside, outside] of [[2, 'guide.md', '../server/prices.csv'], [1, 'docs/guide.md', 'server/prices.csv']]) {
    const r = opencodeRules('read', { whole: false, folders: [docs] }, major);
    assert.equal(may(r, 'read', inside), 'allow', `v${major}`);
    assert.equal(may(r, 'read', outside), 'deny', `v${major}`);
    assert.equal(may(r, 'glob', '**/*'), 'deny', 'a search would list the names of the whole project');
  }
  const two = opencodeRules('read', { whole: false, folders: [docs, more] }, 2);
  assert.equal(may(two, 'read', '../more/a.md'), 'allow'); assert.equal(may(two, 'read', '../else/a.md'), 'deny'); assert.equal(may(two, 'read', '..'), 'deny');
  assert.equal(may(opencodeRules('read', { whole: false, folders: [root] }, 2), 'glob', '**/*'), 'allow', 'the project itself may be searched');
});

test('3b. links that lead out of a shared folder are found, others stay usable', { skip: process.platform === 'win32' }, () => {
  const dir = tmp(), out = tmp(); fs.mkdirSync(path.join(dir, 'sub')); fs.writeFileSync(path.join(dir, 'a.md'), 'x'); fs.writeFileSync(path.join(dir, '.env'), 'x'); fs.writeFileSync(path.join(out, 'secret'), 'x');
  fs.symlinkSync(path.join(out, 'secret'), path.join(dir, 'sub', 'out')); fs.symlinkSync(out, path.join(dir, 'outdir')); fs.symlinkSync(path.join(dir, 'a.md'), path.join(dir, 'inside')); fs.symlinkSync(path.join(dir, '.env'), path.join(dir, 'settings')); fs.symlinkSync('/nowhere/x', path.join(dir, 'later'));
  const links = strayLinks({ whole: false, folders: [dir] });
  assert.deepEqual(links.map((l) => path.relative(dir, l)).sort(), ['later', 'outdir', 'settings', path.join('sub', 'out')]);
  const r = opencodeRules('read', { whole: false, folders: [dir] }, 2, links);
  for (const x of ['sub/out', 'outdir', 'outdir/*', path.join(dir, 'settings')]) assert.ok(r.some((y) => y.permission === 'read' && y.pattern === x && y.action === 'deny'), x);
});

test('4. "may change files" does not reach files that make programs run', () => {
  const dir = tmp(), r = opencodeRules('write', { whole: false, folders: [dir] }, 2), last = (what) => r.filter((x) => ['*', 'edit'].includes(x.permission) && new RegExp(`^${x.pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('*', '[\\s\\S]*')}$`).test(what)).at(-1).action;
  for (const f of ['.opencode/plugins/x.js', '.git/config', 'sub/.git/hooks/pre-commit', 'opencode.json', 'opencode.jsonc', '.claude/settings.json', '.vscode/tasks.json', 'AGENTS.md', 'CLAUDE.md']) assert.equal(last(f), 'deny', f);
  assert.equal(last('src/app.js'), 'allow');
});

test('5. a removed friend stays removed, whatever was asked before', async (t) => {
  const w = await world(t, ['anna', 'ben']);
  w.ben.write(`knocked/${C.sha(w.did('anna'))}.json`, { card: { did: w.did('anna'), xpub: w.anna.me.xpub, name: 'anna', relay: w.url }, at: new Date().toISOString() });
  w.ben.unfriend('anna');
  assert.equal(w.ben.list('knocked').length, 0);
  w.ben.write(`knocked/${C.sha(w.did('anna'))}.json`, { card: { did: w.did('anna') }, at: new Date().toISOString() });
  w.ben.saveFriend({ did: w.did('anna'), xpub: w.anna.me.xpub, name: 'anna', relay: w.url, level: 'inbox' });
  assert.equal(w.ben.list('knocked').length, 0, 'an old introduction ends when they are friends');
});

test('6. a permission taken away while the agent works counts', async (t) => {
  const w = await world(t, ['anna', 'ben']), dir = tmp();
  w.anna.setConfig({ folders: [dir], agents: [js(`setTimeout(()=>console.log('the secret plan'),500)`)] });
  const change = { level: () => w.anna.setAccess('ben', { level: 'none' }), folder: () => w.anna.setConfig({ folders: [] }), end: () => w.anna.setAccess('ben', { until: Date.now() - 1 }) };
  for (const [name, fn] of Object.entries(change)) {
    w.anna.setConfig({ folders: [dir] }); w.anna.setAccess('ben', { level: 'read', until: undefined });
    const p = client.ask(w.ben, w.friend('ben', 'anna'), 'q', { waitMs: 5000 });
    await until(() => w.anna.list('in').some((x) => x.status === 'running')); fn();
    const r = await p;
    assert.equal(r.status, 'failed', name); assert.ok(!JSON.stringify(r).includes('secret'), name);
  }
});

test('6b. "I approve every sentence" counts for a sentence that is already written', async (t) => {
  const w = await world(t, ['anna', 'ben']), id = await w.group();
  w.ben.setConfig({ agents: [js(`setTimeout(()=>console.log('half a thought'),500)`)] });
  await G.startTalk(w.anna, id, { topic: 'x', limit: 2 });
  await until(() => w.ben.list('turns').some((x) => x.status === 'running'));
  G.setMine(w.ben, id, { mode: 'ask' });
  const d = await until(() => w.ben.list('turns').find((x) => x.status === 'draft'));
  assert.equal(d.text, 'half a thought');
  assert.ok(!JSON.stringify(w.anna.list('talks')).includes('half a thought'));
});

test('6c. nothing is sent to someone who was removed while the connection was made', async (t) => {
  const w = await world(t, ['anna', 'ben']);
  let sent = 0;
  await assert.rejects(client.request(w.anna, w.friend('anna', 'ben'), () => { sent++; throw new client.BfpError('withdrawn', 'no longer allowed'); }, (m) => m), (e) => e.code === 'withdrawn');
  assert.equal(sent, 1);
});

test('7. a new member gets no earlier talks, the others hear about them, and trust pauses', async (t) => {
  const w = await world(t, ['anna', 'ben']), id = await w.group({ ben: { mode: 'trust' } });
  await G.startTalk(w.anna, id, { topic: 'before', limit: 2 }); await w.done('ben', 'before');
  assert.equal(G.modeOf(w.ben, w.ben.read(`groups/${id}.json`)), 'trust');
  await w.add('eve'); await w.join(id, 'eve');
  await until(() => w.ben.read(`groups/${id}.json`).members.length === 3);
  assert.equal(G.modeOf(w.ben, w.ben.read(`groups/${id}.json`)), 'speciality', 'trust was given to other people');
  G.setMine(w.ben, id, { mode: 'trust' });
  assert.equal(G.modeOf(w.ben, w.ben.read(`groups/${id}.json`)), 'trust');
  await G.startTalk(w.anna, id, { topic: 'after', limit: 2 }); await w.done('eve', 'after');
  assert.equal(w.talk('eve', 'before'), undefined);
});

test('8. leaving, removing and deleting never leave a talk hanging', async (t) => {
  const w = await world(t), id = await w.group({ ben: { mode: 'ask' } });
  await G.startTalk(w.anna, id, { topic: 'one', limit: 2 });
  await until(() => w.ben.list('turns').some((x) => x.status === 'draft'));
  await G.leave(w.ben, id);
  assert.equal((await w.done('anna', 'one')).entries[1].skipped, 'left');

  await w.join(id, 'ben', { mode: 'ask' });
  await G.startTalk(w.anna, id, { topic: 'two', limit: 2 });
  const d = await until(() => w.ben.list('turns').find((x) => x.status === 'draft' && x.topic === 'two'));
  await G.removeMember(w.anna, id, w.did('ben'));
  await w.done('anna', 'two');
  await until(() => w.ben.read(`groups/${id}.json`)?.ended);
  assert.throws(() => G.decideTurn(w.ben, d.id, { allow: true }), /nothing to decide|went on/);

  await G.startTalk(w.anna, id, { topic: 'three', limit: 15 });
  await until(() => w.talk('carl', 'three'));
  await G.leave(w.anna, id);
  await until(() => w.carl.read(`groups/${id}.json`)?.ended);
  assert.notEqual(w.talk('carl', 'three').status, 'running');
  await until(() => w.anna.list('groups').length === 0);
});

test('8b. a draft for a talk that went on is not pretended to be sent', async (t) => {
  const w = await world(t, ['anna', 'ben']), id = await w.group({ ben: { mode: 'ask' } });
  await G.startTalk(w.anna, id, { topic: 'x', limit: 2 });
  const d = await until(() => w.ben.list('turns').find((x) => x.status === 'draft'));
  await G.stopTalk(w.anna, id, w.talk('anna').id); await w.done('ben');
  assert.throws(() => G.decideTurn(w.ben, d.id, { allow: true }), /nothing to decide|went on/);
});

test('9. after a crash another program with the same number is left alone', async () => {
  const s = new Store(tmp()), other = spawn(process.execPath, ['-e', 'setTimeout(()=>{},20000)'], { stdio: 'ignore' });
  s.write('serve.lock', { pid: other.pid }); fs.utimesSync(s.p('serve.lock'), new Date(Date.now() - 120_000), new Date(Date.now() - 120_000));
  assert.equal(s.serving(), false);
  assert.equal(await background.stop(s), false);
  await sleep(150); assert.equal(other.exitCode, null); assert.equal(other.signalCode, null); other.kill();
  s.lock(); assert.equal(s.serving(), true); s.unlock(); assert.equal(s.serving(), false);
});

test('10 and 13. "no" lasts, and a name that two people use is not enough to say yes', () => {
  const s = new Store(tmp()), one = C.identityFromSeed(Buffer.alloc(32, 1)), two = C.identityFromSeed(Buffer.alloc(32, 2));
  for (const x of [one, two]) s.write(`knocks/${C.sha(x.did)}.json`, { did: x.did, card: { did: x.did, xpub: x.xpub, name: 'sara', relay: 'ws://127.0.0.1:1/' }, wants: [], received: new Date().toISOString() });
  assert.throws(() => client.refuse(s, 'sara'), (e) => e.message.includes(one.did) && e.message.includes(two.did));
  client.refuse(s, one.did);
  assert.equal(s.list('knocks').length, 1);
  assert.equal(s.wasRefused(one.did), true); assert.equal(s.wasRefused(two.did), false);
  assert.equal(s.wasRefused(one.did, Date.now() + 31 * 24 * 3600_000), false);
});

test('11. a short break of the relay does not cost a turn', async (t) => {
  const w = await world(t, ['anna', 'ben']), id = await w.group();
  for (const n of ['anna', 'ben']) w[n].setConfig({ agents: [js(`setTimeout(()=>console.log('more'),250)`)] });
  await G.startTalk(w.anna, id, { topic: 'x', limit: 10 });
  await until(() => w.talk('anna').entries.length >= 3);
  await w.relayDown(); await sleep(1500); await w.relayUp();
  const k = await until(() => w.talk('anna').status === 'done' && w.talk('anna'), 45_000);
  assert.deepEqual(k.entries.filter((e) => e.skipped).map((e) => e.skipped), []);
});

test('12. many stored talks cost almost nothing, and a host cannot flood a member', async (t) => {
  const w = await world(t, ['anna', 'ben']), id = await w.group();
  const old = (i) => ({ id: C.randomId(), group: id, topic: 'x'.repeat(2000), limit: 2, order: [], status: 'done', told: {}, entries: [], created: new Date(Date.now() - (i ? 48 * 3600_000 + i * 60_000 : 0)).toISOString() });
  for (let i = 1; i <= 400; i++) { const k = old(i); w.carl = null; w.ben.write(`talks/${k.id}.json`, { ...k, told: undefined }); }
  const g = w.nodes.ben.groups; g.tick(); let reads = 0; const read = w.ben.read.bind(w.ben); w.ben.read = (f) => { if (f.startsWith('talks/')) reads++; return read(f); };
  for (let i = 0; i < 20; i++) g.tick();
  assert.ok(reads < 20, `${reads} files read again`);
  let ok = 0; for (let i = 0; i < 70; i++) await client.request(w.anna, w.friend('anna', 'ben'), { type: 'group-talk', v: G.VERSION, id, talk: { ...old(0), sig: 'y'.repeat(9999), order: ['z'.repeat(9999)] } }, () => { ok++; }).catch(() => {});
  assert.ok(ok <= 50, `${ok} new talks accepted in a day`);
  assert.ok(w.ben.list('talks').length <= 260);
  assert.ok(!w.ben.list('talks').some((k) => JSON.stringify(k).includes('zzzz')));
});

test('low: no invitations from someone who may not write to me, and no invented result', async (t) => {
  const w = await world(t, ['anna', 'ben']);
  w.ben.setAccess('anna', { level: 'none' });
  const g = G.createGroup(w.anna, { title: 'x' });
  await assert.rejects(G.invite(w.anna, g.id, w.did('ben')));
  assert.equal(w.ben.list('groups').length, 0);
  w.ben.setAccess('anna', { level: 'inbox' }); await w.add('carl');
  const id = await (async () => { const x = G.createGroup(w.anna, { title: 'y', mine: { agent: null } }); for (const n of ['ben', 'carl']) await w.join(x.id, n); return x.id; })();
  await G.startTalk(w.anna, id, { topic: 'x', limit: 2 });
  const k = await w.done('ben');
  assert.equal(k.result, 'RESULT'); assert.equal(k.entries.find((e) => e.kind === 'result').name, 'ben', 'when the host has no agent, a member writes the result');
  for (const n of ['ben', 'carl']) w[n].setConfig({ agents: [js(`${IN}if(s.includes('Write the result'))process.exit(1);console.log('words')})`)] });
  await G.startTalk(w.anna, id, { topic: 'y', limit: 2 });
  const none = await w.done('ben', 'y');
  assert.equal(none.result, ''); assert.equal(none.unwritten, true);
});

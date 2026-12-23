import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
import * as C from '../lib/crypto.mjs';
import { Store } from '../lib/store.mjs';
import { startRelay } from '../lib/relay.mjs';
import { connect } from '../lib/link.mjs';
import { Node, finishTask } from '../lib/node.mjs';
import * as client from '../lib/client.mjs';

const BIN = path.resolve('bin/bfp.mjs');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bfp-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const code = (c) => (e) => { assert.equal(e.code, c, e.message); return true; };

/** Relay + two paired machines. "home" listens, "lap" asks. */
async function world(t, { level = 'inbox', argv, relayOpts, ...nodeOpts } = {}) {
  const relay = await startRelay({ port: 0, ...relayOpts });
  const url = `ws://127.0.0.1:${relay.port}`;
  const home = new Store(tmp()), lap = new Store(tmp()), logs = [];
  home.setConfig({ name: 'home', ...(argv && { agents: [{ kind: 'cmd', dir: home.dir, argv }] }) });
  lap.setConfig({ name: 'lap' });
  const node = new Node(home, url, { log: (m) => logs.push(m), ...nodeOpts });
  await node.start();
  t.after(async () => { node.stop(); await relay.close(); fs.rmSync(home.dir, { recursive: true }); fs.rmSync(lap.dir, { recursive: true }); });
  const inv = client.createInvite(home, url, { level });
  const { friend } = await client.accept(lap, inv.code);
  return { relay, url, home, lap, node, logs, friend, inv, raw: () => connect(lap.me, url) };
}
const js = (src) => [process.execPath, '-e', src];
const ECHO = js(`let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(process.env.BFP_LEVEL+'|'+process.env.BFP_FRIEND+'|'+s))`);

test('base58 and the DID match BMO 1.x (PyNaCl + base58 vector)', () => {
  assert.equal(C.identityFromSeed(Buffer.alloc(32, 7)).did, 'did:bfp:GmaDrppBC7P5ARKV8g3djiwP89vz1jLK23V2GBjuAEGB');
  for (const h of ['', '00', '0000ff', 'ffffffff']) assert.equal(C.b58decode(C.b58encode(Buffer.from(h, 'hex'))).toString('hex'), h);
});

test('envelope: opens for the addressee, any changed field is rejected', () => {
  const [a, b, eve] = [1, 2, 3].map((n) => C.identityFromSeed(Buffer.alloc(32, n)));
  const env = C.seal(a, b.did, b.xpub, { type: 'x', text: 'سلام' });
  C.verifyEnvelope(b, env);
  assert.equal(C.open(b, env).text, 'سلام');
  assert.ok(!JSON.stringify(env).includes('سلام'));
  for (const [k, v] of Object.entries({ from: eve.did, to: eve.did, id: '0'.repeat(24), ts: env.ts + 1, epk: eve.xpub, ct: env.ct.slice(0, -4) + 'AAAA', sig: 'A'.repeat(86), v: 'bfp1' })) {
    assert.throws(() => C.verifyEnvelope(b, { ...env, [k]: v }), undefined, k);
  }
  // Someone re-signing a stolen ciphertext as their own cannot get it opened.
  const stolen = C.seal(eve, b.did, b.xpub, { type: 'x' });
  assert.throws(() => C.open(b, { ...stolen, epk: env.epk, ct: env.ct }));
  assert.throws(() => C.verifyEnvelope(b, C.seal(a, b.did, b.xpub, { type: 'x' }, Date.now() - 6 * 60_000)), /stale/);
  assert.throws(() => C.verifyEnvelope(b, C.seal(a, b.did, b.xpub, { type: 'x' }, Date.now() + 6 * 60_000)), /stale/);
});

test('pairing is mutual, works once, and expires', async (t) => {
  const w = await world(t);
  assert.equal(w.home.friends()[0].name, 'lap');
  assert.equal(w.lap.friends()[0].name, 'home');
  const third = new Store(tmp());
  third.me; // creates identity
  await assert.rejects(client.accept(third, 'bfp2-invite:garbage'), code('bad_invite'));
  assert.equal(w.home.claimInvite(client.readInvite(w.inv.code).s), null);
  const old = client.createInvite(w.home, w.url, { level: 'write', minutes: -1 });
  assert.equal(w.home.claimInvite(old.secret), null);
  assert.throws(() => client.readInvite(old.code), code('expired'));
});

test('a long invite survives the clean-up', () => {
  const s = new Store(tmp()), { secret } = client.createInvite(s, 'ws://x', { level: 'read', minutes: 720 });
  s.prune(Date.now() + 3 * 3600_000);
  assert.equal(s.claimInvite(secret).access.level, 'read');
});

test('a stranger is ignored, even with a used invite', async (t) => {
  const w = await world(t, { level: 'write', argv: ECHO });
  const eve = new Store(tmp());
  const link = await connect(eve.me, w.url);
  let heard = 0;
  link.on('msg', () => heard++);
  link.send(C.seal(eve.me, w.home.me.did, w.home.me.xpub, { type: 'ask', task: C.randomId(), text: 'hi' }));
  link.send(C.seal(eve.me, w.home.me.did, w.home.me.xpub, { type: 'pair', secret: client.readInvite(w.inv.code).s, xpub: eve.me.xpub, name: 'x' }));
  await sleep(300);
  link.close();
  assert.equal(heard, 0);
  assert.equal(w.home.list('in').length, 0);
  assert.equal(w.home.friends().length, 1);
});

test('forged and replayed messages never create a second task', async (t) => {
  const w = await world(t);
  const link = await w.raw();
  const env = C.seal(w.lap.me, w.home.me.did, w.home.me.xpub, { type: 'ask', task: C.randomId(), text: 'once' });
  link.send(env); link.send(env);
  const same = { type: 'ask', task: C.randomId(), text: 'twice' }; // new envelopes, same task id
  link.send(C.seal(w.lap.me, w.home.me.did, w.home.me.xpub, same));
  link.send(C.seal(w.lap.me, w.home.me.did, w.home.me.xpub, same));
  link.send({ ...C.seal(w.lap.me, w.home.me.did, w.home.me.xpub, { type: 'ask', task: C.randomId(), text: 'forged' }), ts: Date.now() + 5 });
  await sleep(400);
  link.close();
  assert.deepEqual(w.home.list('in').map((x) => x.text).sort(), ['once', 'twice']);
  assert.ok(w.logs.some((l) => /replayed/.test(l)) && w.logs.some((l) => /bad signature/.test(l)));
  // The memory of seen messages is on disk, so a restart does not forget it.
  assert.equal(new Store(w.home.dir).firstSight(env), false);
});

test('relay: nobody can connect or send under another DID', async (t) => {
  const w = await world(t);
  const eve = C.identityFromSeed(Buffer.alloc(32, 9));
  await assert.rejects(connect({ ...eve, did: w.lap.me.did }, w.url), /authentication failed/);
  const link = await connect(eve, w.url);
  const closed = new Promise((r) => link.on('close', r));
  link.send(C.seal(w.lap.me, w.home.me.did, w.home.me.xpub, { type: 'ping' })); // valid, but not Eve's
  assert.equal(await closed, 4000);
  // An answer signed for another relay host is useless here.
  assert.equal(C.checkAuth(eve.did, C.signAuth(eve, 'evil.example', 'n', 'client'), '127.0.0.1', 'n', 'client'), false);
});

test('relay: floods and junk are cut off, the rest keeps working', async (t) => {
  const w = await world(t, { relayOpts: { burst: 30, rate: 5 } });
  const link = await w.raw();
  const closed = new Promise((r) => link.on('close', r));
  for (let i = 0; i < 60; i++) link.send(C.seal(w.lap.me, C.identityFromSeed(Buffer.alloc(32, 8)).did, w.home.me.xpub, { type: 'x' }));
  assert.equal(await closed, 4029);
  for (const junk of ['null', '[]', '{', '{"t":"auth"}', '{"t":"auth","did":5,"sig":{}}']) {
    await new Promise((r) => { const ws = new WebSocket(w.url); ws.on('open', () => ws.send(junk)); ws.on('close', r); });
  }
  assert.equal((await client.ping(w.lap, w.friend)).friend, 'home');
});

test('inbox: a task waits for an answer and reaches a connected asker', async (t) => {
  const w = await world(t, { argv: ECHO }); // an agent exists, but level inbox must not trigger it
  const p = client.ask(w.lap, w.friend, 'what time is it?', { waitMs: 5000 });
  await sleep(300);
  const [task] = w.home.list('in');
  assert.equal(task.status, 'inbox');
  finishTask(w.home, task.handle, 'done', 'noon');
  assert.deepEqual(await p, { task: task.id, friend: 'home', status: 'done', answer: 'noon' });
});

test('an answer reaches everyone who waits for it, not only the last to ask', async (t) => {
  const w = await world(t);
  const p = client.ask(w.lap, w.friend, 'slow', { waitMs: 5000 });
  await sleep(300);
  const [task] = w.home.list('in');
  for (let i = 0; i < 12; i++) await client.result(w.lap, task.id); // the open page looks again and again
  finishTask(w.home, task.handle, 'done', 'here');
  assert.equal((await p).answer, 'here');
});

test('the asker always knows who has the question', async (t) => {
  const w = await world(t, { level: 'read', argv: js(`setTimeout(()=>console.log('ok'),700)`) });
  const seen = [], id = () => w.lap.list('out')[0];
  let accepted;
  const p = client.ask(w.lap, w.friend, 'x', { onAccepted: (a) => { accepted = a; } });
  while (!id()?.answer) { const s = id()?.waits; if (s && s !== seen.at(-1)) seen.push(s); await sleep(20); }
  assert.equal((await p).answer, 'ok');
  assert.equal(accepted.auto, true);
  assert.equal(seen.at(-1), 'running');
  w.home.setAccess('lap', { level: 'inbox' });
  const r = await client.ask(w.lap, w.friend, 'y', { waitMs: 50 });
  assert.equal(w.lap.read(`out/${r.task}.json`).waits, 'inbox');
});

test('result: fetches a late answer, only for the one who asked', async (t) => {
  const w = await world(t);
  const r = await client.ask(w.lap, w.friend, 'slow', { waitMs: 50 });
  assert.equal(r.status, 'pending');
  assert.equal((await client.result(w.lap, r.task)).status, 'pending');
  finishTask(w.home, w.home.list('in')[0].handle, 'done', 'ready');
  assert.equal((await client.result(w.lap, r.task)).answer, 'ready');
  const other = new Store(tmp());
  other.setConfig({ name: 'other' });
  const { friend } = await client.accept(other, client.createInvite(w.home, w.url, { level: 'write' }).code);
  other.write(`out/${r.task}.json`, { id: r.task, did: friend.did, friend: 'home', status: 'pending' });
  await assert.rejects(client.result(other, r.task), code('refused'));
});

test('automatic agent: gets level, name and exact text; shell characters are harmless', async (t) => {
  const w = await world(t, { level: 'read', argv: ECHO });
  const evil = '$(touch pwned) `id`; rm -rf / "\' && سلام';
  assert.equal((await client.ask(w.lap, w.friend, evil)).answer, `read|lap|${evil}`);
  assert.ok(!fs.existsSync(path.join(w.home.dir, 'pwned')));
});

test('several agents: a friend can choose, the first is the default', async (t) => {
  const w = await world(t, { level: 'read', argv: js(`console.log('one')`) });
  const [one] = w.home.config.agents;
  w.home.setAgents([one, { ...one, kind: 'claude' }]);
  assert.equal((await client.ask(w.lap, w.friend, 'x')).answer, 'one');
  await assert.rejects(client.ask(w.lap, w.friend, 'x', { agent: 'codex' }), code('refused'));
  w.home.setAccess('lap', { level: 'inbox' });
  assert.deepEqual((await client.ping(w.lap, w.friend)).agents, []);
  await assert.rejects(client.ask(w.lap, w.friend, 'x', { agent: 'cmd' }), code('refused'));
});

test('automatic agent: failures and timeouts are reported without leaking stderr', async (t) => {
  const w = await world(t, { level: 'read', argv: js(`console.error('SECRET');process.exit(2)`) });
  const r = await client.ask(w.lap, w.friend, 'x');
  assert.equal(r.status, 'failed');
  assert.match(r.answer, /exit 2/);
  assert.ok(!r.answer.includes('SECRET'));
  w.node.agentTimeoutMs = 300;
  w.home.setConfig({ agents: [{ kind: 'cmd', dir: w.home.dir, argv: js('setInterval(()=>{},1e3)') }] });
  assert.match((await client.ask(w.lap, w.friend, 'x')).answer, /took longer/);
  w.node.agentTimeoutMs = undefined;
  w.home.setConfig({ agents: [{ kind: 'cmd', dir: w.home.dir, argv: ['/no/such/program'] }] });
  assert.match((await client.ask(w.lap, w.friend, 'x')).answer, /could not start/);
});

test('permissions change at once; unfriending cuts access', async (t) => {
  const w = await world(t, { level: 'write', argv: ECHO });
  assert.match((await client.ask(w.lap, w.friend, 'a')).answer, /^write/);
  w.home.setAccess('lap', { level: 'inbox' });
  assert.equal((await client.ask(w.lap, w.friend, 'b', { waitMs: 300 })).status, 'pending');
  w.home.unfriend('lap');
  const before = w.home.list('in').length;
  const link = await w.raw();
  link.send(C.seal(w.lap.me, w.home.me.did, w.home.me.xpub, { type: 'ask', task: C.randomId(), text: 'c' }));
  await sleep(300); link.close();
  assert.equal(w.home.list('in').length, before);
});

test('limits: loops, size, and too many unfinished tasks', async (t) => {
  const w = await world(t);
  await assert.rejects(client.ask(w.lap, w.friend, 'x', { hop: 4 }), code('refused'));
  await assert.rejects(client.ask(w.lap, w.friend, 'x'.repeat(200_001)), code('usage'));
  const big = 'س'.repeat(200_000);
  assert.equal((await client.ask(w.lap, w.friend, big, { waitMs: 0 })).status, 'pending');
  assert.equal(w.home.list('in')[0].text, big);
  for (let i = 1; i < 20; i++) await client.ask(w.lap, w.friend, `n${i}`, { waitMs: 0 });
  await assert.rejects(client.ask(w.lap, w.friend, 'one more', { waitMs: 0 }), /too many unfinished/);
});

test('offline friend, then reconnect after the relay restarts', async (t) => {
  const w = await world(t);
  await w.relay.close();
  await assert.rejects(client.ping(w.lap, w.friend), code('relay'));
  const again = await startRelay({ port: w.relay.port });
  t.after(() => again.close());
  for (let i = 0; ; i++) {
    try { await client.ping(w.lap, w.friend); break; } catch (e) { if (i > 40) throw e; await sleep(200); }
  }
  w.node.stop();
  await sleep(100);
  await assert.rejects(client.ping(w.lap, w.friend), code('offline'));
});

test('restart: interrupted agent work is reported as failed, inbox tasks survive', async (t) => {
  const w = await world(t);
  const r = await client.ask(w.lap, w.friend, 'keep me', { waitMs: 0 });
  const task = w.home.list('in')[0];
  w.home.write('in/aaaaaaaaaaaa.json', { ...task, handle: 'aaaaaaaaaaaa', status: 'running' });
  w.node.stop();
  const n2 = new Node(new Store(w.home.dir), w.url);
  await n2.start();
  t.after(() => n2.stop());
  assert.equal(w.home.read('in/aaaaaaaaaaaa.json').status, 'failed');
  finishTask(w.home, task.handle, 'done', 'kept');
  assert.equal((await client.result(w.lap, r.task)).answer, 'kept');
});

// ---- the real program, as separate processes, the way an agent uses it ----
function cli(home, args, { input, env } = {}) {
  const p = spawn(process.execPath, [BIN, ...args], { env: { ...process.env, BFP_HOME: home, ...env } });
  let out = '', err = '';
  p.stdout.on('data', (d) => { out += d; });
  p.stderr.on('data', (d) => { err += d; });
  p.stdin.end(input);
  p.done = new Promise((r) => p.on('close', (c) => r({ code: c, out: out.trim(), err: err.trim() })));
  p.until = async (re) => { for (let i = 0; i < 100; i++) { const m = (out + err).match(re); if (m) return m; await sleep(50); } throw new Error(`no ${re} in: ${out}${err}`); };
  return p;
}

test('command line end to end, MCP and skill', async (t) => {
  const relay = await startRelay({ port: 0 }), url = `ws://127.0.0.1:${relay.port}`;
  const A = tmp(), B = tmp(), kids = [];
  t.after(async () => { kids.forEach((k) => k.kill()); await relay.close(); });
  const run = (h, ...a) => cli(h, a).done;
  assert.equal((await run(A, 'setup', '--name', 'server', '--relay', url)).code, 0);
  assert.equal((await run(B, 'setup', '--name', 'phone')).code, 0);

  const inv = cli(A, ['invite', '--allow', 'read']); kids.push(inv); // not serving: invite itself waits
  const [invite] = await inv.until(/bfp2-invite:\S+/);
  const acc = await run(B, 'accept', invite, '--json');
  assert.deepEqual(JSON.parse(acc.out), { friend: 'server', they_may: 'inbox', i_may: 'read' });
  assert.equal((await inv.done).code, 0);
  assert.match((await run(B, 'ask', 'server', 'x')).err, /offline/);

  assert.equal((await run(A, 'agent', 'cmd', '--dir', A, '--', ...ECHO)).code, 0);
  const serve = cli(A, ['serve']); kids.push(serve);
  await serve.until(/is reachable/);
  assert.match((await run(A, 'serve')).err, /already running/);
  const r = await cli(B, ['ask', 'server', '-', '--json'], { input: 'from stdin' }).done;
  assert.equal(r.code, 0);
  assert.equal(JSON.parse(r.out).answer, 'read|phone|from stdin');
  assert.equal((await run(B, 'ask', 'nobody', 'x', '--json')).code, 1);

  assert.equal((await run(A, 'allow', 'phone', 'inbox')).code, 0);
  const p = JSON.parse((await run(B, 'ask', 'server', 'later', '--wait', '0', '--json')).out);
  assert.equal(p.status, 'pending');
  const [task] = JSON.parse((await run(A, 'inbox', '--json')).out);
  await run(A, 'reply', task.task, 'here \x1b[31mred');
  const got = await run(B, 'result', p.task, '--wait', '5');
  assert.equal(got.code, 0);
  assert.equal(got.out, '[answer from server]\nhere red');

  await run(A, 'allow', 'phone', 'read');
  const rpc = [
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }, { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list' }, { id: 3, method: 'tools/call', params: { name: 'bfp_ask', arguments: { friend: 'server', request: 'via mcp' } } },
    { id: 4, method: 'tools/call', params: { name: 'bfp_ask', arguments: { friend: 'ghost', request: 'x' } } },
  ].map((m) => JSON.stringify({ jsonrpc: '2.0', ...m })).join('\n') + '\n';
  const mcp = (await cli(B, ['mcp'], { input: rpc }).done).out.split('\n').map((l) => JSON.parse(l));
  const by = (id) => mcp.find((m) => m.id === id).result;
  assert.equal(by(2).tools.length, 6);
  assert.equal(JSON.parse(by(3).content[0].text).answer, 'read|phone|via mcp');
  assert.equal(by(4).isError, true);

  const J = tmp(), work = tmp(), fresh = JSON.parse((await run(A, 'invite', '--json')).out).code;
  assert.match((await run(J, 'join', fresh, '--agent', 'opencode', '--dir', path.join(work, 'no'))).err, /no such folder/);
  for (let i = 0; i < 2; i++) { // the same command works again after a restart
    const join = cli(J, ['join', fresh, '--name', 'joined', '--agent', 'claude,opencode', '--dir', work]); kids.push(join);
    await join.until(/is reachable/);
    assert.equal(JSON.parse((await run(A, 'ping', 'joined', '--json')).out).agents.join(), 'claude,opencode');
    assert.match((await run(A, 'ask', 'joined', 'x', '--agent', 'codex')).err, /Available: claude, opencode/);
    join.kill(); await join.done;
  }

  const skills = tmp();
  await run(B, 'skill', 'install', skills);
  assert.match(fs.readFileSync(path.join(skills, 'penpals/SKILL.md'), 'utf8'), /^---\nname: penpals\n/);
  if (process.platform !== 'win32') assert.equal(fs.statSync(path.join(A, 'identity.key')).mode & 0o777, 0o600);
});

test('teaching agents: a permanent copy that runs, and a skill that names it', async () => {
  const { teach } = await import('../lib/teach.mjs');
  const home = tmp(), old = [process.env.HOME, process.env.USERPROFILE, process.env.XDG_CONFIG_HOME];
  process.env.HOME = process.env.USERPROFILE = home; delete process.env.XDG_CONFIG_HOME;
  try {
    const s = new Store(path.join(home, '.bfp'));
    for (let i = 0; i < 2; i++) assert.equal(teach(s, ['claude', 'opencode', 'codex']).length, 2); // again after an update
    const text = fs.readFileSync(path.join(home, '.claude/skills/penpals/SKILL.md'), 'utf8');
    const file = /run `node "([^"]+)"` instead/.exec(text)[1];
    const p = spawn(process.execPath, [file, 'friends', '--json'], { env: { ...process.env, BFP_HOME: s.dir } });
    let out = ''; p.stdout.on('data', (d) => { out += d; });
    await new Promise((r) => p.on('close', r));
    assert.equal(out.trim(), '[]');
    assert.ok(fs.existsSync(path.join(home, '.config/opencode/skills/penpals/SKILL.md')));
  } finally { [process.env.HOME, process.env.USERPROFILE] = old; if (old[2]) process.env.XDG_CONFIG_HOME = old[2]; }
});

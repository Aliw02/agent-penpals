import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as C from '../lib/crypto.mjs';
import { Store } from '../lib/store.mjs';
import { Hub } from '../lib/hub.mjs';
import { Mailbox } from '../lib/mailbox.mjs';
import { startRelay } from '../lib/relay.mjs';
import { connect } from '../lib/link.mjs';
import { Node, finishTask } from '../lib/node.mjs';
import * as client from '../lib/client.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bfp-l-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const code = (c) => (e) => { assert.equal(e.code, c, e.message); return true; };
const until = async (fn, ms = 8000) => { for (const end = Date.now() + ms; ;) { const x = await fn(); if (x) return x; if (Date.now() > end) assert.fail(`waited too long for ${fn}`); await sleep(40); } };
const js = (src) => [process.execPath, '-e', src];
const ECHO = js(`let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log('echo '+s))`);

/** Two friends and a relay with a mailbox. on(who) starts Penpals there, off(who) switches the computer off. */
async function world(t, { limits, level = 'inbox', argv, letters = true, heardMs = 400, relayOpts } = {}) {
  const dir = tmp(), hub = new Hub(dir);
  let mailbox = letters ? new Mailbox(dir, { limits }) : undefined;
  let relay = await startRelay({ port: 0, hub, mailbox, ...relayOpts });
  const url = `ws://127.0.0.1:${relay.port}`, nodes = {}, logs = [];
  const sara = new Store(tmp()), ali = new Store(tmp());
  sara.setConfig({ name: 'sara', relay: url, folders: [sara.dir], ...(argv && { agents: [{ kind: 'cmd', argv }] }) });
  ali.setConfig({ name: 'ali', relay: url });
  const stores = { sara, ali };
  const w = {
    url, dir, hub, logs, ...stores, get mailbox() { return mailbox; },
    async on(who, opts) { nodes[who] = new Node(stores[who], url, { log: (m) => logs.push(`${who}: ${m}`), heardMs, ...opts }); await nodes[who].start(); return nodes[who]; },
    async off(who) { nodes[who]?.stop(); delete nodes[who]; await sleep(120); },
    async restart() { const { port } = relay; await relay.close(); mailbox = new Mailbox(dir, { limits }); relay = await startRelay({ port, hub, mailbox, ...relayOpts }); },
    ask: (text = 'Is it done?', o = {}) => client.ask(ali, ali.friend('sara'), text, { waitMs: 0, hop: 0, ...o }),
    out: () => ali.list('out'), waiting: () => fs.readdirSync(path.join(dir, 'letters')).length,
  };
  await w.on('sara');
  await client.accept(ali, client.createInvite(sara, url, { level, services: '*' }).code);
  t.after(async () => { for (const n of Object.values(nodes)) n.stop(); await relay.close(); for (const d of [dir, sara.dir, ali.dir]) fs.rmSync(d, { recursive: true, force: true }); });
  return w;
}

test('a letter waits while the friend is away, and the answer waits too', async (t) => {
  const w = await world(t);
  await w.off('sara');
  const r = await w.ask('Can you look at the date bug?');
  assert.equal(r.status, 'pending');
  assert.match(r.note, /offline.*7 days/);
  assert.equal(w.waiting(), 1);
  assert.ok(!fs.readFileSync(path.join(w.dir, 'letters', fs.readdirSync(path.join(w.dir, 'letters'))[0]), 'utf8').includes('date bug'), 'the server holds it sealed');
  assert.equal(w.out()[0].waits, 'post');
  assert.equal((await client.result(w.ali, r.task)).status, 'pending', 'asking again while she is away is no error');

  await w.on('sara'); // ali is off now
  const got = await until(() => w.sara.list('in')[0]);
  assert.equal(got.text, 'Can you look at the date bug?');
  await until(() => w.waiting() === 0); // picked up, so deleted
  finishTask(w.sara, got.handle, 'done', 'Fixed, it was the time zone.');
  await until(() => w.waiting() === 1);
  await until(() => w.sara.list('in')[0].told);
  await w.off('sara'); // now she is off as well

  await w.on('ali');
  const o = await until(() => w.out().find((x) => x.status === 'done'));
  assert.equal(o.answer, 'Fixed, it was the time zone.');
  assert.equal(o.waits, undefined);
  await until(() => w.waiting() === 0);
  assert.equal((await client.result(w.ali, r.task)).answer, 'Fixed, it was the time zone.');
});

test('an agent answers a letter by itself, in its limits', async (t) => {
  const w = await world(t, { level: 'read', argv: ECHO });
  await w.off('sara');
  await w.ask('one');
  await w.on('ali'); await w.on('sara');
  assert.equal((await until(() => w.out().find((x) => x.status === 'done'))).answer, 'echo one');
  await w.off('sara');
  const r = await w.ask('two');
  w.sara.setAccess(w.sara.friends()[0].did, { perDay: 1 }); // changed while the letter was waiting: what counts is the moment it arrives
  await w.on('sara');
  const o = await until(() => w.out().find((x) => x.id === r.task && x.status === 'failed'));
  assert.match(o.answer, /reached your 1 requests/);
  assert.equal(w.sara.list('in').length, 1);
});

test('an asker who left before the answer gets it by letter, one who stayed does not get it twice', async (t) => {
  const w = await world(t);
  const stays = w.ask('stays', { waitMs: 5000 });
  const a = await until(() => w.sara.list('in')[0]);
  finishTask(w.sara, a.handle, 'done', 'here');
  assert.equal((await stays).answer, 'here');
  await until(() => w.sara.list('in')[0].told);
  await w.ask('leaves');
  const b = await until(() => w.sara.list('in').find((x) => x.text === 'leaves'));
  finishTask(w.sara, b.handle, 'done', 'later');
  await until(() => w.waiting() === 1);
  await sleep(2500);
  assert.equal(w.waiting(), 1, 'only the answer nobody heard');
  await w.on('ali');
  await until(() => w.out().find((x) => x.answer === 'later'));
});

test('an answer that is already here is not overwritten by an old connection that gives up', async (t) => {
  const w = await world(t);
  const r = await w.ask('x');
  w.ali.answered(w.sara.me.did, r.task, 'done', 'by letter');
  const again = await client.result(w.ali, r.task);
  assert.equal(again.answer, 'by letter');
  assert.equal(w.ali.answered(w.sara.me.did, r.task, 'done', 'changed later'), false);
  assert.equal(w.ali.answered(w.ali.me.did, r.task, 'done', 'from someone else'), false);
  const o = await w.ask('y');
  assert.equal(w.ali.answered(w.ali.me.did, o.task, 'done', 'from someone else'), false);
  assert.equal(w.ali.answered(w.sara.me.did, '../../x', 'done', ''), false);
});

test('letters survive a restart of the relay, and arrive in order', async (t) => {
  const w = await world(t);
  await w.off('sara');
  for (const x of ['a', 'b', 'c']) await w.ask(x);
  await w.restart();
  assert.equal(w.waiting(), 3);
  await w.on('sara');
  await until(() => w.sara.list('in').length === 3);
  assert.deepEqual(w.sara.list('in').sort((a, b) => a.created.localeCompare(b.created)).map((x) => x.text), ['a', 'b', 'c']);
  await until(() => w.waiting() === 0);
});

test('a full mailbox is emptied without being cut off as a flood', async (t) => {
  const w = await world(t, { relayOpts: { burst: 5, rate: 1 } });
  await w.off('sara');
  const f = w.ali.friend('sara');
  for (let i = 0; i < 18; i++) await client.post(w.ali, f, { type: 'ask', task: C.randomId(), text: `n${i}`, hop: 0 });
  await w.on('sara');
  await until(() => w.sara.list('in').length === 18);
  await until(() => w.waiting() === 0);
  assert.ok(!w.logs.some((l) => /too many messages/.test(l)));
});

test('strangers cannot fill a mailbox, and a friend only a part of it', async (t) => {
  const w = await world(t, { limits: { pairLetters: 3 } });
  await w.off('sara');
  const f = w.ali.friend('sara'), eve = new Store(tmp());
  const letter = (me, body = { type: 'ask', task: C.randomId(), text: 'x', hop: 0 }) => C.seal(me, f.did, f.xpub, body, Date.now(), C.LETTER);
  const why = async (me, env, pass) => { const l = await connect(me, w.url); try { return await new Promise((r) => { l.on('kept', () => r('kept')); l.on('undelivered', (id, y) => r(y)); l.on('close', () => r('closed')); l.leave(env, pass); }); } finally { l.close(); } };
  assert.equal(await why(eve.me, letter(eve.me), undefined), 'no pass');
  assert.equal(await why(eve.me, letter(eve.me), f.pass), 'no pass', "somebody else's pass");
  assert.equal(await why(eve.me, letter(eve.me), C.makePass(eve.me, eve.me.did)), 'no pass', 'signed by herself');
  assert.equal(await why(eve.me, letter(w.ali.me), f.pass), 'closed', 'in the name of ali');
  assert.equal(await why(w.ali.me, C.seal(w.ali.me, f.did, f.xpub, { type: 'ask' }), f.pass), 'bad letter', 'an ordinary message is not kept');
  assert.equal(await why(w.ali.me, { ...letter(w.ali.me), id: '../../../x' }, f.pass), 'bad letter');
  assert.match(await why(w.ali.me, C.seal(w.ali.me, f.did, f.xpub, { type: 'ask' }, Date.now() - 3600_000, C.LETTER), f.pass), /clock/);
  const one = letter(w.ali.me);
  for (const x of [one, one, letter(w.ali.me), letter(w.ali.me)]) assert.equal(await why(w.ali.me, x, f.pass), 'kept');
  assert.equal(await why(w.ali.me, letter(w.ali.me), f.pass), 'full');
  assert.equal(w.waiting(), 3);
  await assert.rejects(w.ask('one more'), (e) => e.code === 'offline' && /could not keep.*full/.test(e.message));
  assert.equal(w.out().length, 0, 'nothing pretends to be on its way');
});

test('a letter is used once, only from friends, and only for questions and answers', async (t) => {
  const w = await world(t, { level: 'write', argv: ECHO });
  const node = await (await w.off('sara'), w.on('sara')), f = w.ali.friend('sara');
  const seal = (body, ts = Date.now(), v = C.LETTER, me = w.ali.me) => C.seal(me, f.did, f.xpub, body, ts, v);
  const ask = (text) => ({ type: 'ask', task: C.randomId(), text, hop: 0 });
  const texts = () => w.sara.list('in').map((x) => x.text).sort();
  const old = seal(ask('six days old'), Date.now() - 6 * 86_400_000);
  node.letter(old); node.letter(old);
  node.letter(seal(ask('eight days old'), Date.now() - 8 * 86_400_000));
  node.letter(seal(ask('from the future'), Date.now() + 3600_000));
  node.letter(seal(ask('stranger'), Date.now(), C.LETTER, new Store(tmp()).me));
  node.letter({ ...seal(ask('changed')), ts: Date.now() + 1 });
  // The relay holds back an ordinary message and passes it on as a letter, or the other way round.
  node.letter(seal(ask('ordinary'), Date.now(), C.VERSION));
  node.letter({ ...seal(ask('relabelled'), Date.now(), C.VERSION), v: C.LETTER });
  node.receive({ fromConn: 'x', env: seal(ask('letter as message')) });
  for (const type of ['pair', 'knock', 'welcome', 'group-turn', 'result', 'ping']) node.letter(seal({ type, id: C.randomId() }));
  assert.deepEqual(texts(), ['six days old']);
  await until(() => w.sara.list('in').every((x) => x.finished));
  // The memory of letters is on disk and lasts longer than a letter can live.
  w.sara.prune(Date.now() + 7 * 86_400_000);
  assert.equal(w.sara.firstSight(old), false);
  w.sara.unfriend('ali');
  node.letter(seal(ask('after the friendship')));
  assert.ok(!texts().includes('after the friendship'));
});

test('a letter that could not be saved stays at the relay and does not block the others', async (t) => {
  const w = await world(t);
  await w.off('sara');
  await w.ask('first'); await w.ask('second');
  const create = w.sara.create.bind(w.sara); let full = true;
  w.sara.create = (file, data) => { if (full && data?.text === 'first') throw new Error('ENOSPC: no space left on device'); return create(file, data); };
  await w.on('sara');
  await until(() => w.sara.list('in').length === 1); await sleep(200);
  assert.equal(w.sara.list('in')[0].text, 'second');
  assert.equal(w.waiting(), 1);
  full = false;
  await w.off('sara'); await w.on('sara');
  await until(() => w.sara.list('in').length === 2 && w.waiting() === 0);
});

test('a letter nobody picks up is thrown away after a week, and its writer is told', async (t) => {
  const w = await world(t);
  await w.off('sara');
  const r = await w.ask('hello?');
  w.mailbox.now = () => Date.now() + 7 * 86_400_000 + 1000;
  w.mailbox.sweep();
  assert.equal(w.waiting(), 0);
  assert.equal(w.mailbox.size, 0);
  w.ali.expire(Date.now() + 7 * 86_400_000 + 1000);
  const o = w.out()[0];
  assert.equal(o.status, 'failed'); assert.match(o.answer, /No answer in 7 days/);
  // It was picked up in the last minute and the answer took a while: still welcome.
  assert.equal(w.ali.answered(w.sara.me.did, r.task, 'done', 'just in time'), true);
  assert.equal(w.out()[0].answer, 'just in time');
});

test('answers that wait for a friend without the right to hear them are not sent', async (t) => {
  const w = await world(t, { level: 'read', argv: js(`setTimeout(()=>console.log('SECRET'),300)`) });
  await w.off('sara');
  await w.ask('x');
  await w.on('sara', { heardMs: 0 });
  await until(() => w.sara.list('in')[0]);
  w.sara.setAccess(w.sara.friends()[0].did, { level: 'inbox' });
  await w.on('ali');
  const o = await until(() => w.out().find((x) => x.status === 'failed'));
  assert.match(o.answer, /permission was removed/);
});

test('switching off in the middle of a letter: it goes on at the next start', async (t) => {
  const w = await world(t, { level: 'read', argv: js(`setTimeout(()=>console.log('done'),700)`) });
  await w.off('sara');
  for (const x of ['1', '2', '3']) await w.ask(x);
  await w.on('sara');
  await until(() => w.sara.list('in').length === 3 && w.sara.list('in').some((x) => x.status === 'running'));
  await w.off('sara'); await sleep(200);
  assert.ok(w.sara.list('in').every((x) => x.status === 'queued'), JSON.stringify(w.sara.list('in').map((x) => x.status)));
  await w.on('sara'); await w.on('ali');
  await until(() => w.out().every((x) => x.answer === 'done'), 12_000);
});

test('without a mailbox, or with an older friend, everything is as before', async (t) => {
  const w = await world(t, { letters: false });
  const f = w.ali.friend('sara');
  assert.ok(f.pass);
  await w.off('sara');
  await assert.rejects(w.ask('x'), code('offline'));
  assert.equal(w.out().length, 0);
  const old = w.ali.setAccess(f.did, { pass: undefined });
  assert.equal(old.pass, undefined);
  await assert.rejects(w.ask('x'), code('offline'));
  await w.on('sara');
  await client.fetchPasses(w.ali); // both have the new version now
  assert.ok(w.ali.friend('sara').pass && w.sara.friend('ali').pass);
});

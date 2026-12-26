import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { Store } from '../lib/store.mjs';
import { Hub } from '../lib/hub.mjs';
import { startRelay } from '../lib/relay.mjs';
import { Guide, guideAnswer } from '../lib/guide.mjs';
import * as client from '../lib/client.mjs';
import { uiApi } from '../lib/ui.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bfp-g-'));
async function world(t, opts) {
  const hub = new Hub(tmp()), relay = await startRelay({ port: 0, hub }), url = `ws://127.0.0.1:${relay.port}/`;
  const guide = new Guide(new Store(tmp()), { url, ...opts });
  await guide.start(); relay.seat(guide);
  t.after(async () => { guide.stop(); await relay.close(); });
  const me = new Store(tmp()); me.setConfig({ name: 'new', relay: url });
  return { hub, relay, url, guide, me };
}

test('the guide finds the right ready answer, in both languages', () => {
  for (const [q, a] of [
    ['What can a friend do on my computer?', /Only what you choose/], ['Can someone run commands on my PC?', /Nobody can run commands/], ['is it safe?', /Only what you choose/],
    ['What happens if the other computer is off?', /sealed letter/], ['do both computers have to be on', /sealed letter/], ['What does the server see?', /not what it says/],
    ['Does it work with Codex?', /Claude Code and OpenCode can answer/], ['How much does it cost?', /free and open source/], ['how do groups work', /add their agents to a group/],
    ['How do I connect my other computer?', /Connect someone/], ['how do I uninstall it', /penpals uninstall/], ['how do I turn it off?', /penpals stop/], ['does it run on Windows?', /Node\.js 20/], ['has it had a security audit?', /nobody outside has reviewed/],
    ['Are you an AI?', /not an AI/], ['What is Penpals?', /ask an agent on another computer/], ['hello', /everything works/], ['Can I run my own server?', /penpals relay/], ['which folders are shared', /Only folders you add/], ['I am stuck, it does not work', /Aliwey makes/],
    ['ماذا يستطيع الصديق أن يفعل على جهازي؟', /ما تختاره أنت/], ['شنو يصير إذا الحاسبة طافية؟', /مختومة/], ['هل هو مجاني؟', /مفتوح المصدر/], ['هلو', /كل شيء يعمل/], ['شنو يشوف السيرفر؟', /ولا يرى ما فيه/], ['هل تقرأون رسائلي', /ولا يرى ما فيه|مختومة/], ['وكيل صديقي يگدر يحذف ملفاتي؟', /ما تختاره أنت/], ['شلون أربط جهازي الثاني', /رابطاً/], ['من أنت؟', /لست ذكاءً/],
    ['write me a poem about cats', /none of them fits/], ['اكتب لي قصيدة عن القطط', /ولا واحد منها/],
  ]) assert.match(guideAnswer(q), a, q);
});

test('every question the page suggests has a ready answer', () => {
  const all = [...fs.readFileSync('ui/app.js', 'utf8').matchAll(/guideAsk: \[(.*?)\]/g)].map((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]));
  assert.deepEqual(all.map((x) => x.length), [3, 3]);
  for (const [i, want] of [/Only what you choose|ما تختاره أنت/, /not what it says|ولا يرى ما فيه/, /sealed letter|رسالةً مختومة/].entries()) for (const l of all) assert.match(guideAnswer(l[i]), want, l[i]);
});

test('somebody without friends meets the guide and gets an answer', async (t) => {
  const w = await world(t);
  const page = uiApi(w.me), f = w.me.friendByDid((await page.guide()).friend);
  assert.equal(page.state().ready, false, 'the first setup still comes');
  assert.equal(f.name, 'Guide'); assert.equal(f.guide, true);
  assert.deepEqual([f.level, f.services], ['none', []], 'the guide may do nothing here');
  assert.equal(f.mine.services[0].id, 'guide');
  const r = await client.ask(w.me, f, 'What does it cost?', { service: 'guide', waitMs: 5000, hop: 0 });
  assert.match(r.answer, /free/);
  assert.equal((await client.meetGuide(w.me)).did, f.did); // no second invitation
  assert.equal(w.hub.stats.today.guided, 1);
  await assert.rejects(client.ask(w.me, f, 'x', { hop: 0, waitMs: 1000 }), /choose one of your services/);
  await new Promise((r) => setTimeout(r, 300));
  w.guide.tidy(Date.now() + 40 * 60_000);
  assert.equal(w.guide.store.list('in').length, 0, 'answered questions go soon');
  w.guide.tidy(Date.now() + 8 * 86_400_000);
  assert.equal(w.guide.store.friends().length, 0);
  assert.equal(w.guide.store.list('in').length, 0);
});

test('the guide has limits, and a server without one says so', async (t) => {
  const w = await world(t, { perHour: 2, perDay: 3 });
  assert.ok(w.guide.invite('a') && w.guide.invite('a')); assert.equal(w.guide.invite('a'), null);
  assert.ok(w.guide.invite('b')); assert.equal(w.guide.invite('c'), null);
  await assert.rejects(client.meetGuide(w.me), /many visitors/);
  assert.ok(w.guide.invite('a', Date.now() + 25 * 3600_000));
  const bare = await startRelay({ port: 0 }); t.after(() => bare.close());
  w.me.setConfig({ relay: `ws://127.0.0.1:${bare.port}/` });
  await assert.rejects(client.meetGuide(w.me), /has no guide/);
});

test('command line: one command, nothing set up before', async (t) => {
  const w = await world(t);
  const home = tmp();
  const run = (...a) => new Promise((r) => { const c = spawn(process.execPath, ['bin/bfp.mjs', ...a], { env: { ...process.env, BFP_HOME: home } }); let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; }); c.on('close', (code) => r({ code, out, err })); });
  const a = await run('guide', '--relay', w.url);
  assert.equal(a.code, 0, a.err); assert.match(a.out, /answer from Guide[\s\S]*Only what you choose/); assert.match(a.err, /not an AI/);
  assert.match((await run('guide', 'what does the server see')).out, /not what it says/);
});

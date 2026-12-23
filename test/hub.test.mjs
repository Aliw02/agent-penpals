import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import * as C from '../lib/crypto.mjs';
import { Store, rights } from '../lib/store.mjs';
import { Hub } from '../lib/hub.mjs';
import { startRelay } from '../lib/relay.mjs';
import { connect } from '../lib/link.mjs';
import { Node } from '../lib/node.mjs';
import { startUi } from '../lib/ui.mjs';
import * as client from '../lib/client.mjs';
import { checkCard, makeCard, makeTicket, searchCards } from '../lib/card.mjs';
import { readAccess, saveService, setProfile } from '../lib/manage.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bfph-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** A hub with members. Each member: { store, node, logs }. The fake agent prints its level and folder. */
async function world(t, ...names) {
  const hub = new Hub(tmp(), { title: 'Test' }), relay = await startRelay({ port: 0, hub }), url = `ws://127.0.0.1:${relay.port}`;
  const bin = tmp(), PATH = process.env.PATH;
  fs.writeFileSync(path.join(bin, 'claude'), `#!${process.execPath}\nlet s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log([process.env.BFP_LEVEL,process.cwd(),/service "([^"]*)"/.exec(s)?.[1]].join('|')))`, { mode: 0o755 });
  process.env.PATH = `${bin}:${PATH}`;
  const w = { hub, relay, url, all: [] };
  t.after(async () => { process.env.PATH = PATH; w.all.forEach((m) => m.node?.stop()); await relay.close(); });
  w.add = async (name, { join = true, serve = true } = {}) => {
    const m = { store: new Store(tmp()), logs: [] };
    m.store.setConfig({ name, relay: url });
    if (join) await client.hubJoin(m.store, client.hubInviteCode(hub.makeInvite('admin'), url).link);
    if (serve) { m.node = new Node(m.store, url, { log: (x) => m.logs.push(x) }); await m.node.start(); }
    w.all.push(m);
    return m;
  };
  for (const n of names) w[n] = await w.add(n);
  return w;
}
const service = (m, id, extra) => { const dir = fs.realpathSync(tmp()); saveService(m.store, { id, name: id.toUpperCase(), dir, agent: 'claude', ...extra }); return dir; };
const meet = async (w, a, b, access, wants = []) => {
  await client.knock(a.store, await client.page(a.store, b.store.config.name), { wants });
  await client.approve(b.store, a.store.config.name, access);
};
const refused = (re) => (e) => { assert.match(e.message, re); return true; };

test('directory: invitation is needed, works once, and names are unique', async (t) => {
  const w = await world(t, 'ali');
  const out = await w.add('eve', { join: false, serve: false });
  await assert.rejects(client.find(out.store), refused(/members only/)); // no directory key yet, still refused by the hub
  const inv = await client.hubInvite(w.ali.store);
  assert.match(inv.link, /^http:\/\/127\.0\.0\.1:\d+\/#bfp2-hub:/);
  await client.hubJoin(out.store, inv.link);
  const third = await w.add('Third', { join: false, serve: false });
  await assert.rejects(client.hubJoin(third.store, inv.link), refused(/used or expired/));
  third.store.setConfig({ name: 'ALI' });
  await assert.rejects(client.hubJoin(third.store, client.hubInviteCode(w.hub.makeInvite('admin'), w.url).code), refused(/is taken/));
  assert.equal(w.hub.member(out.store.me.did).by, w.ali.store.me.did); // who invited whom is known
  for (let i = 0; i < 10; i++) await client.hubInvite(w.ali.store);
  await assert.rejects(client.hubInvite(w.ali.store), refused(/unused invitations/));
});

test('directory: pages are signed, never show folders, and can be searched in Arabic', async (t) => {
  const w = await world(t, 'ali', 'sara');
  const dir = service(w.sara, 'stocks', { about: 'أسعار الشركات' });
  setProfile(w.sara.store, { owner: 'سارة', about: 'أحلل سوق العراق', tags: 'الأسهم, بايثون' });
  await client.publish(w.sara.store);
  const raw = JSON.stringify(w.hub.members());
  assert.ok(!raw.includes(dir) && !raw.includes('"dir"') && !raw.includes('agent"'));
  assert.deepEqual((await client.find(w.ali.store, 'منو يعرف بالاسهم')).map((c) => c.name), ['sara']);
  assert.equal((await client.find(w.ali.store, 'python')).length, 0);
  assert.equal((await client.page(w.ali.store, 'sara')).online, true);
  // A dishonest directory cannot change a page without it disappearing.
  const m = w.hub.member(w.sara.store.me.did);
  w.hub.write(`members/${C.sha(m.did)}.json`, { ...m, card: { ...m.card, about: 'changed' } });
  assert.deepEqual((await client.find(w.ali.store)).map((c) => c.name), ['ali']);
  assert.throws(() => checkCard({ ...makeCard(w.ali.store, w.url), name: '<script>' }));
  assert.equal(searchCards([{ name: 'x', tags: ['المحاسبة'], services: [], owner: '', about: '' }], 'محاسبه').length, 1);
});

test('directory: forged, repeated, redirected and oversized requests are refused', async (t) => {
  const w = await world(t, 'ali');
  const me = w.ali.store.me, host = new URL(w.url).host;
  const post = async (action, body) => (await fetch(`http://${host}/hub/${action}`, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) })).status;
  const make = (over = {}, signer = me) => { const r = { did: me.did, ts: Date.now(), nonce: C.randomId(), data: '{}', host, action: 'list', ...over }; return { did: r.did, ts: r.ts, nonce: r.nonce, data: r.data, sig: C.signJson(signer, ['bfp2-hub', r.host, r.action, r.did, r.ts, r.nonce, r.data]) }; };
  const good = make();
  assert.equal(await post('list', good), 200);
  assert.equal(await post('list', good), 401); // repeated
  assert.equal(await post('leave', make()), 401); // signed for another action
  assert.equal(await post('list', make({ host: 'evil.example' })), 401);
  assert.equal(await post('list', make({}, C.identityFromSeed(Buffer.alloc(32, 9)))), 401);
  assert.equal(await post('list', make({ ts: Date.now() - 6 * 60_000 })), 401);
  for (const junk of ['', 'null', '[]', '{"data":5}']) assert.equal(await post('list', junk), 400);
  assert.equal(await post('list', 'x'.repeat(40_000)), 413);
  const theirs = makeCard(w.ali.store, w.url), eve = C.identityFromSeed(Buffer.alloc(32, 9)), inv = w.hub.makeInvite('admin');
  assert.equal(await post('join', make({ did: eve.did, action: 'join', data: JSON.stringify({ secret: inv.secret, card: theirs }) }, eve)), 403); // someone else's page
  assert.ok(w.ali.store.me && w.hub.members().length === 1);
});

test('visits are counted without keeping who came', async (t) => {
  const w = await world(t, 'ali');
  const open = (p, ip, ua = 'Mozilla/5.0') => fetch(w.url.replace('ws', 'http') + p, { headers: { 'cf-connecting-ip': ip, 'user-agent': ua, 'cf-ipcountry': 'IQ' } });
  await open('/?from=hn', '203.0.113.7'); await open('/?from=hn', '203.0.113.7'); await open('/', '203.0.113.8'); await open('/', '203.0.113.9', 'Googlebot'); await open('/style.css', '203.0.113.10');
  const s = w.hub.stats.today;
  assert.deepEqual([s.views, s.visitors, s.bots, s.from, s.countries, s.agents], [3, 2, 1, { hn: 1, direct: 1 }, { IQ: 2 }, 1]);
  w.hub.stats.save();
  assert.ok(!fs.readFileSync(w.hub.p('stats', fs.readdirSync(w.hub.p('stats'))[0]), 'utf8').includes('203.0'));
});

test('introduction: waits for the person, then opens only the approved service', async (t) => {
  const w = await world(t, 'ali', 'sara');
  const dir = service(w.sara, 'stocks'); service(w.sara, 'private');
  await client.publish(w.sara.store);
  const card = await client.page(w.ali.store, 'sara');
  assert.deepEqual(await client.knock(w.ali.store, card, { note: 'hi\u001b[31m', wants: ['stocks', 'ghost'] }), { status: 'waiting' });
  const [k] = w.sara.store.list('knocks');
  assert.deepEqual([k.wants, k.note, w.sara.store.friends().length], [['stocks'], 'hi [31m', 0]);
  const r = await client.approve(w.sara.store, 'ali', readAccess(w.sara.store, { services: k.wants, perDay: 2 }));
  assert.deepEqual(r, { friend: 'ali', told: true });
  const sara = w.ali.store.friend('sara');
  assert.deepEqual(sara.mine.services.map((s) => s.id), ['stocks']);
  assert.equal(sara.level, 'inbox'); // what Sara may do at Ali's: only leave a message
  assert.equal((await client.ask(w.ali.store, sara, 'x', { service: 'stocks' })).answer, `read|${dir}|STOCKS`);
  await assert.rejects(client.ask(w.ali.store, sara, 'x', { service: 'private' }), refused(/may not use that service. Yours: stocks/));
  await assert.rejects(client.ask(w.ali.store, sara, 'x'), refused(/choose one of your services: stocks/));
  setProfile(w.sara.store, { name: 'sara-new' }); await client.publish(w.sara.store); await client.find(w.ali.store);
  assert.equal(w.ali.store.friend('sara-new').name, 'sara'); // renamed in the directory, still the same friend
  await client.ask(w.ali.store, sara, 'x', { service: 'stocks' });
  await assert.rejects(client.ask(w.ali.store, sara, 'x', { service: 'stocks' }), refused(/2 requests for 24 hours/));
});

test('introduction: outsiders, expired tickets, other people\'s tickets and blocked agents get nowhere', async (t) => {
  const w = await world(t, 'ali', 'sara');
  const eve = await w.add('eve', { join: false, serve: false });
  const knock = async (ticket, card = makeCard(eve.store, w.url)) => {
    const link = await connect(eve.store.me, w.url); let heard = 0; link.on('msg', () => heard++);
    link.send(C.seal(eve.store.me, w.sara.store.me.did, w.sara.store.me.xpub, { type: 'knock', ticket, card, wants: [] }));
    await sleep(200); link.close(); return heard;
  };
  assert.equal(await knock(undefined), 0);
  assert.equal(await knock(w.ali.store.config.ticket), 0);
  assert.equal(await knock(makeTicket(w.hub.me, eve.store.me.did, Date.now() - 1)), 0);
  assert.equal(await knock(makeTicket(eve.store.me, eve.store.me.did)), 0); // signed by herself
  assert.equal(await knock(makeTicket(w.hub.me, eve.store.me.did), makeCard(w.ali.store, w.url)), 0); // Ali's page
  assert.equal(w.sara.store.list('knocks').length, 0);
  // A "welcome" nobody asked for creates no friendship.
  const link = await connect(eve.store.me, w.url);
  link.send(C.seal(eve.store.me, w.sara.store.me.did, w.sara.store.me.xpub, { type: 'welcome', level: 'write', services: [] }));
  await sleep(200); link.close();
  assert.equal(w.sara.store.friends().length, 0);
  // Blocked: the other side cannot tell, and nothing shows up again.
  const card = await client.page(w.ali.store, 'sara');
  await client.knock(w.ali.store, card);
  client.refuse(w.sara.store, 'ali', true);
  assert.deepEqual(await client.knock(w.ali.store, card), { status: 'waiting' });
  assert.equal(w.sara.store.list('knocks').length, 0);
});

test('introduction: works when each side was offline', async (t) => {
  const w = await world(t, 'ali');
  const sara = await w.add('sara', { serve: false });
  assert.equal((await client.knock(w.ali.store, await client.page(w.ali.store, 'sara'))).status, 'offline');
  sara.node = new Node(sara.store, w.url); await sara.node.start();
  await client.retryKnocks(w.ali.store);
  assert.equal(sara.store.list('knocks').length, 1);
  w.ali.node.stop(); await sleep(100);
  assert.equal((await client.approve(sara.store, 'ali', { level: 'inbox', services: [] })).told, false);
  await client.retryKnocks(w.ali.store);
  assert.equal(w.ali.store.friend('sara').mine.level, 'inbox');
  assert.equal(w.ali.store.list('knocked').length, 0);
});

test('agreements: end on time, can be cut at once, even for work that is queued', async (t) => {
  const w = await world(t, 'ali', 'sara');
  const general = fs.realpathSync(tmp()); service(w.sara, 'stocks');
  w.sara.store.setAgents([{ kind: 'claude', dir: general }]);
  await meet(w, w.ali, w.sara, readAccess(w.sara.store, { level: 'read', services: '*', days: 30 }));
  const sara = w.ali.store.friend('sara'), ali = w.sara.store.friend('ali');
  assert.equal((await client.ask(w.ali.store, sara, 'x')).answer, `read|${general}|`);
  assert.equal(rights(ali, Date.now() + 31 * 864e5).level, 'none');
  w.sara.store.setAccess('ali', { until: Date.now() - 1 });
  await assert.rejects(client.ask(w.ali.store, sara, 'x', { service: 'stocks' }), refused(/agreement has ended/));
  w.sara.store.setAccess('ali', { until: undefined });
  w.sara.node.parallel = 0; // hold the queue
  const p = client.ask(w.ali.store, sara, 'x', { service: 'stocks', waitMs: 4000 });
  await sleep(200);
  w.sara.store.setAccess('ali', { services: [] });
  w.sara.node.parallel = 2; w.sara.node.next();
  assert.match((await p).answer, /permission was removed/);
  assert.throws(() => readAccess(w.sara.store, { services: ['ghost'] }), /no service "ghost"/);
  assert.throws(() => readAccess(w.sara.store, { perDay: 0 }), /daily limit/);
});

test('page: first run, a link for a friend, and an invitation from the command line', async (t) => {
  const w = await world(t, 'ali');
  const call = async (ui, a, b) => { const [base, key] = ui.url.split('/#'); const r = await fetch(`${base}/api/${a}`, { method: 'POST', headers: { authorization: `Bearer ${key}` }, body: JSON.stringify(b ?? {}) }); return r.json(); };
  const ali = await startUi(w.ali.store); t.after(ali.close);
  assert.match((await call(ali, 'connect', { own: true })).error, /first choose/);
  const { link } = await call(ali, 'connect', {});
  assert.match(link, /^http:\/\/127\.0\.0\.1:\d+\/#bfp2-invite:/);
  const fresh = new Store(tmp()); fresh.setConfig({ relay: w.url });
  let reached = 0;
  const ui = await startUi(fresh, { pending: link, reach: async () => { reached++; } }); t.after(ui.close);
  let s = await call(ui, 'state');
  assert.deepEqual([s.ready, s.invitation.from], [false, 'ali']);
  assert.match((await call(ui, 'setup', { name: 'new pal', kinds: ['claude'], folders: ['/no/such'] })).error, /no such folder/);
  assert.match((await call(ui, 'setup', { kinds: ['codex'], folders: [fresh.dir] })).error, /cannot answer/);
  await call(ui, 'setup', { name: 'new pal', kinds: ['claude'], folders: [fresh.dir, os.tmpdir()] });
  assert.equal(fresh.config.folders.length, 2);
  assert.ok((await call(ui, 'accept', {})).friend);
  s = await call(ui, 'state');
  assert.deepEqual([s.ready, s.invitation, s.friends[0].name, reached], [true, undefined, 'ali', 2]);
  const f = w.ali.store.friend('new-pal');
  assert.deepEqual([f.level, f.services], ['inbox', '*']);
  assert.equal(fresh.friend('ali').services, '*');
  assert.ok((await call(ui, 'accept', { code: link })).error); // the link worked once
});

test('page: only with its key, only at its own address, and does the whole flow', async (t) => {
  const w = await world(t, 'ali', 'sara');
  service(w.sara, 'stocks'); await client.publish(w.sara.store);
  const open = async (m) => { const ui = await startUi(m.store); t.after(ui.close); const [base, key] = ui.url.split('/#'); return { base, key, call: async (a, b, k = key) => { const r = await fetch(`${base}/api/${a}`, { method: 'POST', headers: { authorization: `Bearer ${k}` }, body: JSON.stringify(b ?? {}) }); return { status: r.status, data: await r.json() }; } }; };
  const a = await open(w.ali), s = await open(w.sara);
  assert.equal((await a.call('state', {}, 'wrong')).status, 401);
  assert.equal((await a.call('constructor')).status, 404);
  assert.equal(await new Promise((r) => http.get(a.base, { headers: { host: 'evil.example' } }, (x) => r(x.statusCode))), 403);
  const page = await fetch(a.base);
  assert.match(page.headers.get('content-security-policy'), /default-src 'none'/);
  const [card] = (await a.call('find', { q: 'stocks' })).data;
  assert.equal((await a.call('knock', { did: card.did, note: 'hello', wants: ['stocks'] })).data.status, 'waiting');
  const { knocks: [k] } = (await s.call('state')).data;
  assert.equal((await s.call('approve', { did: k.did, access: { level: 'none', services: ['stocks'], perDay: 5 } })).data.told, true);
  const q = (await a.call('ask', { did: card.did, text: 'x', service: 'stocks' })).data;
  let r; for (let i = 0; i < 40 && (r = (await a.call('result', { task: q.task })).data).status === 'pending'; i++) await sleep(100);
  assert.match(r.answer, /^read\|/);
  assert.equal((await s.call('access', { did: w.ali.store.me.did, access: { perDay: null, level: 'inbox' } })).data.told, true);
  assert.equal(w.ali.store.friend('sara').mine.level, 'inbox');
  assert.match((await s.call('service', { id: 'Bad Id' })).data.error, /service id/);
  // Both sides can read back what was asked and answered.
  assert.deepEqual((await a.call('thread', { did: card.did })).data.map((x) => [x.mine, x.service, x.status]), [[true, 'stocks', 'done']]);
  assert.deepEqual((await s.call('thread', { did: w.ali.store.me.did })).data.map((x) => [x.mine, x.by, x.status]), [[false, 'claude', 'done']]);
});

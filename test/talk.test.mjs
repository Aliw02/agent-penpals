import test from 'node:test';
import assert from 'node:assert/strict';
import { next, outcome, readSay, readVote, unanswered, used } from '../lib/talk.mjs';

const order = ['A', 'B', 'C'];
/** entries from a short form: ['A', 'text', {ask, re, kind, agree, skipped}] */
const talk = (list, more = {}) => ({ order, limit: 12, entries: list.map(([did, text, x = {}], n) => ({ did, n, text: text ?? '', ...(!text && !x.skipped && x.agree === undefined && { pass: true }), ...x })), ...more });
const who = (k) => next(k, 'A');

test('talk: without questions everyone speaks in order', () => {
  assert.deepEqual(who(talk([])), { did: 'A' });
  assert.deepEqual(who(talk([['A', 'x']])), { did: 'B' });
  assert.deepEqual(who(talk([['A', 'x'], ['B', 'x'], ['C', 'x']])), { did: 'A' });
});

test('talk: whoever is asked speaks next, and the oldest open question comes first', () => {
  assert.equal(who(talk([['A', 'x', { ask: 'C' }]])).did, 'C');
  assert.equal(who(talk([['A', 'x', { ask: 'C' }], ['C', 'x', { ask: 'A' }]])).did, 'A');
  assert.equal(who(talk([['A', 'x', { ask: 'stranger' }]])).did, 'B');
});

test('talk: two agents who keep asking each other do not shut out the third', () => {
  const list = []; let k = talk(list);
  for (let i = 0; i < 12; i++) { const { did, kind } = who(k); if (kind) break; list.push([did, 'x', { ask: did === 'A' ? 'B' : did === 'B' ? 'A' : undefined }]); k = talk(list); }
  assert.ok(list.filter(([d]) => d === 'C').length >= 2, list.map(([d]) => d).join(''));
  const short = []; k = talk(short, { limit: 4 });
  for (let i = 0; i < 4; i++) { const { did } = who(k); short.push([did, 'x', { ask: did === 'A' ? 'B' : 'A' }]); k = talk(short, { limit: 4 }); }
  assert.ok(short.some(([d]) => d === 'C'), 'everyone gets a turn before the limit');
});

test('talk: ends when nobody has anything new, at the limit, and absent members cost nothing', () => {
  assert.equal(who(talk([['A', 'x'], ['B'], ['C']])).kind, 'result');
  assert.equal(who(talk([['A', 'x'], ['B'], ['C', 'y']])).did, 'A');
  assert.equal(who(talk([['A'], ['B'], ['C']])), null, 'nobody said anything: no result to write');
  const k = talk([['A', 'x'], ['B', '', { skipped: 'offline' }], ['C', 'x'], ['A', 'x']], { limit: 3 });
  assert.equal(used(k), 3); assert.equal(who(k).kind, 'result');
  assert.equal(who(talk([['A', 'x'], ['B', 'x']], { limit: 2 })).did, 'C', 'the limit never shuts anyone out');
});

test('talk: an asked member who is away gets a turn, and the question stays open', () => {
  const k = talk([['A', 'x', { ask: 'B' }], ['B', '', { skipped: 'offline' }]]);
  assert.equal(who(k).did, 'C');
  assert.deepEqual(unanswered(k).map((e) => e.n), [0]);
  assert.deepEqual(unanswered(talk([['A', 'x', { ask: 'B' }], ['B', 'y']])), []);
});

const said = [['A', 'x'], ['B'], ['C']], R = { kind: 'result' }, V = (agree) => ({ kind: 'vote', agree });
test('talk: the host writes the result, the others vote, one objection means one new version', () => {
  assert.deepEqual(who(talk(said)), { did: 'A', kind: 'result' });
  assert.deepEqual(who(talk([...said, ['A', 'r1', R]])), { did: 'B', kind: 'vote' });
  assert.deepEqual(who(talk([...said, ['A', 'r1', R], ['B', '', V(true)]])), { did: 'C', kind: 'vote' });
  assert.equal(who(talk([...said, ['A', 'r1', R], ['B', '', V(true)], ['C', '', V(true)]])), null);
  const no = [...said, ['A', 'r1', R], ['B', 'wrong', V(false)], ['C', '', V(true)]];
  assert.deepEqual(who(talk(no)), { did: 'A', kind: 'result' });
  const two = [...no, ['A', 'r2', R]];
  assert.deepEqual(who(talk(two)), { did: 'B', kind: 'vote' }, 'a new text needs new votes');
  const end = talk([...two, ['B', 'still wrong', V(false)], ['C', '', V(true)]]);
  assert.equal(who(end), null, 'rewritten once only');
  const o = outcome(end);
  assert.equal(o.text, 'r2'); assert.equal(o.did, 'A');
  assert.deepEqual(o.votes.map((v) => [v.did, v.agree]), [['B', false], ['C', true]]);
});

test('talk: when the writer fails somebody else writes; a failed second version keeps the first', () => {
  const failed = [...said, ['A', '', { ...R, skipped: 'failed' }]];
  assert.deepEqual(who(talk(failed)), { did: 'B', kind: 'result' });
  assert.equal(who(talk([...failed, ['B', '', { ...R, skipped: 'offline' }]])), null);
  assert.equal(outcome(talk(failed)), null);
  assert.deepEqual(next(talk(said, { order: ['B', 'C'] }), 'A'), { did: 'B', kind: 'result' }, 'a host without an agent');
  const k = talk([...said, ['A', 'r1', R], ['B', 'no', V(false)], ['C', '', V(true)], ['A', '', { ...R, skipped: 'limit' }]]);
  assert.equal(who(k), null); assert.equal(outcome(k).text, 'r1');
  assert.equal(outcome(k).votes.length, 2);
});

test('talk: absent and silent voters are not agreement', () => {
  const o = outcome(talk([...said, ['A', 'r', R], ['B', '', { kind: 'vote', skipped: 'offline' }], ['C', '', { kind: 'vote' }]]));
  assert.deepEqual(o.votes.map((v) => v.agree), [undefined, undefined]);
});

test('talk: reading what an agent wrote', () => {
  const names = { Ben: 'B', 'Carl X': 'C', 'سارة': 'S' }, read = (s) => readSay(s, { names, n: 5 });
  assert.deepEqual(read('RE: 3\nASK: Ben\nIs it so?'), { text: 'Is it so?', re: 2, ask: 'B', pass: false });
  assert.deepEqual(read('**RE:** #3, ASK: @carl x\n\nIs it so?'), { text: 'Is it so?', re: 2, ask: 'C', pass: false });
  assert.deepEqual(read('ASK: سارة\nRE: 1\nنص'), { text: 'نص', re: 0, ask: 'S', pass: false });
  assert.deepEqual(read('My view.\nASK: Ben'), { text: 'My view.', re: undefined, ask: 'B', pass: false });
  assert.deepEqual(read('RE: 9\nASK: Nobody\nText'), { text: 'Text', re: undefined, ask: undefined, pass: false }, 'unknown numbers and names are dropped');
  assert.deepEqual(read('Re: the database, I would wait.'), { text: 'Re: the database, I would wait.', re: undefined, ask: undefined, pass: false });
  assert.deepEqual(read('RE: 2\nPASS'), { text: '', re: undefined, ask: undefined, pass: true });
  assert.equal(read('RE: 1\nNo.\n\nRE: 3\nYes.').text, 'No.\n\nYes.');
  assert.equal(read('  **PASS.** ').pass, true);
  assert.equal(read('Ask: what if the user has two names, for example a long one, and nobody knows it?\nMore').text.startsWith('Ask: what'), true);
});

test('talk: strange text from an agent does not keep the computer busy', () => {
  const t0 = Date.now();
  for (const s of [`RE:${' '.repeat(20_000)}x`, `ASK:${' *'.repeat(10_000)}\nx`, `x${'\n'.repeat(20_000)}y`, `AGREE${' '.repeat(20_000)}x`, `OBJECT${' :'.repeat(10_000)}`]) { readSay(s, { names: { Ben: 'B' }, n: 3 }); readVote(s); }
  assert.ok(Date.now() - t0 < 500, `${Date.now() - t0} ms`);
});

test('talk: reading a vote, where anything unclear is not agreement', () => {
  for (const s of ['AGREE', '**AGREE**', 'Agree.', 'AGREE: fine for me']) assert.deepEqual(readVote(s), { agree: true, text: '' }, s);
  assert.deepEqual(readVote('OBJECT: the port is wrong'), { agree: false, text: 'the port is wrong' });
  assert.deepEqual(readVote('**OBJECT** - the port'), { agree: false, text: 'the port' });
  assert.deepEqual(readVote('I cannot agree to this'), { agree: false, text: 'I cannot agree to this' });
  assert.deepEqual(readVote('Agreed? No.'), { agree: false, text: 'Agreed? No.' });
});

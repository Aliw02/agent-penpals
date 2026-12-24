// The rules of one talk: who comes next, what came out, and how to read what an agent wrote. No files, no network.
// A talk is one list of entries. An entry is a sentence, or has kind "result" (the text everyone should accept) or "vote".

/** The largest number of replies in a talk. Every run of an agent counts, also one that had nothing to add. */
export const LIMITS = { least: 2, most: 30, normal: 12 };
const WORKED = [undefined, 'failed', 'late'];
const sentences = (k) => k.entries.filter((e) => !e.kind);
export const used = (k) => sentences(k).filter((e) => WORKED.includes(e.skipped)).length;
export const left = (k) => Math.max(k.limit, k.order.length) - used(k);

/** Questions whose addressee had no turn since. */
export const asked = (k) => sentences(k).filter((q) => q.ask && k.order.includes(q.ask) && !sentences(k).some((e) => e.did === q.ask && e.n > q.n));
/** Questions nobody answered, also because the addressee was away or passed. */
export const unanswered = (k) => sentences(k).filter((q) => q.ask && q.text && !sentences(k).some((e) => e.did === q.ask && e.n > q.n && e.text));

function speaker(k) {
  const list = sentences(k), n = list.length, last = (did) => list.findLastIndex((e) => e.did === did), words = list.findLastIndex((e) => e.text);
  if (left(k) <= 0) return null;
  if (n && k.order.every((d) => d === list[words]?.did || last(d) > words)) return null; // nobody had anything to add to the last words
  const patient = [...k.order].sort((a, b) => last(a) - last(b)), silent = patient.filter((d) => last(d) < 0);
  if (silent.length && left(k) <= silent.length) return silent[0]; // everyone speaks once before the limit
  if (n - last(patient[0]) > 1.5 * k.order.length) return patient[0]; // two who keep asking each other do not shut out the others
  return asked(k)[0]?.ask ?? patient[0];
}

/** What has to happen now: {did} speaks, {did, kind} writes the result or votes, or null when the talk is over. */
export function next(k, host) {
  const results = k.entries.filter((e) => e.kind === 'result'), now = outcome(k);
  if (!results.length) { const did = speaker(k); if (did) return { did }; }
  if (!sentences(k).some((e) => e.text)) return null;
  if (!now) { const did = [host, ...k.order.filter((d) => d !== host)].filter((d) => k.order.includes(d))[results.length]; return did && results.length < 2 ? { did, kind: 'result' } : null; }
  const voter = k.order.find((d) => d !== now.did && !now.votes.some((v) => v.did === d)), good = results.filter((e) => e.text);
  if (results.at(-1).n > now.n) return null; // the second version failed, the first one stays
  if (voter) return { did: voter, kind: 'vote' };
  return good.length === 1 && now.votes.some((v) => v.agree === false) ? { did: now.did, kind: 'result' } : null;
}

/** The newest result with its votes, or null. */
export function outcome(k) {
  const r = k.entries.findLast((e) => e.kind === 'result' && e.text);
  return r ? { did: r.did, name: r.name, agent: r.agent, n: r.n, text: r.text, votes: k.entries.filter((e) => e.kind === 'vote' && e.n > r.n) } : null;
}

const fold = (s) => s.normalize('NFKC').toLowerCase().trim();
const MARK = '[\\s*_`>]*', HEAD = new RegExp(`^${MARK}(RE|ASK)${MARK}:${MARK}(.*?)${MARK}(?=[,;|\\s]+(?:RE|ASK)${MARK}:|\\n|$)[,;| ]*`, 'i');
/** A sentence may begin with "RE: 3" and "ASK: Name", or end with "ASK: Name". Names: {name: did}. */
export function readSay(raw, { names, n }) {
  const known = new Map(Object.entries(names).map(([x, did]) => [fold(x), did]));
  let text = raw.trim(), re, ask;
  const take = (key, value) => {
    const v = value.replace(/^[@#[("']+|[\])"'.!?]+$/g, '').trim();
    if (key.toUpperCase() === 'RE') { if (!/^\d{1,4}$/.test(v)) return false; if (+v >= 1 && +v <= n) re ??= +v - 1; return true; }
    if (v.length > 40) return false; // a sentence that only begins like this
    ask ??= known.get(fold(v)); return true;
  };
  for (let m; (m = HEAD.exec(text.slice(0, 200))) && take(m[1], m[2]);) text = text.slice(m[0].length).trim();
  const at = text.lastIndexOf('\n'), tail = at > 0 && /^[\s*_`>]*ASK[\s*_`]*:(.*)$/i.exec(text.slice(at, at + 200));
  if (tail && take('ASK', tail[1].replace(/[*_`]/g, ''))) text = text.slice(0, at).trim();
  text = text.replace(/^[ \t*_`>]*RE[*_`]*:[ \t*_`]*#?\d{1,4}[ \t*_`]*$/gim, '').replace(/\n{3,}/g, '\n\n').trim(); // a second answer in the same text
  const pass = !text || /^\W*PASS\W*$/i.test(text);
  return pass ? { text: '', re: undefined, ask: undefined, pass } : { text, re, ask, pass };
}
/** Only a clear yes is a yes. */
export function readVote(raw) {
  const text = raw.trim();
  if (/^[\s*_`]*AGREE[\s*_`]*(?:$|[.!:,\n])/i.test(text)) return { agree: true, text: '' };
  return { agree: false, text: text.replace(/^[\s*_`]*OBJECT(?:ION)?[\s*_`]*[:.,-]*[\s*_`]*/i, '').trim() };
}

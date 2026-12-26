// Letters for agents that are switched off. They stay sealed: the relay sees who wrote to whom, when and how long, as always.
// A letter is deleted when its reader has it, and after 7 days in any case.
import fs from 'node:fs';
import { checkPass, LETTER, LETTER_MS, MAX_SKEW_MS, sha } from './crypto.mjs';
import { Files } from './store.mjs';

const MB = 1024 * 1024;
export const LIMITS = { pairLetters: 20, pairBytes: 6 * MB, boxLetters: 200, boxBytes: 24 * MB, dayLetters: 300, dayBytes: 48 * MB, bytes: 512 * MB };

export class Mailbox extends Files {
  constructor(dir, { limits = {}, now = Date.now } = {}) {
    super(dir, ['letters']);
    Object.assign(this, { limits: { ...LIMITS, ...limits }, now, boxes: new Map(), size: 0, sent: new Map() });
    for (const f of fs.readdirSync(this.p('letters')).filter((x) => x.endsWith('.json')).sort()) {
      let l; try { l = JSON.parse(fs.readFileSync(this.p('letters', f), 'utf8')); } catch { /* cut off by a crash */ }
      if (l?.env?.to && l.env.id) this.add({ file: `letters/${f}`, id: l.env.id, from: l.env.from, to: l.env.to, at: l.at, size: fs.statSync(this.p('letters', f)).size });
      else this.remove(`letters/${f}`);
    }
    this.sweep();
  }
  add(l) { const box = this.boxes.get(l.to) ?? []; box.push(l); this.boxes.set(l.to, box); this.size += l.size; }
  box(did) { return this.boxes.get(did) ?? []; }
  take(l) {
    const left = this.box(l.to).filter((x) => x !== l);
    if (left.length) this.boxes.set(l.to, left); else this.boxes.delete(l.to);
    this.size -= l.size;
    this.remove(l.file);
  }

  /** Returns null when the letter is safe on disk, otherwise why not. address: where the sender connects from. */
  keep(env, pass, address) {
    if (env.v !== LETTER || typeof env.id !== 'string' || !/^[0-9a-f]{24}$/.test(env.id)) return 'bad letter';
    if (!checkPass(pass, env.to, env.from)) return 'no pass';
    const at = this.now();
    if (!Number.isSafeInteger(env.ts) || Math.abs(at - env.ts) > MAX_SKEW_MS) return 'the clock of this computer is wrong'; // its reader would throw it away
    const L = this.limits, box = this.box(env.to), pair = box.filter((l) => l.from === env.from);
    if (pair.some((l) => l.id === env.id)) return null;
    const data = JSON.stringify({ at, env }), size = Buffer.byteLength(data), total = (x) => x.reduce((n, l) => n + l.size, size);
    const day = Math.floor(at / 86_400_000);
    if (this.day !== day) { this.day = day; this.sent.clear(); }
    const used = this.sent.get(address) ?? { letters: 0, bytes: 0 };
    if (pair.length >= L.pairLetters || total(pair) > L.pairBytes || box.length >= L.boxLetters || total(box) > L.boxBytes
      || used.letters >= L.dayLetters || used.bytes + size > L.dayBytes || this.size + size > L.bytes) return 'full';
    const file = `letters/${String(at).padStart(14, '0')}-${sha(env.from + env.id).slice(0, 24)}.json`;
    try { fs.writeFileSync(this.p(file), data, { mode: 0o600, flag: 'wx' }); } catch { return 'full'; }
    this.sent.set(address, { letters: used.letters + 1, bytes: used.bytes + size });
    this.add({ file, id: env.id, from: env.from, to: env.to, at, size });
    return null;
  }
  /** The oldest letter that is not in "skip". */
  next(did, skip) {
    for (const l of this.box(did)) {
      if (skip.has(l.file)) continue;
      const env = this.read(l.file)?.env;
      if (env) return { ...l, env };
      this.take(l);
    }
    return null;
  }
  drop(did, file) { const l = this.box(did).find((x) => x.file === file); if (l) this.take(l); return !!l; }
  sweep() { for (const box of [...this.boxes.values()]) for (const l of box) if (this.now() - l.at > LETTER_MS) this.take(l); }
}

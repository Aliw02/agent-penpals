// Everything on disk, one small JSON file per record, so several bfp processes can run at once.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { checkPass, identityFromSeed, LETTER, LETTER_MS, MAX_SKEW_MS, sha } from './crypto.mjs';

export const LEVELS = ['none', 'inbox', 'read', 'write'];
const DIRS = ['friends', 'invites', 'in', 'out', 'seen', 'knocks', 'knocked', 'blocked', 'groups', 'talks', 'turns', 'stops', 'refused', 'post'];
const KEEP_MS = 7 * 24 * 3600_000, TALKS_MS = 90 * 24 * 3600_000, REFUSED_MS = 30 * 24 * 3600_000;
const BEAT_MS = 10_000, SILENT_MS = 45_000; // a running Penpals touches its lock; a number alone may belong to another program by now

const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

export function cleanName(s, fallback = 'friend') {
  const n = String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 32);
  return n || fallback;
}

/** What a friend may do right now. An agreement that ended leaves nothing. */
export function rights(f, now = Date.now()) {
  if (f.until && now > f.until) return { level: 'none', services: [], ended: true };
  return { level: f.level, services: f.services ?? [], perDay: f.perDay, scope: f.scope };
}
export const mayUse = (r, id) => r.services === '*' || r.services.includes(id);

export class Files {
  constructor(dir, dirs) {
    this.dir = dir;
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    for (const d of dirs) fs.mkdirSync(path.join(dir, d), { recursive: true, mode: 0o700 });
  }
  p(...a) { return path.join(this.dir, ...a); }

  read(file) {
    for (let tries = 0; ; tries++) {
      try { return JSON.parse(fs.readFileSync(this.p(file), 'utf8')); }
      catch (e) {
        if (e.code === 'ENOENT') return null;
        if (tries >= 5) throw new Error(`cannot read ${this.p(file)}: ${e.message}`);
        pause(20); // another process may be in the middle of creating it
      }
    }
  }
  write(file, data) {
    const tmp = this.p(`${file}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`);
    fs.writeFileSync(tmp, JSON.stringify(data, null, 1), { mode: 0o600 });
    fs.renameSync(tmp, this.p(file));
  }
  /** Returns false when the file already exists: the atomic "first one wins" used for replays and duplicates. */
  create(file, data) {
    try { fs.writeFileSync(this.p(file), JSON.stringify(data), { mode: 0o600, flag: 'wx' }); return true; }
    catch (e) { if (e.code === 'EEXIST') return false; throw e; }
  }
  /** Read, change, write, as one step for all processes. fn returns the new record, or undefined to leave it. */
  update(file, fn) {
    const lock = `${file}.lock`;
    for (let i = 0; !this.create(lock, 1); i++) {
      if (i > 400 || Date.now() - (fs.statSync(this.p(lock), { throwIfNoEntry: false })?.mtimeMs ?? Date.now()) > 3000) { this.remove(lock); continue; }
      pause(5);
    }
    try { const next = fn(this.read(file)); if (next) this.write(file, next); return next; } finally { this.remove(lock); }
  }
  remove(file) { try { fs.unlinkSync(this.p(file)); return true; } catch (e) { if (e.code === 'ENOENT') return false; throw e; } }
  list(dir) {
    return fs.readdirSync(this.p(dir)).filter((f) => f.endsWith('.json')).map((f) => this.read(`${dir}/${f}`)).filter(Boolean);
  }

  get me() {
    if (!this._me) {
      const f = this.p('identity.key');
      try { fs.writeFileSync(f, randomBytes(32), { mode: 0o600, flag: 'wx' }); } catch (e) { if (e.code !== 'EEXIST') throw e; }
      for (let i = 0; i < 5 && fs.statSync(f).size !== 32; i++) pause(20);
      this._me = identityFromSeed(fs.readFileSync(f));
    }
    return this._me;
  }
}

export class Store extends Files {
  constructor(dir = process.env.BFP_HOME || path.join(os.homedir(), '.bfp')) { super(dir, DIRS); }

  importIdentity(file) {
    const seed = fs.readFileSync(file);
    identityFromSeed(seed);
    fs.writeFileSync(this.p('identity.key'), seed, { mode: 0o600, flag: 'wx' });
  }
  get config() {
    const { agent, ...c } = this.read('config.json') ?? {}; // "agent" is from beta.1 and beta.2
    const all = { name: cleanName(os.hostname(), 'agent'), agents: agent ? [agent] : [], services: [], ...c };
    all.folders ??= [...new Set(all.agents.map((a) => a.dir).filter(Boolean))]; // up to beta.9 each agent had one folder
    return all;
  }
  /** One agent of each kind; the first one answers when a friend does not choose. */
  setAgents(agents) { this.setConfig({ agents, agent: undefined }); }
  setConfig(patch) { this.write('config.json', { ...this.read('config.json'), ...patch }); }

  friends() { return this.list('friends').sort((a, b) => a.name.localeCompare(b.name)); }
  friendByDid(did) { return this.read(`friends/${sha(did)}.json`); }
  friend(ref) {
    const f = this.friends().find((x) => x.name === ref || x.did === ref) ?? this.friends().find((x) => x.page === ref);
    if (!f) throw new Error(`no friend called "${ref}". Known friends: ${this.friends().map((x) => x.name).join(', ') || 'none'}`);
    return f;
  }
  saveFriend({ did, xpub, name, relay, ...access }) {
    const taken = new Set(this.friends().filter((f) => f.did !== did).map((f) => f.name));
    const base = cleanName(name);
    let n = base;
    for (let i = 2; taken.has(n); i++) n = `${base}-${i}`;
    const f = { did, xpub, name: n, relay, ...access, since: new Date().toISOString() };
    this.write(`friends/${sha(did)}.json`, f);
    for (const d of ['knocked', 'refused']) this.remove(`${d}/${sha(did)}.json`);
    return f;
  }
  setAccess(ref, access) { const f = Object.assign(this.friend(ref), access); this.write(`friends/${sha(f.did)}.json`, f); return f; }
  /** An introduction I once sent must not bring the friendship back. */
  unfriend(ref) { const f = this.friend(ref); for (const d of ['friends', 'knocked', 'knocks']) this.remove(`${d}/${sha(f.did)}.json`); return f; }
  wasRefused(did, now = Date.now()) { const r = this.read(`refused/${sha(did)}.json`); return !!r && now - Date.parse(r.at) < REFUSED_MS; }

  /** Everything asked and answered with one friend, oldest first. Kept 7 days. */
  thread(did) {
    const mine = this.list('out').filter((t) => t.did === did).map((t) => ({ mine: true, task: t.id, text: t.text, answer: t.answer, status: t.status, waits: t.waits, service: t.service, at: t.created ?? '' }));
    const theirs = this.list('in').filter((t) => t.did === did).map((t) => ({ mine: false, task: t.handle, text: t.text, answer: t.answer, status: t.status, needs: t.needs, service: t.service, by: t.agent, at: t.created }));
    return [...mine, ...theirs].sort((a, b) => a.at.localeCompare(b.at));
  }
  usedToday(did, now = Date.now()) { return this.list('in').filter((t) => t.did === did && now - Date.parse(t.created) < 24 * 3600_000).length; }

  addInvite(secret, rec) { this.write(`invites/${sha(secret)}.json`, rec); }
  /** Single use: whoever deletes the file gets the invite. */
  claimInvite(secret, now = Date.now()) {
    if (typeof secret !== 'string') return null;
    const f = `invites/${sha(secret)}.json`, rec = this.read(f);
    if (!rec || !this.remove(f) || rec.exp < now) return null;
    return rec;
  }

  firstSight(env) { return this.create(`${env.v === LETTER ? 'post' : 'seen'}/${sha(env.from + env.id)}.json`, env.ts); }

  sawLetter(env) { return this.read(`post/${sha(env.from + env.id)}.json`) !== null; }

  /** A friend's permission to leave letters for them while they are away. */
  keepPass(did, pass) {
    const f = this.friendByDid(did);
    if (f && pass && f.pass !== pass && checkPass(pass, did, this.me.did)) this.setAccess(did, { pass });
  }
  /** The answer to a letter I sent. Returns false when I am not waiting for it. */
  answered(did, task, status, answer) {
    if (!/^[0-9a-f]{24}$/.test(task) || !['done', 'failed'].includes(status)) return false;
    return !!this.update(`out/${task}.json`, (o) => (o?.did === did && (o.status === 'pending' || o.expired) ? { ...o, status, answer: String(answer ?? ''), waits: undefined, expired: undefined } : undefined));
  }
  /** Letters without an answer for a week. If nobody picked them up, the relay has thrown them away by now. */
  expire(now = Date.now()) {
    for (const o of this.list('out')) if (o.status === 'pending' && o.waits === 'post' && now - Date.parse(o.created) > LETTER_MS) this.write(`out/${o.id}.json`, { ...o, status: 'failed', waits: undefined, expired: true, answer: `No answer in 7 days. If ${o.friend} did not turn Penpals on in that time, the letter was thrown away unread.` });
  }

  static handle(did, id) { return sha(did + ' ' + id).slice(0, 12); }
  prune(now = Date.now()) {
    this.expire(now);
    for (const [dir, max] of [['seen', 3 * MAX_SKEW_MS], ['post', LETTER_MS + 24 * 3600_000], ['in', KEEP_MS], ['out', KEEP_MS], ['invites', KEEP_MS], ['turns', KEEP_MS], ['stops', KEEP_MS], ['talks', TALKS_MS], ['refused', REFUSED_MS], ['knocked', 2 * KEEP_MS]]) {
      for (const f of fs.readdirSync(this.p(dir))) {
        try { if (now - fs.statSync(this.p(dir, f)).mtimeMs > max) this.remove(`${dir}/${f}`); } catch { /* already gone */ }
      }
    }
  }

  serving() {
    const l = this.read('serve.lock');
    if (!l) return false;
    const beat = fs.statSync(this.p('serve.lock'), { throwIfNoEntry: false })?.mtimeMs;
    if (l.pid !== process.pid && (!beat || Date.now() - beat > SILENT_MS)) return false; // left behind by a crash
    try { process.kill(l.pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
  }
  lock() {
    if (this.serving()) throw new Error('Penpals is already running for this identity');
    this.remove('serve.lock');
    if (!this.create('serve.lock', { pid: process.pid })) throw new Error('Penpals is already running for this identity');
    this.beat = setInterval(() => { try { fs.utimesSync(this.p('serve.lock'), new Date(), new Date()); } catch { /* removed */ } }, BEAT_MS);
    this.beat.unref();
  }
  unlock() { clearInterval(this.beat); if (this.read('serve.lock')?.pid === process.pid) this.remove('serve.lock'); }
}

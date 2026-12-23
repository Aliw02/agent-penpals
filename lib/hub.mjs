// The directory: members by invitation, one signed page each. It never sees messages, folders or friendships.
import { randomBytes } from 'node:crypto';
import { checkJson, sha, MAX_SKEW_MS } from './crypto.mjs';
import { Files } from './store.mjs';
import { checkCard, makeTicket } from './card.mjs';
import { Stats } from './stats.mjs';

const MAX_BODY = 32 * 1024, INVITE_MS = 7 * 24 * 3600_000, OPEN_INVITES = 10, PER_MINUTE = 60;
class Refuse extends Error { constructor(status, m) { super(m); this.status = status; } }

export class Hub extends Files {
  constructor(dir, { log = () => {}, title = 'BFP' } = {}) {
    super(dir, ['members', 'invites', 'packages', 'stats']);
    this.stats = new Stats(this);
    Object.assign(this, { log, title, isOnline: () => false, nonces: new Map(), calls: new Map() });
  }
  member(did) { return this.read(`members/${sha(did)}.json`); }
  members() { return this.list('members'); }

  makeInvite(by, now = Date.now()) {
    const open = this.list('invites');
    for (const i of open) if (i.exp < now) this.remove(`invites/${i.id}.json`);
    if (by !== 'admin' && open.filter((i) => i.by === by && i.exp >= now).length >= OPEN_INVITES) throw new Refuse(429, `you already have ${OPEN_INVITES} unused invitations`);
    const secret = randomBytes(24).toString('base64url'), id = sha(secret);
    this.write(`invites/${id}.json`, { id, by, exp: now + INVITE_MS });
    return { secret, hub: this.me.did, title: this.title, expires: now + INVITE_MS };
  }
  removeMember(did) { return this.remove(`members/${sha(did)}.json`); }

  savePage(did, data, old) {
    const card = checkCard(data.card);
    if (card.did !== did) throw new Refuse(403, 'not your page');
    if (old && card.ts < old.card.ts) throw new Refuse(409, 'a newer page is already published');
    const same = (a, b) => a.normalize('NFKC').toLowerCase() === b.normalize('NFKC').toLowerCase();
    if (this.members().some((m) => m.did !== did && same(m.card.name, card.name))) throw new Refuse(409, `the name "${card.name}" is taken, choose another`);
    return card;
  }

  act(action, did, data) {
    let m = this.member(did);
    if (action === 'join') {
      if (!m) {
        const f = `invites/${sha(String(data.secret))}.json`, inv = this.read(f);
        if (!inv || inv.exp < Date.now()) throw new Refuse(403, 'this invitation is wrong, used or expired');
        const card = this.savePage(did, data);
        if (!this.remove(f)) throw new Refuse(403, 'this invitation is wrong, used or expired'); // single use
        m = { did, card, by: inv.by, since: new Date().toISOString() };
        this.write(`members/${sha(did)}.json`, m);
        this.stats.joined();
        this.log(`new member ${card.name} ${did}`);
      }
      return { title: this.title, ticket: makeTicket(this.me, did) };
    }
    if (!m) throw new Refuse(403, 'members only: you need an invitation');
    switch (action) {
      case 'publish': this.write(`members/${sha(did)}.json`, { ...m, card: this.savePage(did, data, m) }); return { ticket: makeTicket(this.me, did) };
      case 'list': return { title: this.title, pages: this.members().map((x) => ({ ...x.card, online: this.isOnline(x.did), since: x.since })) };
      case 'invite': return this.makeInvite(did);
      case 'leave': this.removeMember(did); return { ok: true };
      default: throw new Refuse(404, 'unknown action');
    }
  }

  /** A request is {did, ts, nonce, data, sig}; sig covers the host, the action and the exact data text. */
  authenticate(action, host, r, now = Date.now()) {
    if (!r || typeof r !== 'object' || typeof r.data !== 'string' || !/^[0-9a-f]{24}$/.test(r.nonce) || !Number.isSafeInteger(r.ts)) throw new Refuse(400, 'bad request');
    if (Math.abs(now - r.ts) > MAX_SKEW_MS) throw new Refuse(401, 'the clock of your machine is wrong');
    if (!checkJson(r.did, r.sig, ['bfp2-hub', host, action, r.did, r.ts, r.nonce, r.data])) throw new Refuse(401, 'bad signature');
    for (const [k, t] of this.nonces) { if (now - t > 2 * MAX_SKEW_MS) this.nonces.delete(k); else break; }
    if (this.nonces.has(r.nonce)) throw new Refuse(401, 'repeated request');
    this.nonces.set(r.nonce, now);
    const minute = Math.floor(now / 60_000);
    if (this.minute !== minute) { this.minute = minute; this.calls.clear(); }
    const n = (this.calls.get(r.did) ?? 0) + 1;
    this.calls.set(r.did, n);
    if (n > PER_MINUTE) throw new Refuse(429, 'too many requests, wait a minute');
    return JSON.parse(r.data) ?? {};
  }

  async handle(req, res) {
    let status = 200, out;
    try {
      if (req.method !== 'POST') throw new Refuse(405, 'use POST');
      let body = '';
      for await (const c of req.setEncoding('utf8')) { body += c; if (body.length > MAX_BODY) throw new Refuse(413, 'too long'); }
      let r;
      try { r = JSON.parse(body); } catch { throw new Refuse(400, 'bad request'); }
      const action = req.url.slice('/hub/'.length);
      out = this.act(action, r?.did, this.authenticate(action, req.headers.host, r));
    } catch (e) {
      status = e.status ?? 400;
      out = { error: e.message };
      if (!e.status) this.log(`hub: ${e.message}`);
    }
    res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', ...(status === 413 && { connection: 'close' }) });
    res.end(JSON.stringify(out));
  }
}

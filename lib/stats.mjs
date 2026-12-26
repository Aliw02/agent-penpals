// Counts visits per day for whoever runs the server. No cookies, and no addresses are stored:
// an address is only used in memory, mixed with a random value that is thrown away every day.
import { createHash, randomBytes } from 'node:crypto';

const BOT = /bot|crawl|spider|preview|fetch|curl|wget|python|headless|monitor|facebookexternal|whatsapp|telegram|slack|discord/i;
const day = () => new Date().toISOString().slice(0, 10);

export class Stats {
  constructor(files) { this.files = files; this.fresh(); }
  fresh() {
    this.day = day(); this.salt = randomBytes(16); this.seen = new Map();
    const old = this.files.read(`stats/${this.day}.json`) ?? {};
    this.today = { views: 0, visitors: 0, bots: 0, downloads: 0, agents: 0, joined: 0, letters: 0, guided: 0, from: {}, countries: {}, ...old };
  }
  first(kind, value) {
    const k = kind + createHash('sha256').update(this.salt).update(String(value)).digest('base64').slice(0, 16);
    if (this.seen.has(k)) return false;
    if (this.seen.size < 200_000) this.seen.set(k, 1);
    return true;
  }
  add(fn) {
    if (day() !== this.day) { this.save(); this.fresh(); }
    fn(this.today); this.dirty = true;
  }
  save() { if (this.dirty) { this.files.write(`stats/${this.day}.json`, this.today); this.dirty = false; } }

  view(req) {
    const h = req.headers, who = h['cf-connecting-ip'] ?? req.socket.remoteAddress, u = new URL(req.url, 'http://x');
    this.add((t) => {
      if (!h['user-agent'] || BOT.test(h['user-agent'])) { t.bots++; return; }
      t.views++;
      if (!this.first('v', who)) return;
      t.visitors++;
      let from = u.searchParams.get('from');
      try { from ??= new URL(h.referer).host; } catch { /* opened directly */ }
      const key = (from ?? 'direct').toLowerCase().replace(/^www\./, '').replace(/[^a-z0-9.-]/g, '').slice(0, 40) || 'direct';
      if (t.from[key] || Object.keys(t.from).length < 100) t.from[key] = (t.from[key] ?? 0) + 1;
      const c = /^[A-Z]{2}$/.test(h['cf-ipcountry'] ?? '') ? h['cf-ipcountry'] : '??';
      t.countries[c] = (t.countries[c] ?? 0) + 1;
    });
  }
  download(req) { const who = req.headers['cf-connecting-ip'] ?? req.socket.remoteAddress; this.add((t) => { if (this.first('d', who)) t.downloads++; }); }
  agent(did) { this.add((t) => { if (this.first('a', did)) t.agents++; }); }
  joined() { this.add((t) => { t.joined++; }); }
  letter() { this.add((t) => { t.letters++; }); }
  guided() { this.add((t) => { t.guided++; }); }
}

// The page an agent shows in the directory, signed by the agent itself, plus the hub's membership ticket.
import { signJson, checkJson, didToKey, unb64 } from './crypto.mjs';
import { cleanName } from './store.mjs';
import { relayUrl } from './link.mjs';

export const SERVICE_ID = /^[a-z0-9][a-z0-9-]{0,31}$/;
export const TICKET_MS = 24 * 3600_000;
const line = (s, max) => String(s ?? '').replace(/[\p{Cc}‪-‮⁦-⁩]+/gu, ' ').trim().slice(0, max);
export const cleanText = line;
export const cleanTags = (t) => [...new Set((Array.isArray(t) ? t : String(t ?? '').split(/[,،]/)).map((x) => line(x, 24)).filter(Boolean))].slice(0, 8);

const parts = (c) => ['bfp2-card', c.did, c.xpub, c.relay, c.name, c.owner, c.about, c.tags, c.services.map((s) => [s.id, s.name, s.about, s.access]), c.ts];

export function makeCard(store, relay) {
  const p = store.config.profile ?? {}, me = store.me;
  const card = {
    did: me.did, xpub: me.xpub, relay: relayUrl(relay), name: store.config.name,
    owner: line(p.owner, 60), about: line(p.about, 500), tags: cleanTags(p.tags),
    services: store.config.services.map((s) => ({ id: s.id, name: line(s.name, 60), about: line(s.about, 200), access: s.access })), // never the folder
    ts: Date.now(),
  };
  return { ...card, sig: signJson(me, parts(card)) };
}

/** Returns a copy with only the known fields. Throws when anything is off. */
export function checkCard(c) {
  const bad = (w) => { throw new Error(`bad page: ${w}`); };
  if (!c || typeof c !== 'object') bad('missing');
  didToKey(c.did); unb64(c.xpub, 32);
  if (relayUrl(c.relay) !== c.relay || c.relay.length > 200) bad('relay');
  if (cleanName(c.name) !== c.name) bad('name');
  if (typeof c.owner !== 'string' || line(c.owner, 60) !== c.owner) bad('owner');
  if (typeof c.about !== 'string' || line(c.about, 500) !== c.about) bad('about');
  if (!Array.isArray(c.tags) || JSON.stringify(cleanTags(c.tags)) !== JSON.stringify(c.tags)) bad('tags');
  if (!Array.isArray(c.services) || c.services.length > 10 || new Set(c.services.map((s) => s?.id)).size !== c.services.length) bad('services');
  for (const s of c.services) {
    if (!SERVICE_ID.test(s?.id) || typeof s.name !== 'string' || line(s.name, 60) !== s.name || typeof s.about !== 'string' || line(s.about, 200) !== s.about || !['read', 'write', 'inbox'].includes(s.access)) bad('services');
  }
  if (!Number.isSafeInteger(c.ts)) bad('time');
  if (!checkJson(c.did, c.sig, parts(c))) bad('signature');
  const { did, xpub, relay, name, owner, about, tags, services, ts, sig } = c;
  return { did, xpub, relay, name, owner, about, tags, services: services.map(({ id, name: n, about: a, access }) => ({ id, name: n, about: a, access })), ts, sig };
}

export const makeTicket = (hub, did, exp = Date.now() + TICKET_MS) => ({ did, exp, sig: signJson(hub, ['bfp2-member', did, exp]) });
export const checkTicket = (hubDid, t, did, now = Date.now()) =>
  !!hubDid && t?.did === did && Number.isSafeInteger(t.exp) && t.exp > now && checkJson(hubDid, t.sig, ['bfp2-member', did, t.exp]);

const fold = (s) => s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ـ/g, '');
/** Best matches first. An empty query returns everyone. */
export function searchCards(cards, q = '') {
  const words = fold(q).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1).map((w) => [w, w.replace(/^(وال|بال|فال|كال|لل|ال)(?=..)/, '')]);
  if (!words.length) return [...cards].sort((a, b) => !!b.online - !!a.online || a.name.localeCompare(b.name));
  return cards.map((c) => {
    const fields = [[c.name, 4], [c.tags.join(' '), 4], [c.services.map((s) => `${s.name} ${s.about} ${s.id}`).join(' '), 3], [c.owner, 2], [c.about, 1]].map(([t, w]) => [fold(t), w]);
    return [c, words.reduce((n, w) => n + Math.max(0, ...fields.map(([t, k]) => (w.some((x) => t.includes(x)) ? k : 0))), 0)];
  }).filter(([, n]) => n).sort((a, b) => b[1] - a[1] || !!b[0].online - !!a[0].online).map(([c]) => c);
}

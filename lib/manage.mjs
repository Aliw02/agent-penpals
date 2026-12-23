// Local decisions, shared by the command line and the page: profile, services and what a friend may do.
import fs from 'node:fs';
import path from 'node:path';
import { LEVELS, cleanName } from './store.mjs';
import { SERVICE_ID, cleanTags, cleanText } from './card.mjs';
import { BfpError } from './client.mjs';

const usage = (m) => { throw new BfpError('usage', m); };
export const AUTO = ['claude', 'opencode'];

export function realFolder(dir) {
  const d = String(dir ?? '').trim().replace(/^(["'])(.*)\1$/, '$2');
  if (!d) usage('choose a folder');
  if (!fs.statSync(d, { throwIfNoEntry: false })?.isDirectory()) usage(`no such folder: ${d}`);
  return fs.realpathSync(d);
}

export function setProfile(store, p) {
  const now = store.config.profile ?? {};
  if (p.name !== undefined) store.setConfig({ name: cleanName(p.name) });
  store.setConfig({ profile: { owner: cleanText(p.owner ?? now.owner, 60), about: cleanText(p.about ?? now.about, 500), tags: cleanTags(p.tags ?? now.tags) } });
}

export function saveService(store, s) {
  const id = String(s.id ?? '').trim().toLowerCase();
  if (!SERVICE_ID.test(id)) usage('the service id may use a-z, 0-9 and "-" only, for example: code-review');
  const access = s.access ?? 'read', name = cleanText(s.name, 60) || id;
  if (!['inbox', 'read', 'write'].includes(access)) usage('access must be inbox, read or write');
  const all = store.config.services, i = all.findIndex((x) => x.id === id);
  if (i < 0 && all.length >= 10) usage('10 services at most');
  const rec = { id, name, about: cleanText(s.about, 200), access };
  if (access !== 'inbox') {
    rec.agent = s.agent ?? store.config.agents.find((a) => AUTO.includes(a.kind))?.kind;
    if (!AUTO.includes(rec.agent)) usage(`choose who does the work: ${AUTO.join(' or ')}`);
    rec.dir = realFolder(s.dir);
  }
  store.setConfig({ services: i < 0 ? [...all, rec] : all.with(i, rec) });
  return rec;
}
export function removeService(store, id) {
  const all = store.config.services;
  if (!all.some((s) => s.id === id)) usage(`no service "${id}"`);
  store.setConfig({ services: all.filter((s) => s.id !== id) });
}

/** A folder path, or the folder of a file path. */
export function folderOf(p) {
  const d = String(p ?? '').trim();
  return realFolder(fs.statSync(d, { throwIfNoEntry: false })?.isFile() ? path.dirname(d) : d);
}
export const setFolders = (store, list) => store.setConfig({ folders: [...new Set(list.map(realFolder))] });
export const addFolder = (store, dir) => { const d = realFolder(dir); store.setConfig({ folders: [...new Set([...store.config.folders, d])] }); return d; };
export function removeFolder(store, dir) {
  const all = store.config.folders;
  if (!all.includes(dir)) usage(`this folder is not shared: ${dir}`);
  store.setConfig({ folders: all.filter((f) => f !== dir) }); // friends lose it at once
}

/** Chooses who answers friends. */
export function setAnswering(store, kinds) {
  for (const k of kinds) if (!AUTO.includes(k)) usage(`"${k}" cannot answer by itself`);
  const { agents: old, folders } = store.config;
  store.setAgents(kinds.map((kind) => { const { dir, ...rest } = old.find((a) => a.kind === kind) ?? {}; return { ...rest, kind }; }));
  store.setConfig({ folders }); // the old per-agent folder, if there was one, is kept
}

const count = (v, max, what) => { const n = Number(v); return Number.isInteger(n) && n >= 1 && n <= max ? n : usage(`${what} must be a whole number from 1 to ${max}`); };
/** Checks {level, services, perDay, days}; missing parts keep the old value. null removes a limit. */
export function readAccess(store, a, old = {}) {
  const level = a.level ?? old.level ?? 'none';
  if (!LEVELS.includes(level)) usage(`level must be one of: ${LEVELS.join(', ')}`);
  let services = a.services ?? old.services ?? [];
  if (services !== '*') {
    if (!Array.isArray(services)) usage('bad list of services');
    const mine = new Set(store.config.services.map((s) => s.id));
    const wrong = a.services && services.find((id) => !mine.has(id));
    if (wrong) usage(`you have no service "${wrong}". Yours: ${[...mine].join(', ') || 'none'}`);
    services = [...new Set(services)].filter((id) => mine.has(id));
  }
  const scope = a.scope === undefined ? old.scope : a.scope === 'shared' ? undefined : a.scope;
  if (scope !== undefined && scope !== 'all' && !(Array.isArray(scope) && scope.every((f) => store.config.folders.includes(f)))) usage('choose from the folders you share');
  if (scope === 'all' && level === 'write') usage('changing files is only possible in shared folders, not on the whole computer');
  return {
    level, services, scope,
    perDay: a.perDay === undefined ? old.perDay : a.perDay === null ? undefined : count(a.perDay, 1000, 'the daily limit'),
    until: a.days === undefined ? old.until : a.days === null ? undefined : Date.now() + count(a.days, 3650, 'the number of days') * 24 * 3600_000,
  };
}

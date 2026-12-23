// Which files an answering agent may look at: shared folders, or the whole computer without its secrets.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const FILES = ['.env', '.env.*', '*.env', '*.pem', '*.key', '*.p12', '*.pfx', '*.kdbx', '*.ovpn', 'id_rsa*', 'id_ed25519*', 'id_ecdsa*', '*credentials*', '*secrets*', '.npmrc', '.git-credentials', '.netrc', '.pgpass'];
const FOLDERS = ['.ssh', '.gnupg', '.aws', '.azure', '.kube', '.docker', '.bfp', '.bfp-hub', '.password-store'];
/** Where browsers, chat programs and the system keep private data. Only matters for "the whole computer". */
const PRIVATE = ['.claude', '.codex', '.gemini', '.config', '.local', '.cache', '.mozilla', 'AppData', 'Library', 'ProgramData'];
const SYSTEM = ['/proc', '/sys', '/dev', '/root', '/etc/shadow'];

/** Files that make programs run, or that steer agents. A friend who may change files still may not touch these. */
const CONTROL = ['.git', '.hg', '.opencode', '.claude', '.vscode', '.idea', '.husky', '.github'], CONTROL_FILES = ['opencode.json*', '.mcp.json', 'AGENTS.md', 'CLAUDE.md', 'CLAUDE.local.md', '.envrc'];

export const wholeRoots = () => (process.platform === 'win32' ? [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((d) => `${d}:\\`).filter((d) => fs.existsSync(d)) : ['/']);
const slashes = (p) => p.replaceAll('\\', '/');

/** scope: {folders: [...], whole: bool}. The first folder is where the agent starts. */
export const startFolder = (scope) => (scope.whole ? os.homedir() : scope.folders[0]);

export function claudeAccess(scope, level = 'read') {
  const deny = [...FILES.map((f) => `Read(//**/${f})`), ...[...FOLDERS, ...(scope.whole ? PRIVATE : [])].map((d) => `Read(//**/${d}/**)`), ...SYSTEM.map((s) => `Read(/${s}/**)`)];
  // Forward slashes work on Windows too, and a trailing "\" would swallow the closing quote.
  if (level === 'write') deny.push(...CONTROL.map((d) => `Edit(//**/${d}/**)`), ...CONTROL_FILES.map((f) => `Edit(//**/${f})`));
  const more = (scope.whole ? wholeRoots() : scope.folders.slice(1)).map(slashes);
  return { settings: { permissions: { deny } }, more };
}

/** The project a folder belongs to when that is a bigger folder: OpenCode treats all of it as "inside". */
export function outerProject(dir) {
  for (let at = path.resolve(dir), first = true; ; at = path.dirname(at), first = false) {
    if (['.git', '.hg'].some((x) => fs.existsSync(path.join(at, x)))) return first ? null : at;
    if (path.dirname(at) === at) return null;
  }
}

const glob = (p) => new RegExp(`^${p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*')}$`, process.platform === 'win32' ? 'i' : '');
const SECRET = FILES.map(glob);
/** Links in the shared folders that lead out of them, or to a secret file. OpenCode follows links and checks only their names. */
export function strayLinks(scope, ms = 15_000) {
  if (scope.whole) return [];
  const end = Date.now() + ms, roots = scope.folders.map((f) => fs.realpathSync(f)), found = [], todo = [...scope.folders];
  const within = (p) => roots.some((r) => p === r || p.startsWith(r.endsWith(path.sep) ? r : r + path.sep));
  while (todo.length) {
    if (Date.now() > end) throw new Error('the shared folder has too many files to check it for links; share a smaller one');
    const dir = todo.pop();
    let list;
    try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; } // not readable for the agent either
    for (const e of list) {
      const at = path.join(dir, e.name);
      if (e.isDirectory()) { todo.push(at); continue; }
      if (!e.isSymbolicLink()) continue;
      let to = null;
      try { to = fs.realpathSync(at); } catch { /* leads nowhere yet: it may later */ }
      if (!to || !within(to) || SECRET.some((r) => r.test(path.basename(to))) || to.split(path.sep).some((x) => FOLDERS.includes(x))) found.push(at);
    }
  }
  return found;
}

/** Ordered rules for OpenCode: the last match wins. No grep: it would show lines from the secret files. */
export function opencodeRules(level, scope, major = 2, links = []) {
  const rule = (permission, pattern, action) => ({ permission, pattern, action });
  const both = (dir) => [slashes(dir), dir].flatMap((d) => [d, `${d.replace(/[\\/]$/, '')}${d.includes('\\') ? '\\' : '/'}*`]);
  const inside = (d) => [`*/${d}/*`, `*\\${d}\\*`, `*/${d}`, `*\\${d}`, `${d}/*`, `${d}\\*`];
  const hidden = [...FILES.flatMap((f) => [f, `*/${f}`, `*\\${f}`]), ...[...FOLDERS, ...(scope.whole ? PRIVATE : [])].flatMap(inside), ...SYSTEM.map((s) => `${s}*`)];
  const start = startFolder(scope), project = scope.whole ? null : outerProject(start), files = ['read', ...(level === 'write' ? ['edit'] : [])];
  // Inside a bigger project OpenCode checks only relative names, and not at all where a search begins. Version 1 names
  // files from the project, version 2 from the folder. So: only the shared folders by name, and no searching.
  const fence = !project ? [] : [
    ...['glob', 'list'].map((p) => rule(p, '*', 'deny')),
    ...files.flatMap((p) => [
      ...(major === 1 ? ['*'] : ['..', '../*', '..\\*']).map((x) => rule(p, x, 'deny')),
      ...scope.folders.flatMap((d) => [d, path.relative(major === 1 ? project : start, d)]).filter((d) => d && d !== '.').flatMap(both).map((x) => rule(p, x, 'allow')),
    ]),
  ];
  const control = level !== 'write' ? [] : [...CONTROL.flatMap(inside), ...CONTROL_FILES.flatMap((f) => [f, `*/${f}`, `*\\${f}`])].map((x) => rule('edit', x, 'deny'));
  return [
    rule('*', '*', 'deny'),
    ...['read', 'glob', 'list', ...(level === 'write' ? ['edit'] : [])].map((p) => rule(p, '*', 'allow')),
    rule('external_directory', '*', scope.whole ? 'allow' : 'deny'),
    ...(scope.whole ? [] : [...new Set(scope.folders.slice(1).flatMap(both))].map((p) => rule('external_directory', p, 'allow'))),
    ...fence, ...control,
    ...links.flatMap((l) => [l, path.relative(start, l), path.relative(path.parse(l).root, l), ...(project ? [path.relative(project, l)] : [])]).flatMap(both).flatMap((x) => ['read', 'edit', 'glob', 'list'].map((p) => rule(p, x, 'deny'))),
    ...['read', 'edit'].flatMap((p) => [...new Set(hidden)].map((h) => rule(p, h, 'deny'))),
  ];
}

/** Folders inside a folder, for the folder chooser. */
export function browse(dir) {
  const at = dir ? path.resolve(String(dir)) : os.homedir();
  const names = fs.readdirSync(at, { withFileTypes: true }).filter((e) => !e.name.startsWith('.') && !e.name.startsWith('$') && (e.isDirectory() || (e.isSymbolicLink() && fs.statSync(path.join(at, e.name), { throwIfNoEntry: false })?.isDirectory()))).map((e) => e.name).sort((a, b) => a.localeCompare(b));
  const up = path.dirname(at);
  return { dir: at, up: up === at ? null : up, roots: process.platform === 'win32' ? wholeRoots() : [], folders: names.slice(0, 500).map((n) => ({ name: n, path: path.join(at, n) })) };
}

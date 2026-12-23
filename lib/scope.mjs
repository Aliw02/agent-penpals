// Which files an answering agent may look at: shared folders, or the whole computer without its secrets.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const FILES = ['.env', '.env.*', '*.env', '*.pem', '*.key', '*.p12', '*.pfx', '*.kdbx', '*.ovpn', 'id_rsa*', 'id_ed25519*', 'id_ecdsa*', '*credentials*', '*secrets*', '.npmrc', '.git-credentials', '.netrc', '.pgpass'];
const FOLDERS = ['.ssh', '.gnupg', '.aws', '.azure', '.kube', '.docker', '.bfp', '.bfp-hub', '.password-store'];
/** Where browsers, chat programs and the system keep private data. Only matters for "the whole computer". */
const PRIVATE = ['.claude', '.codex', '.gemini', '.config', '.local', '.cache', '.mozilla', 'AppData', 'Library', 'ProgramData'];
const SYSTEM = ['/proc', '/sys', '/dev', '/root', '/etc/shadow'];

export const wholeRoots = () => (process.platform === 'win32' ? [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((d) => `${d}:\\`).filter((d) => fs.existsSync(d)) : ['/']);
const slashes = (p) => p.replaceAll('\\', '/');

/** scope: {folders: [...], whole: bool}. The first folder is where the agent starts. */
export const startFolder = (scope) => (scope.whole ? os.homedir() : scope.folders[0]);

export function claudeAccess(scope) {
  const deny = [...FILES.map((f) => `Read(//**/${f})`), ...[...FOLDERS, ...(scope.whole ? PRIVATE : [])].map((d) => `Read(//**/${d}/**)`), ...SYSTEM.map((s) => `Read(/${s}/**)`)];
  // Forward slashes work on Windows too, and a trailing "\" would swallow the closing quote.
  const more = (scope.whole ? wholeRoots() : scope.folders.slice(1)).map(slashes);
  return { settings: { permissions: { deny } }, more };
}

/** Ordered rules for OpenCode: the last match wins. No grep: it would show lines from the secret files. */
export function opencodeRules(level, scope) {
  const rule = (permission, pattern, action) => ({ permission, pattern, action });
  const both = (dir) => [slashes(dir), dir].flatMap((d) => [d, `${d.replace(/[\\/]$/, '')}${d.includes('\\') ? '\\' : '/'}*`]);
  const inside = (d) => [`*/${d}/*`, `*\\${d}\\*`, `*/${d}`, `*\\${d}`, `${d}/*`, `${d}\\*`];
  const hidden = [...FILES.flatMap((f) => [f, `*/${f}`, `*\\${f}`]), ...[...FOLDERS, ...(scope.whole ? PRIVATE : [])].flatMap(inside), ...SYSTEM.map((s) => `${s}*`)];
  return [
    rule('*', '*', 'deny'),
    ...['read', 'glob', 'list', ...(level === 'write' ? ['edit'] : [])].map((p) => rule(p, '*', 'allow')),
    rule('external_directory', '*', scope.whole ? 'allow' : 'deny'),
    ...(scope.whole ? [] : [...new Set(scope.folders.slice(1).flatMap(both))].map((p) => rule('external_directory', p, 'allow'))),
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

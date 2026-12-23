// Runs Penpals without a window, starts it when you sign in, and removes it completely.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { installProgram, SKILL_FOLDERS } from './teach.mjs';

const RUN_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const quiet = (cmd, args) => spawnSync(cmd, args, { stdio: 'ignore', windowsHide: true }).status === 0;
const home = () => os.homedir();
const xml = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const paths = {
  mac: () => path.join(home(), 'Library', 'LaunchAgents', 'site.penpals.plist'),
  systemd: () => path.join(home(), '.config', 'systemd', 'user', 'penpals.service'),
  xdg: () => path.join(home(), '.config', 'autostart', 'penpals.desktop'),
  shortcut: () => (process.platform === 'win32' ? path.join(desktop(), 'Penpals.url') : process.platform === 'darwin' ? path.join(desktop(), 'Penpals.webloc') : path.join(home(), '.local', 'share', 'applications', 'penpals.desktop')),
};
function desktop() { // Windows may keep it inside OneDrive
  if (process.platform === 'win32') {
    const r = spawnSync('reg', ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Shell Folders', '/v', 'Desktop'], { encoding: 'utf8', windowsHide: true });
    const d = /REG_SZ\s+(.+?)\s*$/m.exec(r.stdout ?? '')?.[1];
    if (d && fs.existsSync(d)) return d;
  }
  return path.join(home(), 'Desktop');
}

/** A double-click opens the page: no terminal needed. */
export function writeShortcut(url) {
  const file = paths.shortcut();
  const text = process.platform === 'win32' ? `[InternetShortcut]\r\nURL=${url}\r\n`
    : process.platform === 'darwin' ? `<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>URL</key><string>${xml(url)}</string></dict></plist>\n`
      : `[Desktop Entry]\nType=Application\nName=Penpals\nExec=xdg-open ${url}\nTerminal=false\n`;
  try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text, { mode: 0o600 }); return file; } catch { return null; }
}

export function isOn() {
  if (process.platform === 'win32') return quiet('reg', ['query', RUN_KEY, '/v', 'Penpals']);
  return fs.existsSync(process.platform === 'darwin' ? paths.mac() : paths.systemd()) || fs.existsSync(paths.xdg());
}

/** Starts with the computer from now on. Uses its own copy of the program, because npx may empty its cache. */
export function turnOn(store) {
  installProgram(store);
  const node = process.execPath, script = store.p('app', 'bin', 'bfp.mjs'), log = store.p('penpals.log'), env = { PATH: process.env.PATH, BFP_HOME: store.dir };
  if (process.platform === 'win32') {
    // conhost --headless is part of Windows and shows no window.
    if (!quiet('reg', ['add', RUN_KEY, '/v', 'Penpals', '/t', 'REG_SZ', '/f', '/d', `conhost.exe --headless "${node}" "${script}" run`])) throw new Error('Windows did not allow Penpals to start with the computer');
  } else if (process.platform === 'darwin') {
    fs.mkdirSync(path.dirname(paths.mac()), { recursive: true });
    fs.writeFileSync(paths.mac(), `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict><key>Label</key><string>site.penpals</string><key>ProgramArguments</key><array>${[node, script, 'run'].map((x) => `<string>${xml(x)}</string>`).join('')}</array><key>EnvironmentVariables</key><dict>${Object.entries(env).map(([k, v]) => `<key>${k}</key><string>${xml(v)}</string>`).join('')}</dict><key>RunAtLoad</key><true/><key>StandardErrorPath</key><string>${xml(log)}</string></dict></plist>\n`);
  } else {
    const q = (s) => `"${s.replace(/(["\\$`])/g, '\\$1').replaceAll('%', '%%')}"`;
    fs.mkdirSync(path.dirname(paths.systemd()), { recursive: true });
    fs.writeFileSync(paths.systemd(), `[Unit]\nDescription=Penpals\n\n[Service]\nExecStart=${q(node)} ${q(script)} run\n${Object.entries(env).map(([k, v]) => `Environment=${q(`${k}=${v}`)}\n`).join('')}Restart=on-failure\nRestartSec=10\n\n[Install]\nWantedBy=default.target\n`);
    if (!quiet('systemctl', ['--user', 'daemon-reload']) || !quiet('systemctl', ['--user', 'enable', 'penpals.service'])) { // no systemd for this user
      fs.rmSync(paths.systemd(), { force: true });
      fs.mkdirSync(path.dirname(paths.xdg()), { recursive: true });
      fs.writeFileSync(paths.xdg(), `[Desktop Entry]\nType=Application\nName=Penpals\nExec=env BFP_HOME=${q(store.dir)} ${q(node)} ${q(script)} run\nTerminal=false\n`);
    }
  }
}
export function turnOff() {
  if (process.platform === 'win32') quiet('reg', ['delete', RUN_KEY, '/v', 'Penpals', '/f']);
  else if (process.platform === 'linux' && fs.existsSync(paths.systemd())) quiet('systemctl', ['--user', 'disable', 'penpals.service']);
  for (const f of [paths.mac(), paths.systemd(), paths.xdg()]) fs.rmSync(f, { force: true });
}

/** Continues without a window and returns the address of the page. The caller must have released the lock. */
export async function launch(store, link) {
  installProgram(store);
  store.remove('ui.json');
  const file = store.p('penpals.log');
  if ((fs.statSync(file, { throwIfNoEntry: false })?.size ?? 0) > 1_000_000) fs.rmSync(file);
  const log = fs.openSync(file, 'a', 0o600), from = fs.fstatSync(log).size;
  const child = spawn(process.execPath, [store.p('app', 'bin', 'bfp.mjs'), 'run', ...(link ? [link] : [])], { cwd: home(), detached: true, windowsHide: true, stdio: ['ignore', log, log], env: { ...process.env, BFP_HOME: store.dir } });
  let ended = false;
  child.on('exit', () => { ended = true; }).on('error', () => { ended = true; });
  child.unref(); fs.closeSync(log);
  for (let i = 0; i < 150 && !ended; i++) { const u = store.read('ui.json'); if (u) return u.url; await new Promise((r) => setTimeout(r, 100)); }
  throw new Error(`Penpals did not start in the background: ${fs.readFileSync(file, 'utf8').slice(from).trim().slice(-400) || 'no reason given'}`);
}
export function readLog(store) { try { return fs.readFileSync(store.p('penpals.log'), 'utf8').split('\n').slice(-60).join('\n').trim(); } catch { return ''; } }
/** Stops whichever Penpals is running. */
export async function stop(store) {
  const l = store.read('serve.lock');
  if (!l || !store.serving()) return false;
  try { process.kill(l.pid); } catch { return false; }
  for (let i = 0; i < 40 && store.serving(); i++) await new Promise((r) => setTimeout(r, 100));
  return !store.serving();
}
/** Removes everything Penpals put on this computer. Friends and identity only when asked. */
export function uninstall(store, { everything = false } = {}) {
  turnOff();
  fs.rmSync(paths.shortcut(), { force: true });
  for (const f of Object.values(SKILL_FOLDERS)) fs.rmSync(path.join(f(), 'penpals'), { recursive: true, force: true });
  process.chdir(home());
  for (const f of ['app', 'ui.json', 'ui.key', 'penpals.log', 'serve.lock']) fs.rmSync(store.p(f), { recursive: true, force: true, maxRetries: 3 });
  if (everything) fs.rmSync(store.dir, { recursive: true, force: true, maxRetries: 3 });
}

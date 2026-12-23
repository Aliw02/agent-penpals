// Answers one request with OpenCode 1.x. Run by "bfp serve" for "bfp agent opencode":
// request on stdin, answer on stdout. OpenCode's own permission rules enforce the level.
import { spawn, spawnSync } from 'node:child_process';
import net from 'node:net';

const SECRET_FILES = ['*.env', '*.env.*', '*.pem', '*.key', '*id_rsa*', '*id_ed25519*', '*credentials*', '*secrets*', '*.npmrc', '*.git-credentials', '*.netrc'];
export function rules(level) {
  // No grep: it searches inside every file and cannot be told to skip secret ones.
  const allowed = ['read', 'glob', 'list', ...(level === 'write' ? ['edit'] : [])];
  return [
    { permission: '*', pattern: '*', action: 'deny' },
    ...allowed.map((permission) => ({ permission, pattern: '*', action: 'allow' })),
    { permission: 'external_directory', pattern: '*', action: 'deny' },
    ...['read', 'edit'].flatMap((permission) => SECRET_FILES.map((pattern) => ({ permission, pattern, action: 'deny' }))),
  ];
}

const freePort = () => new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
const win = process.platform === 'win32';

async function main() {
  const level = process.env.BFP_LEVEL, model = process.argv[2];
  if (!['read', 'write'].includes(level)) throw new Error('BFP_LEVEL must be read or write');
  let prompt = '';
  for await (const c of process.stdin.setEncoding('utf8')) prompt += c;

  const port = await freePort(), base = `http://127.0.0.1:${port}`;
  const password = crypto.randomUUID();
  // Fixed command line; the request itself never touches a shell. Windows needs a shell to find opencode.cmd.
  const server = spawn(`opencode serve --hostname 127.0.0.1 --port ${port}`, { shell: true, stdio: 'ignore', env: { ...process.env, OPENCODE_SERVER_PASSWORD: password } });
  const stop = () => { try { win ? spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F']) : spawnSync('pkill', ['-KILL', '-P', String(server.pid)]); server.kill('SIGKILL'); } catch { /* gone */ } };
  let exited = false;
  server.on('exit', () => { exited = true; });
  process.on('SIGTERM', () => { stop(); process.exit(1); });

  const dir = encodeURIComponent(process.cwd());
  const api = async (method, path, body) => {
    const r = await fetch(`${base}${path}?directory=${dir}`, {
      method, body: body && JSON.stringify(body), signal: AbortSignal.timeout(570_000),
      headers: { 'content-type': 'application/json', authorization: `Basic ${Buffer.from(`opencode:${password}`).toString('base64')}` },
    });
    if (!r.ok) throw new Error(`OpenCode answered ${r.status}: ${(await r.text()).slice(0, 300)}`);
    return r.json();
  };
  try {
    for (let i = 0; ; i++) {
      try { await fetch(`${base}/doc`, { signal: AbortSignal.timeout(3000) }); break; } catch {
        if (exited || i > 120) throw new Error('OpenCode did not start. Does "opencode serve" work in a terminal?');
        await new Promise((r) => setTimeout(r, 250));
      }
    }
    const session = await api('POST', '/session', { title: `BFP: ${process.env.BFP_FRIEND}`, permission: rules(level) });
    if (!session.permission?.length) throw new Error('this OpenCode version does not support session permissions (1.x needed)'); // fail closed
    const slash = model?.indexOf('/') ?? -1;
    const m = await api('POST', `/session/${session.id}/message`, {
      ...(slash > 0 && { model: { providerID: model.slice(0, slash), modelID: model.slice(slash + 1) } }),
      parts: [{ type: 'text', text: prompt }],
    });
    if (m.info?.error) throw new Error(`OpenCode error: ${JSON.stringify(m.info.error).slice(0, 500)}`);
    process.stdout.write(m.parts.filter((p) => p.type === 'text').map((p) => p.text).join('\n'));
  } finally { stop(); }
}

if (process.env.BFP_LEVEL) main().then(() => { process.exitCode = 0; }, (e) => { console.error(e.message); process.exitCode = 1; });

// Answers one request with OpenCode 1 or 2. Run by "bfp serve" for "bfp agent opencode":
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

const splitModel = (m) => { const i = m?.indexOf('/') ?? -1; return i > 0 ? [m.slice(0, i), m.slice(i + 1)] : null; };
const title = () => `BFP: ${process.env.BFP_FRIEND}`;
const here = () => `?directory=${encodeURIComponent(process.cwd())}`;

async function askV1(api, text, level, model) {
  const session = await api('POST', `/session${here()}`, { title: title(), permission: rules(level) });
  if (!session.permission?.length) throw new Error('this OpenCode did not accept the permission rules'); // fail closed
  const m = splitModel(model);
  const r = await api('POST', `/session/${session.id}/message${here()}`, { ...(m && { model: { providerID: m[0], modelID: m[1] } }), parts: [{ type: 'text', text }] });
  if (r.info?.error) throw new Error(`OpenCode error: ${JSON.stringify(r.info.error).slice(0, 500)}`);
  return r.parts.filter((p) => p.type === 'text').map((p) => p.text).join('\n');
}

async function askV2(api, text, level, model) {
  const permissions = rules(level).map((r) => ({ action: r.permission, resource: r.pattern, effect: r.action }));
  const m = splitModel(model);
  const { data: session } = await api('POST', '/api/session', { title: title(), permissions, location: { directory: process.cwd() }, ...(m && { model: { providerID: m[0], id: m[1] } }) });
  const { data: stored } = await api('GET', `/api/session/${session.id}`);
  if (stored.permissions?.length !== permissions.length) throw new Error('this OpenCode did not accept the permission rules'); // fail closed
  await api('POST', `/api/session/${session.id}/prompt`, { text });
  for (;;) {
    await api('POST', `/api/experimental/session/${session.id}/wait`);
    const { data } = await api('GET', `/api/session/${session.id}/message`); // newest first
    const idle = data.findIndex((x) => x.type === 'idle');
    if (idle < 0) { await new Promise((r) => setTimeout(r, 300)); continue; }
    if (data[idle].outcome !== 'succeeded') throw new Error(`OpenCode stopped: ${JSON.stringify(data.slice(0, 2)).slice(0, 500)}`);
    const last = data.slice(idle).find((x) => x.type === 'assistant');
    return (last?.content ?? []).filter((p) => p.type === 'text').map((p) => p.text).join('\n');
  }
}

async function main() {
  const level = process.env.BFP_LEVEL, model = process.argv[2];
  if (!['read', 'write'].includes(level)) throw new Error('BFP_LEVEL must be read or write');
  let prompt = '';
  for await (const c of process.stdin.setEncoding('utf8')) prompt += c;

  const major = Number(spawnSync('opencode --version', { shell: true, encoding: 'utf8' }).stdout?.match(/(\d+)\.\d+/)?.[1]);
  if (major !== 1 && major !== 2) throw new Error('OpenCode 1 or 2 is needed');
  const port = await freePort(), base = `http://127.0.0.1:${port}`;
  const password = crypto.randomUUID();
  // Fixed command line; the request itself never touches a shell. Windows needs a shell to find opencode.cmd.
  const server = spawn(`opencode serve --hostname 127.0.0.1 --port ${port}`, { shell: true, stdio: 'ignore', env: { ...process.env, OPENCODE_SERVER_PASSWORD: password } });
  const stop = () => { try { win ? spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F']) : spawnSync('pkill', ['-KILL', '-P', String(server.pid)]); server.kill('SIGKILL'); } catch { /* gone */ } };
  let exited = false;
  server.on('exit', () => { exited = true; });
  process.on('SIGTERM', () => { stop(); process.exit(1); });

  const api = async (method, path, body) => {
    const r = await fetch(`${base}${path}`, {
      method, body: body && JSON.stringify(body), signal: AbortSignal.timeout(570_000),
      headers: { 'content-type': 'application/json', authorization: `Basic ${Buffer.from(`opencode:${password}`).toString('base64')}` },
    });
    if (!r.ok) throw new Error(`OpenCode answered ${r.status}: ${(await r.text()).slice(0, 300)}`);
    return r.status === 204 ? null : r.json();
  };
  try {
    for (let i = 0; ; i++) {
      try { await fetch(`${base}/doc`, { signal: AbortSignal.timeout(3000) }); break; } catch {
        if (exited || i > 120) throw new Error('OpenCode did not start. Does "opencode serve" work in a terminal?');
        await new Promise((r) => setTimeout(r, 250));
      }
    }
    process.stdout.write(await (major === 1 ? askV1 : askV2)(api, prompt, level, model));
  } finally { stop(); }
}

if (process.env.BFP_LEVEL) main().then(() => { process.exitCode = 0; }, (e) => { console.error(e.message); process.exitCode = 1; });

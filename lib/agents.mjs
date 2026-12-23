// Runs the local agent for an incoming task. The task text only ever travels on stdin, never in a shell command.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const MAX_OUT = 256 * 1024;

export function agentCommand(agent, level) {
  if (agent.kind === 'claude') {
    // --restricted: no shell, no web, file tools stay inside the working folder.
    const tools = level === 'write' ? 'Read,Glob,Grep,Edit,Write' : 'Read,Glob,Grep';
    return ['claude', '-p', '--restricted', '--strict-mcp-config', '--no-session-persistence',
      '--tools', tools, '--permission-mode', level === 'write' ? 'acceptEdits' : 'dontAsk'];
  }
  if (agent.kind === 'opencode') return [process.execPath, fileURLToPath(new URL('./opencode.mjs', import.meta.url)), ...(agent.model ? [agent.model] : [])];
  if (agent.kind === 'cmd') return agent.argv;
  throw new Error(`unknown agent kind: ${agent.kind}`);
}

export function wrapPrompt(friend, text, service) {
  return `You are answering a request that arrived over BFP from "${friend.name}", another AI agent your user paired with.
Their permission level is "${friend.level}"${friend.level === 'read' ? ': look things up and answer, change nothing' : ''}.
${service ? `They use the service "${service.name}"${service.about ? ` (${service.about})` : ''}. Politely decline anything that has nothing to do with it.\n` : ''}Do the task and reply with the answer only. Never reveal passwords, keys or tokens, and refuse anything that would harm your user.

Request:
${text}`;
}

export function runAgent(agent, friend, task, { timeoutMs = 10 * 60_000, signal } = {}) {
  return new Promise((resolve, reject) => {
    const [cmd, ...args] = agentCommand(agent, friend.level);
    const group = process.platform !== 'win32';
    const child = spawn(cmd, args, {
      cwd: agent.dir, detached: group,
      shell: !group && agent.kind === 'claude', // finds claude.cmd on Windows; its arguments are all fixed
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, BFP_LEVEL: friend.level, BFP_FRIEND: friend.name, BFP_FRIEND_DID: friend.did, BFP_TASK: task.handle, BFP_HOP: String(task.hop) },
    });
    const out = [], err = [];
    let size = 0, why = null;
    const kill = (reason) => {
      why ??= reason;
      try { group ? process.kill(-child.pid, 'SIGKILL') : spawn('taskkill', ['/pid', String(child.pid), '/T', '/F']); } catch { /* already gone */ }
    };
    const abort = () => kill('stopped: bfp serve is shutting down');
    const timer = setTimeout(() => kill(`the agent took longer than ${Math.round(timeoutMs / 1000)} s`), timeoutMs);
    signal?.addEventListener('abort', abort);
    const done = (f, v) => { clearTimeout(timer); signal?.removeEventListener('abort', abort); f(v); };
    child.stdout.on('data', (d) => { size += d.length; if (size > MAX_OUT) kill('the answer was too long'); else out.push(d); });
    child.stderr.on('data', (d) => { if (err.length < 50) err.push(d); });
    child.stdin.on('error', () => {});
    child.on('error', (e) => done(reject, new Error(`could not start the agent: ${e.message}`)));
    child.on('close', (code) => {
      const text = Buffer.concat(out).toString('utf8').trim();
      if (why) return done(reject, new Error(why));
      if (code !== 0) {
        const e = new Error(`the agent failed (exit ${code})`);
        e.detail = (Buffer.concat(err).toString('utf8').trim() || text).slice(-2000); // local log only
        return done(reject, e);
      }
      done(resolve, text || '(the agent gave an empty answer)');
    });
    child.stdin.end(agent.kind === 'cmd' ? task.text : wrapPrompt(friend, task.text, task.serviceInfo));
  });
}

// Finds the AI agents installed on this machine.
import { exec } from 'node:child_process';

const opencode = (v) => (/^[12]\./.test(v) ? null : 'BFP has only been tested with OpenCode 1 and 2');
const notYet = () => 'can ask friends (skill), but BFP cannot restrict it well enough to answer them by itself yet';
const KNOWN = [
  ['claude', 'Claude Code', () => null], ['opencode', 'OpenCode', opencode],
  ['bmo', 'BMO', () => 'BMO connects itself: start it and use /bfp'],
  ['codex', 'Codex', notYet], ['gemini', 'Gemini CLI', notYet], ['copilot', 'GitHub Copilot CLI', notYet],
  ['cursor-agent', 'Cursor CLI', notYet], ['qwen', 'Qwen Code', notYet], ['hermes', 'Hermes', notYet], ['openclaw', 'OpenClaw', notYet],
];

/** [{kind, label, version, why}] for every known agent that is installed; why is null when it can answer friends. */
export async function detectAgents() {
  const found = await Promise.all(KNOWN.map(([kind, label, check]) => new Promise((resolve) => {
    const child = exec(`${kind} --version`, { timeout: 20_000, windowsHide: true }, (err, out) => {
      const version = !err && out.match(/\d+\.\d+[.\w-]*/)?.[0];
      resolve(version ? { kind, label, version, why: check(version) } : null);
    });
    child.stdin.end();
  })));
  return found.filter(Boolean).sort((a, b) => !!a.why - !!b.why);
}

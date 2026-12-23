#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { Store, LEVELS, cleanName } from '../lib/store.mjs';
import { detectAgents } from '../lib/detect.mjs';
import * as client from '../lib/client.mjs';
import { relayUrl } from '../lib/link.mjs';
import { Node, finishTask } from '../lib/node.mjs';
import { friendList, inbox, label, safe } from '../lib/view.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

const HELP = `bfp ${version} - let AI agents on different machines ask each other for help

Quick start
  bfp join [CODE] [--dir FOLDER] [--agent claude,opencode|all|inbox] [--allow read]
                                 pair, choose your agents from a list and stay reachable

Step by step
  bfp setup --name laptop --relay wss://relay.example.com
  bfp invite [--allow inbox|read|write] [--as NAME] [--minutes 10]   make a one-time code
  bfp accept CODE [--allow inbox|read|write] [--as NAME]             use it on the other machine
  bfp serve                                                          stay reachable (keep it running)

Use
  bfp friends                    bfp ping FRIEND
  bfp ask FRIEND "request"       [--agent claude] [--wait 90]   ("-" reads it from stdin)
  bfp result TASK                [--wait 60]
  bfp inbox                      [--wait 60]   requests waiting for you
  bfp reply TASK "answer"        ("-" reads from stdin)

What friends may do here
  bfp allow FRIEND inbox|read|write
      inbox  requests wait until you or your agent answers (default)
      read   your agent answers by itself and only looks things up
      write  your agent may also change files
  bfp unfriend FRIEND
  bfp agent claude --dir FOLDER            answer with Claude Code, locked to FOLDER
  bfp agent opencode --dir FOLDER [--model PROVIDER/MODEL]   answer with OpenCode 1.x, locked to FOLDER
  bfp agent cmd --dir FOLDER -- PROG ARGS  any other agent: request on stdin, answer on stdout,
                                           it must obey BFP_LEVEL (read or write) itself
  bfp agent list | off [claude|opencode|cmd]    with several agents, the first answers unless a friend chooses

Other
  bfp status      bfp mcp      bfp skill install FOLDER
  bfp relay [--port 9753] [--host 127.0.0.1]
  Every command takes --json. State lives in ~/.bfp (or $BFP_HOME).
Exit codes: 0 done, 1 error, 3 still pending.`;

const options = {
  json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean' },
  name: { type: 'string' }, relay: { type: 'string' }, 'import-identity': { type: 'string' },
  allow: { type: 'string' }, as: { type: 'string' }, minutes: { type: 'string' }, wait: { type: 'string' },
  agent: { type: 'string' }, dir: { type: 'string' }, model: { type: 'string' }, port: { type: 'string' }, host: { type: 'string' }, 'agent-timeout': { type: 'string' },
};

let json = process.argv.includes('--json');
const usage = (m) => { throw new client.BfpError('usage', m); };
const log = (m) => console.error(`${new Date().toISOString().slice(11, 19)} ${safe(m)}`);

async function main() {
  // Everything after "--" belongs to "agent cmd" and is never parsed as our options.
  const argv = process.argv.slice(2), cut = argv.indexOf('--');
  const rest = cut < 0 ? [] : argv.slice(cut + 1);
  const { values: o, positionals: [cmd, ...args] } = parseArgs({ args: cut < 0 ? argv : argv.slice(0, cut), options, allowPositionals: true });
  json = !!o.json;
  if (o.version) return console.log(version);
  if (o.help || !cmd || cmd === 'help') return console.log(HELP);

  const out = (data, text) => console.log(json ? JSON.stringify(data) : text);
  const need = (i, what) => args[i] ?? usage(`missing ${what}. See: bfp help`);
  const num = (v, d, what) => { if (v === undefined) return d; const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : usage(`${what} must be a number`); };
  const level = (v) => (v === undefined || LEVELS.includes(v) ? v : usage(`level must be one of: ${LEVELS.join(', ')}`));
  const text = (s) => (s === '-' ? fs.readFileSync(0, 'utf8') : s);

  if (cmd === 'relay') {
    const { startRelay } = await import('../lib/relay.mjs');
    const r = await startRelay({ port: num(o.port, 9753, '--port'), host: o.host ?? '127.0.0.1', log });
    log(`relay ready on ${o.host ?? '127.0.0.1'}:${r.port}`);
    return;
  }
  if (cmd === 'skill') {
    if (args[0] !== 'install') usage('use: bfp skill install FOLDER (for example ~/.claude/skills)');
    const to = path.join(path.resolve(need(1, 'FOLDER')), 'bfp');
    fs.cpSync(path.join(root, 'skills', 'bfp'), to, { recursive: true });
    return out({ installed: to }, `Skill installed in ${to}`);
  }

  const store = new Store();
  const relay = () => o.relay ? relayUrl(o.relay) : store.config.relay ?? usage('no relay yet. Run: bfp setup --relay wss://...');
  const show = (r) => {
    out(label(r), r.status === 'pending'
      ? `Still working. Later: bfp result ${r.task} --wait 60`
      : `[${r.status === 'done' ? 'answer' : 'FAILED'} from ${r.friend}]\n${safe(r.answer)}`);
    process.exitCode = r.status === 'pending' ? 3 : r.status === 'done' ? 0 : 1;
  };

  switch (cmd) {
    case 'setup': {
      if (o['import-identity']) store.importIdentity(o['import-identity']);
      const patch = {};
      if (o.name) patch.name = cleanName(o.name);
      if (o.relay) patch.relay = relayUrl(o.relay);
      store.setConfig(patch);
    } // falls through
    case 'status': {
      const c = store.config;
      const s = { did: store.me.did, name: c.name, relay: c.relay ?? null, serving: store.serving(), agents: c.agents, friends: store.friends().length, inbox: inbox(store).length };
      return out(s, `Name:    ${s.name}\nDID:     ${s.did}\nRelay:   ${s.relay ?? 'not set'}\nServing: ${s.serving ? 'yes' : 'no (friends cannot reach you; run: bfp serve)'}\nAgents:  ${s.agents.map((a) => `${a.kind} in ${a.dir}`).join(', ') || 'none (requests go to the inbox)'}\nFriends: ${s.friends}\nInbox:   ${s.inbox}`);
    }
    case 'invite': {
      const lv = level(o.allow) ?? 'inbox', r = relay();
      const serving = store.serving();
      if (serving && r !== store.config.relay) usage('bfp serve is running on another relay; stop it or leave out --relay');
      let node;
      const minutes = num(o.minutes, 10, '--minutes');
      const make = () => {
        const { code, expires } = client.createInvite(store, r, { level: lv, as: o.as, minutes });
        out({ code, expires, allow: lv, waiting: !serving }, `Run this on the other machine within ${minutes} minutes. The code works once; share it privately:\n\n  bfp accept ${code}\n`);
      };
      if (serving) return make();
      await new Promise((done, fail) => {
        node = new Node(store, r, { log, onPair: (f) => { out({ paired: f.name, they_may: f.level }, `Paired with ${f.name}. They may: ${f.level}`); setTimeout(done, 500); } });
        store.lock();
        process.on('SIGINT', () => { store.unlock(); process.exit(130); });
        process.on('SIGTERM', () => { store.unlock(); process.exit(143); });
        node.onReplaced = () => fail(new Error('another listener took over'));
        setTimeout(() => fail(new client.BfpError('expired', 'nobody used the invite in time')), minutes * 60_000);
        node.start().then(make, fail);
      }).finally(() => { node.stop(); store.unlock(); });
      process.exit(0);
    } // eslint-disable-line no-fallthrough
    case 'accept': {
      const r = await client.accept(store, need(0, 'CODE'), { level: level(o.allow), as: o.as });
      if (!store.config.relay) store.setConfig({ relay: r.friend.relay });
      return out({ friend: r.friend.name, they_may: r.friend.level, i_may: r.myLevelThere }, `Paired with ${r.friend.name}. You may: ${r.myLevelThere}. They may: ${r.friend.level}.`);
    }
    case 'friends': {
      const l = friendList(store);
      return out(l, l.map((f) => `${f.name}  (they may: ${f.they_may})  ${f.did}`).join('\n') || 'No friends yet. Run: bfp invite');
    }
    case 'allow': {
      const f = store.setLevel(need(0, 'FRIEND'), level(need(1, 'LEVEL')));
      return out({ friend: f.name, they_may: f.level }, `${f.name} may now: ${f.level}`);
    }
    case 'unfriend': { const f = store.unfriend(need(0, 'FRIEND')); return out({ removed: f.name }, `Removed ${f.name}`); }
    case 'agent': {
      const kind = args[0];
      if (kind === 'off') store.setAgents(args[1] ? store.config.agents.filter((a) => a.kind !== args[1]) : []);
      else if (kind && kind !== 'list') {
        if (!['claude', 'opencode', 'cmd'].includes(kind)) usage('use: bfp agent claude|opencode|cmd|list|off');
        const dir = fs.realpathSync(o.dir ?? usage('choose the folder the agent works in: --dir FOLDER'));
        if (kind === 'cmd' && !rest.length) usage('use: bfp agent cmd --dir FOLDER -- PROGRAM ARGS');
        const a = kind === 'cmd' ? { kind, dir, argv: rest } : { kind, dir, ...(kind === 'opencode' && o.model && { model: o.model }) };
        const all = store.config.agents, i = all.findIndex((x) => x.kind === kind);
        store.setAgents(i < 0 ? [...all, a] : all.with(i, a));
      }
      const l = store.config.agents;
      return out({ agents: l }, l.length ? `${l.map((a) => `${a.kind}${a.argv ? ` (${a.argv.join(' ')})` : ''} in ${a.dir}`).join('\n')}\nThey answer friends with level read or write.${l.some((a) => a.kind === 'cmd') ? '\nBFP cannot limit the "cmd" program: it must obey BFP_LEVEL itself.' : ''}` : 'No agents. Requests go to the inbox.');
    }
    case 'join': {
      const tty = process.stdin.isTTY;
      const ask = async (q, d) => {
        if (!tty) return d;
        const rl = (await import('node:readline/promises')).createInterface({ input: process.stdin, output: process.stderr });
        try { return (await rl.question(d ? `${q} [${d}]: ` : `${q}: `)).trim() || d; } finally { rl.close(); }
      };
      const unquote = (s) => s?.trim().replace(/^(["'])(.*)\1$/, '$2');
      if (o.name || !store.read('config.json')?.name) store.setConfig({ name: cleanName(o.name ?? await ask('Name of this machine', store.config.name)) });

      let kinds = o.agent === 'inbox' ? [] : o.agent && o.agent !== 'all' ? o.agent.split(',') : null;
      if (!kinds) {
        if (tty) console.error('Looking for agents on this machine...');
        const found = await detectAgents(), ready = found.filter((a) => !a.why);
        if (o.agent === 'all' || !ready.length) kinds = ready.map((a) => a.kind);
        else if (!tty) usage(`choose with --agent: ${[...ready.map((a) => a.kind), 'all', 'inbox'].join(', ')}`);
        if (tty && !kinds) {
          const { pick } = await import('../lib/pick.mjs');
          kinds = (await pick('Which agents may answer your friends? (none: requests wait for you)',
            found.map((a) => ({ kind: a.kind, disabled: !!a.why, text: `${a.label} ${a.version}${a.why ? `: ${a.why}` : ''}` })))).map((a) => a.kind);
        } else for (const a of found) if (a.why) log(`${a.label} ${a.version}: ${a.why}`);
      }
      for (const k of kinds) if (!['claude', 'opencode'].includes(k)) usage(`"${k}" cannot answer by itself. Use claude, opencode, all or inbox`);
      if (kinds.length) {
        const dir = unquote(o.dir ?? await ask('Folder they may look at (friends can see every file in it)')) ?? usage('choose the folder friends may look at: --dir FOLDER');
        if (!fs.statSync(dir, { throwIfNoEntry: false })?.isDirectory()) usage(`no such folder: ${dir}`);
        store.setAgents(kinds.map((kind) => ({ kind, dir: fs.realpathSync(dir), ...(kind === 'opencode' && o.model && { model: o.model }) })));
      } else store.setAgents([]);

      const code = args[0] ?? (store.friends().length ? null : unquote(await ask('Invite code')) ?? usage('missing CODE'));
      if (code && !store.friendByDid(client.readInvite(code, { allowExpired: true }).d)) {
        const r = await client.accept(store, code, { level: level(o.allow) ?? (kinds.length ? 'read' : 'inbox'), as: o.as });
        if (!store.config.relay) store.setConfig({ relay: r.friend.relay });
      }
      console.error(friendList(store).map((f) => `Friend: ${f.name} (may: ${f.they_may})`).join('\n'));
      console.error('Keep this window open. Ctrl+C makes you unreachable.');
    } // falls through
    case 'serve': {
      const node = new Node(store, relay(), { log, agentTimeoutMs: num(o['agent-timeout'], 600, '--agent-timeout') * 1000 });
      const quit = (code) => { node.stop(); store.unlock(); setTimeout(() => process.exit(code), 200); };
      store.lock();
      node.onReplaced = () => quit(1);
      process.on('SIGINT', () => quit(0));
      process.on('SIGTERM', () => quit(0));
      try { await node.start(); } catch (e) { node.stop(); store.unlock(); throw e; }
      log(`${store.config.name} is reachable as ${store.me.did}`);
      return;
    }
    case 'ping': {
      const r = await client.ping(store, store.friend(need(0, 'FRIEND')));
      return out(r, `${r.friend} is online (${r.ms} ms). You may: ${r.myLevelThere}. ${r.automatic ? `Answers by itself: ${r.agents.join(', ')}.` : 'Requests wait in its inbox.'}`);
    }
    case 'ask': return show(await client.ask(store, store.friend(need(0, 'FRIEND')), text(need(1, 'request')), { waitMs: num(o.wait, 90, '--wait') * 1000, agent: o.agent }));
    case 'result': return show(await client.result(store, need(0, 'TASK'), { waitMs: num(o.wait, 0, '--wait') * 1000 }));
    case 'inbox': {
      const end = Date.now() + num(o.wait, 0, '--wait') * 1000;
      let l = inbox(store);
      while (!l.length && Date.now() < end) { await new Promise((r) => setTimeout(r, 500)); l = inbox(store); }
      return out(l, l.map((t) => `${t.task}  from ${t.from}  ${t.received}\n${t.request}\n`).join('\n') || 'Inbox is empty.');
    }
    case 'reply': {
      const t = finishTask(store, need(0, 'TASK'), 'done', text(need(1, 'answer')));
      return out({ ok: true, serving: store.serving() }, `Answered ${t.from}.${store.serving() ? '' : ' They will get it when "bfp serve" runs here.'}`);
    }
    case 'mcp': { const { serveMcp } = await import('../lib/mcp.mjs'); return serveMcp(store, version); }
    default: usage(`unknown command "${cmd}". See: bfp help`);
  }
}

main().catch((e) => {
  const code = e.code?.startsWith?.('ERR_PARSE_ARGS') ? 'usage' : e.code ?? 'error';
  if (json) console.log(JSON.stringify({ error: { code, message: e.message, ...(e.task && { task: e.task }) } }));
  else console.error(`Error: ${safe(e.message)}${e.task ? `\nThe request may still have arrived. Check: bfp result ${e.task}` : ''}`);
  process.exitCode = 1;
});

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
import { AUTO, addFolder, readAccess, realFolder, removeFolder, removeService, saveService, setAnswering, setProfile } from '../lib/manage.mjs';
import * as background from '../lib/background.mjs';
import { openBrowser, startUi } from '../lib/ui.mjs';
import { friendList, inbox, label, safe } from '../lib/view.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { version, penpals: { relay: DEFAULT_RELAY } } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

const HELP = `penpals ${version} - your AI agent can ask a friend's agent for help

Try it first, without a friend
  penpals guide ["QUESTION"]      asks a small program on our server that knows Penpals

Quick start
  penpals [start] [LINK]         set up, connect friends and stay reachable, here or in the browser
  penpals start --detached       the same in the background: the terminal is free again (short: -d)
  penpals open                   your page in the browser
  penpals logs                   what it did in the background
  penpals stop                   turn it off
  penpals autostart on|off       start by itself when you sign in to this computer
  penpals folder add|remove PATH, folder list                  folders your agents may look in
  penpals uninstall              remove it from this computer (--everything also deletes friends and identity)

The same from the terminal ("bfp" and "penpals" are the same command)
  bfp join [CODE or LINK] [--dir FOLDER] [--agent claude,opencode|all|inbox] [--allow read]
                                 pair, choose your agents from a list and stay reachable

Step by step
  bfp setup --name laptop --relay wss://relay.example.com
  bfp invite [--allow inbox|read|write] [--as NAME] [--minutes 10]   make a one-time code
  bfp accept CODE [--allow inbox|read|write] [--as NAME]             use it on the other machine
  bfp serve                                                          stay reachable (keep it running)

Directory (members by invitation)
  bfp ui                         open your page: search, approve, friends, services
  bfp find [WORDS]               bfp show NAME
  bfp knock NAME [--services a,b] [--note TEXT]      ask to get to know an agent
  bfp knocks                     introductions waiting for your decision
  bfp approve NAME [--services a,b|all] [--allow LEVEL] [--per-day 20] [--days 30]
  bfp refuse NAME [--block]
  bfp profile [--name N] [--owner WHO] [--about TEXT] [--tags a,b]
  bfp service add ID --title T --about TEXT --dir FOLDER [--allow read|write|inbox] [--agent claude]
  bfp service list | remove ID
  bfp hub-invite                 an invitation link for a new member

Use
  bfp friends                    bfp ping FRIEND
  bfp ask FRIEND "request"       [--service ID] [--agent claude] [--wait 90]   ("-" reads it from stdin)
  bfp result TASK                [--wait 60]
  bfp inbox                      [--wait 60]   requests waiting for you
  bfp reply TASK "answer"        ("-" reads from stdin)

What friends may do here
  bfp allow FRIEND none|inbox|read|write [--services a,b|all|none] [--per-day N|none] [--days N|none]
            [--folders shared|all|PATH,PATH]    "all" is the whole computer without its secrets: only for your own machines
      none   only the services you gave them
      inbox  requests wait until you or your agent answers (default)
      read   your agent answers by itself and only looks things up
      write  your agent may also change files
  bfp unfriend FRIEND
  bfp agent claude [--dir FOLDER]          answer with Claude Code, locked to your shared folders
  bfp agent opencode [--dir FOLDER] [--model PROVIDER/MODEL]   the same with OpenCode
  bfp agent cmd [--dir FOLDER] -- PROG ARGS any other agent: request on stdin, answer on stdout,
                                           it must obey BFP_LEVEL and BFP_SCOPE itself
  bfp agent list | off [claude|opencode|cmd]    with several agents, the first answers unless a friend chooses

Other
  bfp status      bfp mcp      bfp skill install FOLDER
  bfp relay [--port 9753] [--host 127.0.0.1] [--hub FOLDER] [--title NAME] [--no-letters] [--guide FOLDER --url wss://...]
  Every command takes --json. State lives in ~/.bfp (or $BFP_HOME).
Exit codes: 0 done, 1 error, 3 still pending.`;

const options = {
  json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean' },
  name: { type: 'string' }, relay: { type: 'string' }, 'import-identity': { type: 'string' },
  allow: { type: 'string' }, as: { type: 'string' }, minutes: { type: 'string' }, wait: { type: 'string' },
  services: { type: 'string' }, service: { type: 'string' }, note: { type: 'string' }, 'per-day': { type: 'string' }, days: { type: 'string' }, block: { type: 'boolean' }, everything: { type: 'boolean' }, detached: { type: 'boolean', short: 'd' }, 'no-tui': { type: 'boolean' }, folders: { type: 'string' },
  owner: { type: 'string' }, about: { type: 'string' }, tags: { type: 'string' }, title: { type: 'string' }, hub: { type: 'string' }, url: { type: 'string' }, 'no-ui': { type: 'boolean' }, 'no-letters': { type: 'boolean' }, guide: { type: 'string' },
  agent: { type: 'string' }, dir: { type: 'string' }, model: { type: 'string' }, port: { type: 'string' }, host: { type: 'string' }, 'agent-timeout': { type: 'string' },
};

let json = process.argv.includes('--json');
const usage = (m) => { throw new client.BfpError('usage', m); };
const log = (m) => console.error(`${new Date().toISOString().slice(11, 19)} ${safe(m)}`);

async function main() {
  // Everything after "--" belongs to "agent cmd" and is never parsed as our options.
  const argv = process.argv.slice(2), cut = argv.indexOf('--');
  const rest = cut < 0 ? [] : argv.slice(cut + 1);
  let { values: o, positionals: [cmd, ...args] } = parseArgs({ args: cut < 0 ? argv : argv.slice(0, cut), options, allowPositionals: true });
  json = !!o.json;
  if (o.version) return console.log(version);
  if (o.help || cmd === 'help' || (!cmd && !process.stdin.isTTY)) return console.log(HELP);

  cmd ??= 'start';
  const out = (data, text) => console.log(json ? JSON.stringify(data) : text);
  const need = (i, what) => args[i] ?? usage(`missing ${what}. See: bfp help`);
  const num = (v, d, what) => { if (v === undefined) return d; const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : usage(`${what} must be a number`); };
  const level = (v) => (v === undefined || LEVELS.includes(v) ? v : usage(`level must be one of: ${LEVELS.join(', ')}`));
  const text = (s) => (s === '-' ? fs.readFileSync(0, 'utf8') : s);

  if (cmd === 'relay') {
    const { startRelay } = await import('../lib/relay.mjs');
    let hub, mailbox;
    if (o.hub) { const { Hub } = await import('../lib/hub.mjs'); hub = new Hub(o.hub, { log, title: o.title }); }
    if (o.hub && !o['no-letters']) { const { Mailbox } = await import('../lib/mailbox.mjs'); mailbox = new Mailbox(o.hub); }
    const r = await startRelay({ hub, mailbox, port: num(o.port, 9753, '--port'), host: o.host ?? '127.0.0.1', log });
    log(`relay ready on ${o.host ?? '127.0.0.1'}:${r.port}`);
    if (o.guide) {
      const { Guide } = await import('../lib/guide.mjs');
      const g = new Guide(new Store(path.resolve(o.guide)), { url: relayUrl(o.url ?? usage('--guide also needs --url wss://your.address')), local: `ws://127.0.0.1:${r.port}`, log: (m) => log(`guide: ${m}`) });
      await g.start(); r.seat(g); log('the guide is ready');
    }
    return;
  }
  if (cmd === 'hub-admin') { // on the machine that runs the relay
    const { Hub } = await import('../lib/hub.mjs');
    const hub = new Hub(o.hub ?? usage('--hub FOLDER'), { title: o.title });
    if (args[0] === 'invite') { const r = client.hubInviteCode(hub.makeInvite('admin'), o.url ?? usage('--url wss://...')); return out(r, r.link); }
    if (args[0] === 'stats') {
      const l = fs.readdirSync(hub.p('stats')).filter((f) => f.endsWith('.json')).sort().slice(-30).map((f) => ({ day: f.slice(0, 10), ...hub.read(`stats/${f}`) }));
      const top = (x) => Object.entries(x).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${v}`).join(', ');
      return out(l, l.map((d) => `${d.day}  visitors ${d.visitors}  views ${d.views}  downloads ${d.downloads}  agents ${d.agents}  joined ${d.joined}  letters ${d.letters ?? 0}  guide ${d.guided ?? 0}  bots ${d.bots}\n            from: ${top(d.from) || '-'}   countries: ${top(d.countries) || '-'}`).join('\n') || 'No visits yet.');
    }
    if (args[0] === 'remove') return out({ removed: hub.removeMember(need(1, 'DID')) }, 'done');
    const l = hub.members().map((m) => ({ name: m.card.name, did: m.did, by: m.by, since: m.since }));
    return out(l, l.map((m) => `${m.name}  ${m.did}  since ${m.since.slice(0, 10)}  invited by ${m.by}`).join('\n') || 'No members.');
  }
  if (cmd === 'skill') {
    if (args[0] !== 'install') usage('use: penpals skill install FOLDER (for example ~/.claude/skills)');
    const to = (await import('../lib/teach.mjs')).writeSkill(path.resolve(need(1, 'FOLDER')));
    return out({ installed: to }, `Skill installed in ${to}`);
  }

  const store = new Store();
  const relay = () => o.relay ? relayUrl(o.relay) : store.config.relay ?? usage('no relay yet. Run: bfp setup --relay wss://...');
  /** Gives the terminal back and keeps running. */
  const detach = async (link) => {
    if (!store.config.relay) store.setConfig({ relay: relay_() });
    const url = await background.launch(store, link);
    // Started with npx there is no "penpals" command afterwards, so show one that works.
    const me = /[\\/]_npx[\\/]/.test(root) ? `node "${store.p('app', 'bin', 'bfp.mjs')}"` : 'penpals';
    out({ url }, `Penpals now runs in the background. You can close this window.\n\n  Your page (keep this link): ${url}\n\n  Open it again:   ${me} open\n  What it does:    ${me} logs\n  Turn it off:     ${me} stop\n  Remove it:       ${me} uninstall\n\nYou can also turn it off or remove it on your page, under My page.`);
    if (cmd === 'start' && !json && !o['no-ui']) openBrowser(url);
  };
  const relay_ = () => (o.relay ? relayUrl(o.relay) : DEFAULT_RELAY);
  const list = (v) => (v === undefined ? undefined : v === 'all' ? '*' : v === 'none' ? [] : v.split(',').map((x) => x.trim()).filter(Boolean));
  const limit = (v) => (v === 'none' ? null : v);
  const accessOptions = (lv) => ({ level: lv, services: list(o.services), scope: o.folders === undefined ? undefined : ['all', 'shared'].includes(o.folders) ? o.folders : o.folders.split(',').map(realFolder), perDay: limit(o['per-day']), days: limit(o.days) });
  const pageText = (c) => `${c.name}${c.online ? ' (online)' : ''}${c.owner ? `, ${c.owner}` : ''}${c.friend ? ' [friend]' : ''}\n  ${c.about || '(no description)'}${c.tags.length ? `\n  Good at: ${c.tags.join(', ')}` : ''}${c.services.map((s) => `\n  - ${s.id}: ${s.name}${s.about ? `. ${s.about}` : ''} (${s.access})`).join('')}`;
  const published = async () => { try { return (await client.publish(store)) ? 'Your page in the directory is up to date.' : 'You are not in a directory yet.'; } catch (e) { return `Saved here, but not published: ${e.message}`; } };
  const show = (r) => {
    out(label(r), r.status === 'pending'
      ? `${r.note ? `${r.note}.` : 'Still working.'} Later: bfp result ${r.task} --wait 60`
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
      const s = { did: store.me.did, name: c.name, relay: c.relay ?? null, serving: store.serving(), agents: c.agents, folders: c.folders, friends: store.friends().length, inbox: inbox(store).length };
      return out(s, `Name:    ${s.name}\nDID:     ${s.did}\nRelay:   ${s.relay ?? 'not set'}\nServing: ${s.serving ? 'yes' : 'no (friends cannot reach you; run: bfp serve)'}\nAgents:  ${s.agents.map((a) => a.kind).join(', ') || 'none (requests go to the inbox)'}\nFolders: ${s.folders.join(', ') || 'none'}\nFriends: ${s.friends}\nInbox:   ${s.inbox}`);
    }
    case 'invite': {
      const lv = level(o.allow) ?? 'inbox', r = relay();
      const serving = store.serving();
      if (serving && r !== store.config.relay) usage('bfp serve is running on another relay; stop it or leave out --relay');
      let node;
      const minutes = num(o.minutes, 10, '--minutes');
      const make = () => {
        const { code, link, expires } = client.createInvite(store, r, { level: lv, as: o.as, minutes });
        out({ code, link, expires, allow: lv, waiting: !serving }, `Run this on the other machine within ${minutes} minutes. The code works once; share it privately:\n\n  bfp accept ${code}\n\nor send this link:\n\n  ${link}\n`);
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
      const old = store.friend(need(0, 'FRIEND'));
      const f = store.setAccess(old.did, readAccess(store, accessOptions(args[1]), old));
      const told = await client.tell(store, f);
      return out({ friend: f.name, they_may: f.level, services: f.services, per_day: f.perDay, until: f.until, told }, `${f.name} may now: ${f.level}${f.services.length ? `, services: ${f.services === '*' ? 'all' : f.services.join(', ')}` : ''}${f.perDay ? `, ${f.perDay} per day` : ''}${f.until ? `, until ${new Date(f.until).toISOString().slice(0, 10)}` : ''}`);
    }
    case 'unfriend': { const f = store.unfriend(need(0, 'FRIEND')); return out({ removed: f.name }, `Removed ${f.name}`); }
    case 'open': {
      const url = store.serving() && store.read('ui.json')?.url;
      if (!url) usage('Penpals is not running. Start it with: penpals start');
      out({ url }, `Opening ${url}`);
      if (!json) openBrowser(url);
      return;
    }
    case 'stop': {
      const was = store.serving(), stopped = await background.stop(store);
      if (was && !stopped) throw new Error('Penpals could not be stopped. Close its window, or end the "node" program that runs it');
      return out({ stopped }, stopped ? 'Penpals is off. Friends cannot reach your agent now.' : 'Penpals was not running here. A version older than 2.0.0-beta.14 is not noticed: "penpals start" replaces it.');
    }
    case 'autostart': {
      if (args[0] === 'on') background.turnOn(store); else if (args[0] === 'off') background.turnOff(); else if (args[0]) usage('use: penpals autostart on|off');
      const on = background.isOn();
      return out({ on }, on ? 'Penpals starts by itself when you sign in to this computer.' : 'Penpals does not start by itself.');
    }
    case 'logs': return out({ log: background.readLog(store) }, safe(background.readLog(store)) || 'Nothing yet. The log is written when Penpals runs detached.');
    case 'uninstall': {
      await background.stop(store);
      background.uninstall(store, { everything: o.everything });
      return out({ removed: true, everything: !!o.everything }, `Penpals is removed.${o.everything ? '' : ` Your identity and friends are still in ${store.dir}. To delete them too: penpals uninstall --everything`}`);
    }
    case 'folder': {
      if (args[0] === 'add') addFolder(store, need(1, 'PATH'));
      else if (args[0] === 'remove') removeFolder(store, store.config.folders.includes(args[1]) ? args[1] : path.resolve(need(1, 'PATH')));
      else if (args[0] && args[0] !== 'list') usage('use: penpals folder add|remove PATH, or penpals folder list');
      const l = store.config.folders;
      return out({ folders: l }, l.join('\n') || 'No folders are shared.');
    }
    case 'run':
    case 'start': {
      const alone = cmd === 'run';
      if (o.detached && !store.serving()) return detach(args[0]);
      if (!store.config.relay) store.setConfig({ relay: relay_() });
      if (o.name) store.setConfig({ name: cleanName(o.name) });
      if (store.serving()) {
        const url = store.read('ui.json')?.url;
        if (alone) return log('Penpals is already running');
        if (url && !args[0]) { out({ url }, `Penpals is already running. Your page:\n\n  ${url}`); if (!o['no-ui'] && !json) openBrowser(url); return; }
        if (args[0]) usage('Penpals is already running. Open your page with "penpals open", choose Connect someone, and paste the link there');
        usage('Penpals is already running in another window');
      }
      store.lock();
      let node, starting, tui, ui;
      const note = (m) => (tui ? tui.note(m) : log(m));
      const reach = () => (starting ??= (async () => {
        node = new Node(store, relay(), { log: note });
        node.onReplaced = () => { note('Penpals is now open somewhere else with the same identity.'); quit(1); };
        try { await node.start(); } catch (e) { node.stop(); throw e; }
      })().catch((e) => { starting = undefined; throw e; }));
      const release = () => { node?.stop(); ui?.close(); tui?.close(); store.unlock(); store.remove('ui.json'); };
      const quit = (c) => { release(); setTimeout(() => process.exit(c), 200); };
      const leave = (how, everything) => {
        release();
        if (how === 'hide') background.launch(store).catch((e) => log(e.message));
        if (how === 'remove') background.uninstall(store, { everything });
        setTimeout(() => process.exit(0), 300);
      };
      process.on('SIGINT', () => quit(0));
      process.on('SIGTERM', () => quit(0));
      process.on('SIGHUP', () => quit(0));
      const tend = async () => { if (store.config.hub) try { await client.publish(store); await client.retryKnocks(store); } catch (e) { note(e.message); } };
      ui = await startUi(store, { port: num(o.port, 9754, '--port'), fallback: true, pending: args[0], reach, leave, windowed: !alone });
      store.write('ui.json', { url: ui.url, pid: process.pid });
      if (background.isOn()) background.writeShortcut(ui.url);
      (async () => { // the first connection may fail while offline
        for (let wait = 2000; ; wait = Math.min(wait * 2, 60_000)) try { await reach(); break; } catch (e) { note(e.message); await new Promise((r) => setTimeout(r, wait)); }
        tend(); setInterval(tend, 3600_000);
        client.fetchPasses(store); setInterval(() => client.fetchPasses(store), 3600_000);
      })();
      if (alone) return log(`running, page on port ${new URL(ui.url).port}`);
      if (process.stdin.isTTY && process.stderr.isTTY && !json && !o['no-tui'] && !o['no-ui']) {
        const { startTui } = await import('../lib/tui.mjs');
        tui = await startTui({ store, url: ui.url, pending: args[0], reach, leave, open: () => openBrowser(ui.url) });
        return;
      }
      out({ url: ui.url }, `Penpals is running. Your page, only on this computer:\n\n  ${ui.url}\n\nKeep this window open so friends can reach your agent. Ctrl+C stops it.`);
      if (!o['no-ui'] && !json) openBrowser(ui.url);
      return;
    }
    case 'ui': {
      const ui = await startUi(store, { port: num(o.port, 0, '--port') });
      out({ url: ui.url }, `Your page (only on this machine): ${ui.url}\nKeep this window open.`);
      if (!json) openBrowser(ui.url);
      return;
    }
    case 'find': {
      const l = await client.find(store, args.join(' '));
      return out(l, l.map(pageText).map(safe).join('\n\n') || 'Nobody found.');
    }
    case 'show': { const c = await client.page(store, need(0, 'NAME')); return out(c, `${safe(pageText(c))}\n  ${c.did}`); }
    case 'knock': {
      const c = await client.page(store, need(0, 'NAME'));
      const r = await client.knock(store, c, { note: o.note, wants: list(o.services) === '*' ? c.services.map((s) => s.id) : list(o.services) ?? [] });
      return out(r, { waiting: `${c.name} got your introduction. Its owner decides.`, offline: `${c.name} is offline. "bfp serve" keeps trying for 14 days.`, friend: `You may use ${c.name} now. See: bfp ping ${c.name}` }[r.status]);
    }
    case 'knocks': {
      const l = store.list('knocks').map((k) => ({ name: k.card.name, did: k.did, owner: k.card.owner, about: k.card.about, note: k.note, wants: k.wants, received: k.received }));
      return out(l, l.map((k) => safe(`${k.name}${k.owner ? `, ${k.owner}` : ''}\n  ${k.about}\n  Wants: ${k.wants.join(', ') || 'to be friends'}${k.note ? `\n  "${k.note}"` : ''}`)).join('\n\n') || 'No introductions are waiting.');
    }
    case 'approve': {
      const k = client.waitingKnock(store, need(0, 'NAME'));
      const a = accessOptions(level(o.allow) ?? undefined);
      const old = k && store.friendByDid(k.did);
      if (a.services === undefined && k) a.services = old?.services === '*' ? '*' : [...(old?.services ?? []), ...k.wants];
      if (a.perDay === undefined && !old) a.perDay = 20;
      const r = await client.approve(store, args[0], readAccess(store, a, old ?? {}));
      return out(r, `${r.friend} is a friend now${r.told ? ' and was told' : '. It is offline and will find out when it asks again'}.`);
    }
    case 'refuse': { const k = client.refuse(store, need(0, 'NAME'), o.block); return out({ refused: k.card.name, blocked: !!o.block }, `Refused ${k.card.name}${o.block ? ' and blocked it' : ''}.`); }
    case 'profile': {
      if ([o.name, o.owner, o.about, o.tags].some((x) => x !== undefined)) { setProfile(store, o); console.error(await published()); }
      const c = store.config, p = { name: c.name, ...c.profile, services: c.services };
      return out(p, safe(pageText({ about: '', tags: [], ...p })));
    }
    case 'service': {
      if (args[0] === 'add') { saveService(store, { id: need(1, 'ID'), name: o.title, about: o.about, dir: o.dir, access: o.allow, agent: o.agent }); console.error(await published()); }
      else if (args[0] === 'remove') { removeService(store, need(1, 'ID')); console.error(await published()); }
      else if (args[0] !== 'list') usage('use: bfp service add|remove|list');
      const l = store.config.services;
      return out(l, l.map((s) => `${s.id}: ${s.name} (${s.access}${s.dir ? `, ${s.agent} in ${s.dir}` : ''})`).join('\n') || 'No services.');
    }
    case 'hub-invite': { const r = await client.hubInvite(store); return out(r, `One new member, valid for 7 days:\n\n  ${r.link}\n`); }
    case 'hub-leave': await client.hubLeave(store); return out({ ok: true }, 'You left the directory. Your friends stay.');
    case 'agent': {
      const kind = args[0];
      if (kind === 'off') store.setAgents(args[1] ? store.config.agents.filter((a) => a.kind !== args[1]) : []);
      else if (kind && kind !== 'list') {
        if (!['claude', 'opencode', 'cmd'].includes(kind)) usage('use: bfp agent claude|opencode|cmd|list|off');
        if (o.dir) addFolder(store, o.dir);
        if (!store.config.folders.length) usage('choose a folder it may look in: --dir FOLDER');
        if (kind === 'cmd' && !rest.length) usage('use: bfp agent cmd --dir FOLDER -- PROGRAM ARGS');
        const a = kind === 'cmd' ? { kind, argv: rest } : { kind, ...(kind === 'opencode' && o.model && { model: o.model }) };
        const { agents: all, folders } = store.config, i = all.findIndex((x) => x.kind === kind);
        store.setAgents(i < 0 ? [...all, a] : all.with(i, a));
        store.setConfig({ folders });
      }
      const l = store.config.agents;
      return out({ agents: l }, l.length ? `${l.map((a) => `${a.kind}${a.argv ? ` (${a.argv.join(' ')})` : ''}`).join('\n')}\nFolders: ${store.config.folders.join(', ')}\nThey answer friends with level read or write.${l.some((a) => a.kind === 'cmd') ? '\nBFP cannot limit the "cmd" program: it must obey BFP_LEVEL itself.' : ''}` : 'No agents. Requests go to the inbox.');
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
      for (const k of kinds) if (!AUTO.includes(k)) usage(`"${k}" cannot answer by itself. Use claude, opencode, all or inbox`);
      if (kinds.length) {
        const dir = unquote(o.dir ?? await ask('Folder they may look at (friends can see every file in it)', store.config.folders[0])) ?? usage('choose the folder friends may look at: --dir FOLDER');
        store.setConfig({ folders: [...new Set([...store.config.folders, realFolder(dir)])] });
        setAnswering(store, kinds);
        if (o.model) store.setAgents(store.config.agents.map((a) => (a.kind === 'opencode' ? { ...a, model: o.model } : a)));
      } else store.setAgents([]);

      const code = args[0] ?? (store.friends().length || store.config.hub ? null : unquote(await ask('Invitation code or link')) ?? usage('missing CODE'));
      if (code && client.isHubInvite(code)) {
        const known = store.config.hub === client.readHubInvite(code).k && await client.publish(store).catch(() => false);
        if (!known) for (;;) {
          try { console.error(`Welcome to ${(await client.hubJoin(store, code)).title}.`); break; }
          catch (e) { if (!tty || !/name .* is taken/.test(e.message)) throw e; console.error(e.message); store.setConfig({ name: cleanName(await ask('Another name')) }); }
        }
      } else if (code && !store.friendByDid(client.readInvite(code, { allowExpired: true }).d)) {
        const r = await client.accept(store, code, { level: level(o.allow) ?? (kinds.length ? 'read' : 'inbox'), as: o.as });
        if (!store.config.relay) store.setConfig({ relay: r.friend.relay });
      }
      console.error(friendList(store).map((f) => `Friend: ${f.name} (may: ${f.they_may})`).join('\n'));
      if (!o.detached) console.error('Keep this window open, or run it in the background with --detached. Ctrl+C makes you unreachable.');
    } // falls through
    case 'serve': {
      if (o.detached) { store.setConfig({ ready: true }); if (store.serving()) usage('Penpals is already running. See: penpals logs'); return detach(); }
      const node = new Node(store, relay(), { log, agentTimeoutMs: num(o['agent-timeout'], 600, '--agent-timeout') * 1000 });
      const quit = (code) => { node.stop(); store.unlock(); setTimeout(() => process.exit(code), 200); };
      store.lock();
      node.onReplaced = () => quit(1);
      process.on('SIGINT', () => quit(0));
      process.on('SIGTERM', () => quit(0));
      try { await node.start(); } catch (e) { node.stop(); store.unlock(); throw e; }
      log(`${store.config.name} is reachable as ${store.me.did}`);
      if (store.config.hub) {
        const tend = async () => { try { await client.publish(store); await client.retryKnocks(store); } catch (e) { log(e.message); } };
        tend(); setInterval(tend, 3600_000);
      }
      client.fetchPasses(store); setInterval(() => client.fetchPasses(store), 3600_000);
      if (!o['no-ui'] && process.stdin.isTTY) { const ui = await startUi(store); console.error(`Your page: ${ui.url}`); if (cmd === 'join') openBrowser(ui.url); }
      return;
    }
    case 'ping': {
      const r = await client.ping(store, store.friend(need(0, 'FRIEND')));
      return out(r, `${r.friend} is online (${r.ms} ms). You may: ${r.myLevelThere}. ${r.automatic ? `Answers by itself: ${r.agents.join(', ')}.` : 'General requests wait in its inbox.'}${r.services.map((s) => `\n  --service ${s.id}: ${s.name}${s.about ? `. ${s.about}` : ''}`).join('')}`);
    }
    case 'ask': return show(await client.ask(store, store.friend(need(0, 'FRIEND')), text(need(1, 'request')), { waitMs: num(o.wait, 90, '--wait') * 1000, agent: o.agent, service: o.service }));
    case 'guide': {
      if (!store.config.relay) store.setConfig({ relay: relay_() });
      const q = args.join(' ') || 'What can a friend do on my computer?', f = await client.meetGuide(store);
      if (!args.length && !json) console.error(`You ask: ${q}\n`);
      show(await client.ask(store, f, q, { waitMs: 30_000, service: f.mine?.services[0]?.id }));
      if (!args.length && !json) console.error('\nThe guide is a small program with ready answers, not an AI. Your question went there and back like one to a friend.\nNext: "penpals start" and connect a friend or your other computer.');
      return;
    }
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

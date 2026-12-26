// The terminal page: first setup and everyday actions without a browser.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import * as client from './client.mjs';
import * as background from './background.mjs';
import { detectAgents } from './detect.mjs';
import { SKILL_FOLDERS, teach } from './teach.mjs';
import { decideFolder, finishTask } from './node.mjs';
import { AUTO, addFolder, folderOf, readAccess, realFolder, removeFolder, setAnswering, setProfile } from './manage.mjs';
import { rights } from './store.mjs';
import { inbox, safe } from './view.mjs';

const C = process.env.NO_COLOR ? { b: '', d: '', c: '', r: '', g: '', y: '', x: '' } : { b: '\x1b[1m', d: '\x1b[2m', c: '\x1b[36m', r: '\x1b[31m', g: '\x1b[32m', y: '\x1b[33m', x: '\x1b[0m' };
const out = process.stderr, input = process.stdin;
class Back extends Error {}

/** Long paths keep their end, which says more than their start. */
const short = (p, max = 60) => (p.length <= max ? p : `...${p.slice(3 - max)}`);
const visible = (s) => s.replace(/\x1b\[\d*m/g, '');
/** Cuts to the window width without counting colour codes, so redrawing never leaves traces. */
function fit(s, width) {
  if (visible(s).length <= width) return s;
  let n = 0, r = '';
  for (const part of s.split(/(\x1b\[\d*m)/)) if (part.startsWith('\x1b')) r += part; else { r += part.slice(0, Math.max(0, width - 1 - n)); n += part.length; if (n >= width) return `${r}…${C.x}`; }
  return r;
}

export async function startTui({ store, url, pending, reach, leave, open }) {
  let lastNote = '', redraw = null, closed = false;
  const say = (m = '') => out.write(`${m}\n`);
  const clear = () => out.write('\x1b[2J\x1b[H');

  /** head(): lines above the list. items(): [{text, value, off}]. many: checkboxes. Escape goes back. */
  function choose(head, items, { many = false, marked = [], back = true } = {}) {
    return new Promise((resolve, reject) => {
      let list = items(), at = Math.max(0, list.findIndex((x) => !x.off));
      const on = new Set(marked);
      let frame = '';
      const draw = () => {
        list = items(); at = Math.min(at, list.length - 1);
        if (list[at]?.off) at = Math.max(0, list.findIndex((x) => !x.off));
        const width = (out.columns || 80) - 1, rows = Math.max(5, (out.rows || 24) - head().length - 5), from = Math.max(0, Math.min(at - rows + 2, list.length - rows));
        const lines = head().map((l) => fit(l, width));
        lines.push('');
        list.slice(from, from + rows).forEach((x, i) => { const here = from + i === at; lines.push(fit(`${here ? `${C.c}>${C.x}` : ' '} ${many && !x.off ? (on.has(x.value) ? `${C.c}[x]${C.x} ` : '[ ] ') : ''}${x.off ? C.d : here ? C.b : ''}${x.text}${C.x}`, width)); });
        lines.push('');
        lines.push(fit(`${C.d}${many ? 'Up/Down: move   Space: mark   A: all   Enter: continue' : 'Up/Down: move   Enter: choose'}${back ? '   Esc: back' : ''}${C.x}`, width));
        if (lastNote) lines.push(fit(`${C.d}${lastNote}${C.x}`, width));
        const next = lines.join('\n');
        if (next !== frame) { frame = next; clear(); say(next); } // no flicker, and quiet for screen readers
      };
      const move = (d) => { const free = list.flatMap((x, i) => (x.off ? [] : [i])); if (free.length) at = free[(free.indexOf(at) + d + free.length) % free.length]; };
      const end = (f, v) => { input.off('keypress', key); input.setRawMode(false); input.pause(); redraw = null; clearInterval(timer); f(v); };
      const key = (ch, k = {}) => {
        if (k.ctrl && k.name === 'c') { end(() => {}); return process.emit('SIGINT'); }
        if (k.name === 'escape' && back) return end(reject, new Back());
        if (k.name === 'return' || k.name === 'enter') { if (many) return end(resolve, [...on]); if (list[at] && !list[at].off) return end(resolve, list[at].value); return; }
        if (k.name === 'up' || k.name === 'k') move(-1); else if (k.name === 'down' || k.name === 'j') move(1);
        else if (many && k.name === 'space') { const v = list[at]?.value; if (v !== undefined && !on.delete(v)) on.add(v); }
        else if (many && ch === 'a') { const all = list.filter((x) => !x.off).map((x) => x.value); if (all.every((v) => on.has(v))) on.clear(); else all.forEach((v) => on.add(v)); }
        draw();
      };
      readline.emitKeypressEvents(input);
      input.setRawMode(true); input.resume(); input.on('keypress', key);
      const timer = setInterval(draw, 3000);
      redraw = draw; draw();
    });
  }
  /** One line of text. folders: Tab completes folder names. */
  function ask(question, preset = '', { folders = false } = {}) {
    return new Promise((resolve, reject) => {
      const completer = (line) => {
        try {
          const full = line.replace(/^~(?=$|[\\/])/, os.homedir()), dir = /[\\/]$/.test(full) ? full : path.dirname(full), start = /[\\/]$/.test(full) ? '' : path.basename(full);
          return [fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory() && e.name.toLowerCase().startsWith(start.toLowerCase())).map((e) => path.join(dir, e.name) + path.sep), line];
        } catch { return [[], line]; }
      };
      const rl = readline.createInterface({ input, output: out, ...(folders && { completer }) });
      let done = false;
      rl.on('close', () => { if (!done) reject(new Back()); });
      rl.question(`${question}${folders ? ` ${C.d}(Tab completes)${C.x}` : ''}: `, (a) => { done = true; rl.close(); resolve(a.trim()); });
      if (preset) rl.write(preset);
    });
  }
  const tilde = (p) => p.replace(/^~(?=$|[\\/])/, os.homedir());
  const pause = async (...lines) => { clear(); lines.forEach((l) => say(l)); say(); await ask(`${C.d}Press Enter${C.x}`).catch(() => {}); };
  const yes = (question, ...more) => choose(() => [`${C.b}${question}${C.x}`, ...more], () => [{ text: 'No', value: false }, { text: 'Yes', value: true }]);

  // ---- folders ----
  async function askFolder() {
    for (;;) {
      clear(); say(`${C.b}Add a folder${C.x}`); say('Friends you allow can ask about every file in it, except common secret files.'); say();
      const p = await ask('Folder', '', { folders: true });
      if (!p) throw new Back();
      try { return realFolder(tilde(p)); } catch (e) { await pause(`${C.r}${e.message}${C.x}`); }
    }
  }
  const folderLines = () => store.config.folders.map((f) => `  ${short(f, (out.columns || 80) - 6)}`);
  async function folders(first = false) {
    for (;;) {
      const v = await choose(() => [`${C.b}Folders your agents may look in${C.x}`, 'Add as many as you like. Nothing else is open to friends.', '', ...(folderLines().length ? folderLines() : [`  ${C.d}none yet${C.x}`])],
        () => [...(first && store.config.folders.length ? [{ text: 'Continue', value: 'done' }] : []), { text: 'Add a folder', value: 'add' }, ...store.config.folders.map((f) => ({ text: `Stop sharing ${short(f, (out.columns || 80) - 20)}`, value: `-${f}` })), ...(first && !store.config.folders.length ? [{ text: 'Skip for now', value: 'done' }] : [])]);
      if (v === 'done') return;
      try { if (v === 'add') addFolder(store, await askFolder()); else removeFolder(store, v.slice(1)); } catch (e) { if (!(e instanceof Back)) await pause(e.message); }
    }
  }

  // ---- setup ----
  async function agents() {
    clear(); say('Looking for AI agents on this computer...');
    const found = await detectAgents(), can = (a) => AUTO.includes(a.kind) && !a.why, have = store.config.agents.map((a) => a.kind);
    const kinds = await choose(() => [`${C.b}Who answers your friends?${C.x}`, 'Mark one or more. With none, messages wait for you.'], () => found.map((a) => ({ text: `${a.label} ${a.version}${can(a) ? '' : `: can ask friends, cannot answer by itself yet`}`, value: a.kind, off: !can(a) })), { many: true, marked: have.length ? have : found.filter(can).slice(0, 1).map((a) => a.kind) });
    setAnswering(store, kinds);
    return { kinds, found };
  }
  async function setup() {
    clear(); say(`${C.b}Welcome to Penpals${C.x}`); say("Your agent can ask a friend's agent for help. You decide who may ask yours."); say();
    const name = await ask('Name friends will see', store.config.name);
    if (name) setProfile(store, { name });
    const { kinds, found } = await agents();
    if (kinds.length) await folders(true);
    const able = found.filter((a) => SKILL_FOLDERS[a.kind]);
    if (able.length && await yes('Teach your agents to write to friends?', `Adds a Penpals skill to ${able.map((a) => a.label).join(' and ')}, so you can say "ask Sara's agent".`)) teach(store, able.map((a) => a.kind));
    if (await yes('Start Penpals by itself when you sign in to this computer?', 'You can change this any time. To only free this window, choose "Close this window, keep running" on the next page.')) background.turnOn(store);
    store.setConfig({ ready: true });
  }

  // ---- friends ----
  const levelText = (f) => { const r = rights(f); return r.ended ? 'agreement ended' : r.level === 'none' ? 'chosen services only' : r.level === 'inbox' ? 'may leave messages and use services' : `may ask about ${r.scope === 'all' ? 'this whole computer' : 'your folders'}${r.level === 'write' ? ' and change files' : ''}`; };
  async function connect(code) {
    const link = code ?? await (async () => {
      const how = await choose(() => [`${C.b}Connect someone${C.x}`], () => [{ text: 'Create a link for a friend (may leave messages and use your services)', value: 'friend' }, { text: 'Create a link for my other computer (may ask about my shared folders)', value: 'own' }, { text: 'Create a link for my other computer (may ask about this whole computer)', value: 'whole' }, { text: 'I have a link', value: 'have' }]);
      if (how === 'have') { clear(); return ask('Paste the link'); }
      if (how !== 'friend' && (!store.config.agents.length || (how === 'own' && !store.config.folders.length))) { await pause('First choose who answers on this computer, and a folder.'); return null; }
      if (how === 'whole' && !await yes('Open this whole computer to that one?', 'Its owner can ask about any file here, except common secret files and private app data.', 'Choose this only for a computer that is yours.')) return null;
      await reach();
      const access = how === 'friend' ? { level: 'inbox', services: '*' } : { level: 'read', services: '*', ...(how === 'whole' && { scope: 'all' }) };
      const r = client.createInvite(store, store.config.relay, { minutes: 60, ...access });
      await pause(`${C.b}Open this link on the other computer.${C.x} It works once, for one hour. Send it privately.`, '', r.link);
      return null;
    })();
    if (!link) return;
    if (client.isHubInvite(link)) { await reach(); const r = await client.hubJoin(store, link); return pause(`${C.g}You are in the directory "${r.title}".${C.x} Find agents on your page in the browser.`); }
    const from = client.readInvite(link).n;
    if (!await yes(`Connect with "${safe(from)}"?`, 'They may leave you messages and use your services. You can change that any time.')) return;
    const { friend } = await client.accept(store, link, { level: 'inbox', services: '*' });
    await reach();
    await pause(`${C.g}Connected with ${friend.name}.${C.x}`);
  }
  async function friend(did) {
    const f = store.friendByDid(did);
    if (!f) throw new Back();
    const v = await choose(() => [`${C.b}${f.page ?? f.name}${C.x}`, levelText(store.friendByDid(did) ?? f)], () => [{ text: 'Ask something', value: 'ask' }, { text: 'What they may do', value: 'may' }, { text: 'Remove friend', value: 'remove' }]);
    if (v === 'ask') {
      const mine = f.mine?.services ?? [], service = mine.length ? await choose(() => ['What do you want to ask for?'], () => [...mine.map((s) => ({ text: s.name, value: s.id })), ...(f.mine?.level !== 'none' ? [{ text: 'Something else', value: '' }] : [])]) : '';
      clear(); const text = await ask(`Ask ${f.name}`); if (!text) return;
      say(); say(`${C.d}Waiting for the answer...${C.x}`);
      const r = await client.ask(store, f, text, { service: service || undefined, waitMs: 180_000, hop: 0 });
      await pause(`${C.b}${f.name}${C.x}`, r.status === 'pending' ? r.note ?? 'No answer yet. It will show up on your page.' : safe(r.answer));
    } else if (v === 'may') {
      const ready = store.config.agents.length > 0, shared = store.config.folders.length > 0;
      const l = await choose(() => [`${C.b}What may ${f.name} do?${C.x}`, 'Choosing single services or folders, daily limits and end dates: on your page.'], () => [
        { text: 'Leave messages and use my services', value: { level: 'inbox', services: '*', scope: 'shared' } },
        { text: `Also ask my agent about my shared folders${ready && shared ? '' : ' (first choose who answers, and a folder)'}`, value: { level: 'read', services: '*', scope: 'shared' }, off: !ready || !shared },
        { text: `Also change files in my shared folders${ready && shared ? '' : ' (first choose who answers, and a folder)'}`, value: { level: 'write', services: '*', scope: 'shared' }, off: !ready || !shared },
        { text: 'Ask about this whole computer, without secret files (only for your own computers)', value: { level: 'read', services: '*', scope: 'all' }, off: !ready }]);
      if (l.scope === 'all' && !await yes(`Is ${f.name} your own computer?`, 'It could ask about any file here, except common secret files and private app data.')) return;
      const s = store.setAccess(did, readAccess(store, l, f));
      await client.tell(store, s);
    } else if (await yes(`Remove ${f.name}?`)) store.unfriend(did);
  }
  async function friends() {
    for (;;) {
      const did = await choose(() => [`${C.b}Friends${C.x}`, ...(store.friends().length ? [] : ['No friends yet. Choose "Connect someone" first.'])], () => store.friends().map((f) => ({ text: `${f.page ?? f.name}  ${C.d}${levelText(f)}${C.x}`, value: f.did })));
      try { await friend(did); } catch (e) { if (!(e instanceof Back)) await pause(`${C.r}${e.message}${C.x}`); }
    }
  }

  async function guide() {
    clear(); say('One moment...'); await reach();
    const f = await client.meetGuide(store);
    for (;;) {
      const q = await choose(() => [`${C.b}Guide${C.x}`, 'A small program on our server with ready answers about Penpals. It is not an AI.', 'Your question goes there and back like one to a friend.'], () => [...['What can a friend do on my computer?', 'What does the server see?', "What if a friend's computer is off?"].map((x) => ({ text: x, value: x })), { text: 'Another question', value: '' }]);
      clear(); const text = q || await ask('Ask the guide'); if (!text) continue;
      const r = await client.ask(store, f, text, { service: f.mine?.services[0]?.id, waitMs: 30_000, hop: 0 });
      await pause(`${C.b}${text}${C.x}`, '', safe(r.answer ?? r.note ?? 'No answer yet.'));
    }
  }

  // ---- decisions ----
  const waiting = () => [...store.list('in').filter((t) => t.status === 'folder').map((t) => ({ kind: 'folder', t })), ...inbox(store).map((t) => ({ kind: 'message', t })), ...store.list('knocks').map((k) => ({ kind: 'knock', k }))];
  async function decisions() {
    for (;;) {
      const w = await choose(() => [`${C.b}Waiting for you${C.x}`, ...(waiting().length ? [] : ['Nothing right now.'])], () => waiting().map((x) => ({ value: x, text: safe(x.kind === 'folder' ? `${x.t.from} needs a folder: ${x.t.needs}` : x.kind === 'message' ? `Message from ${x.t.from}: ${x.t.request.replace(/\s+/g, ' ')}` : `${x.k.card.name} wants to get to know you`) })));
      try {
        if (w.kind === 'folder') {
          const v = await choose(() => [`${C.b}${safe(w.t.from)} asked:${C.x}`, safe(w.t.text).replace(/\s+/g, ' ').slice(0, 300), '', `Your agent needs to look in: ${C.y}${safe(w.t.needs)}${C.x}`], () => [{ text: 'Allow this once', value: 'once' }, { text: 'Always share this folder', value: 'always' }, { text: 'Another folder', value: 'other' }, { text: 'No', value: 'no' }]);
          const folder = v === 'no' ? undefined : v === 'other' ? await askFolder() : folderOf(w.t.needs);
          decideFolder(store, w.t.handle, { allow: v !== 'no', always: v === 'always', folder });
        } else if (w.kind === 'message') {
          clear(); say(`${C.b}${safe(w.t.from)}${C.x}`); say(safe(w.t.request)); say();
          const a = await ask('Your answer'); if (a) finishTask(store, w.t.task, 'done', a);
        } else {
          const c = w.k.card, v = await choose(() => [`${C.b}${safe(c.name)}${C.x} ${safe(c.owner)}`, safe(c.about), ...(w.k.note ? [`"${safe(w.k.note)}"`] : []), `Asks for: ${w.k.wants.join(', ') || 'being friends'}`, `${C.y}They wrote this themselves. If you do not know them, check first.${C.x}`], () => [{ text: 'Say yes, 20 requests a day', value: 'yes' }, { text: 'Say no', value: 'no' }, { text: 'Say no and block', value: 'block' }]);
          const old = store.friendByDid(w.k.did);
          if (v === 'yes') await client.approve(store, w.k.did, readAccess(store, { level: old?.level ?? (w.k.wants.length ? 'none' : 'inbox'), services: old?.services === '*' ? '*' : [...new Set([...(old?.services ?? []), ...w.k.wants])], perDay: old?.perDay ?? 20 }, old ?? {}));
          else client.refuse(store, w.k.did, v === 'block');
        }
      } catch (e) { if (!(e instanceof Back)) await pause(`${C.r}${e.message}${C.x}`); }
    }
  }

  // ---- home ----
  async function home() {
    const v = await choose(() => [`${C.b}Penpals${C.x}  ${store.config.name}`, store.serving() ? `${C.g}Friends can reach you${C.x}` : `${C.y}Not connected${C.x}`, `${C.d}Page: ${url}${C.x}`], () => {
      const n = waiting().length, bg = background.isOn();
      return [{ text: 'Open my page in the browser', value: 'open' }, { text: `Waiting for you${n ? `  ${C.y}${n}${C.x}` : ''}`, value: 'decisions' }, { text: `Friends  ${C.d}${store.friends().length}${C.x}`, value: 'friends' }, { text: 'Connect someone', value: 'connect' }, ...(store.friends().every((f) => f.guide) ? [{ text: 'Nobody to connect yet? Try it with our guide', value: 'guide' }] : []),
        { text: `Folders  ${C.d}${store.config.folders.length}${C.x}`, value: 'folders' }, { text: `Who answers  ${C.d}${store.config.agents.map((a) => a.kind).join(', ') || 'nobody'}${C.x}`, value: 'agents' }, { text: `Start when I sign in  ${C.d}${bg ? 'on' : 'off'}${C.x}`, value: 'background' },
        { text: 'Close this window, keep running', value: 'hide' }, { text: 'Turn off Penpals', value: 'off' }, { text: 'Remove Penpals from this computer', value: 'remove' }];
    }, { back: false });
    if (v === 'open') open();
    else if (v === 'background') { if (background.isOn()) background.turnOff(); else { clear(); say('One moment...'); background.turnOn(store); } }
    else if (v === 'hide' || v === 'off') { closed = true; clear(); say(v === 'hide' ? 'Penpals keeps running in the background. Your page:' : 'Penpals is off.'); if (v === 'hide') say(url); leave(v); }
    else if (v === 'remove') {
      const what = await choose(() => [`${C.b}Remove Penpals${C.x}`, 'Removes the program, the skill, the shortcut and starting with the computer.'], () => [{ text: 'Keep my friends and identity, in case I come back', value: false }, { text: 'Delete everything', value: true }]);
      if (await yes(what ? 'Delete everything? This cannot be undone.' : 'Remove Penpals?')) { closed = true; clear(); say('Penpals is removed.'); leave('remove', what); }
    } else await { decisions, friends, connect, folders, agents, guide }[v]();
  }

  (async () => {
    const guard = async (f) => { try { await f(); } catch (e) { if (!(e instanceof Back)) await pause(`${C.r}${e.message}${C.x}`); } };
    while (!store.config.ready && !closed) {
      const where = store.friends().some((f) => !f.guide) ? 'done' : await choose(() => [`${C.b}Penpals${C.x}`, 'Where do you want to set it up?'], () => [{ text: 'Here in the terminal', value: 'here' }, { text: 'In the browser', value: 'web' }], { back: false });
      if (where === 'here') { await guard(setup); if (store.config.ready && pending) await guard(() => connect(pending)); } else { if (where === 'web') open(); break; }
    }
    while (!closed) await guard(home);
  })();
  return { note(m) { lastNote = safe(m).replace(/\s+/g, ' '); redraw?.(); }, close() { closed = true; if (input.isTTY) input.setRawMode(false); } };
}

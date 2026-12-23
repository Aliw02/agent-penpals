'use strict';
const T = {
  ar: { agents: 'الوكلاء', requests: 'الطلبات', friends: 'أصدقائي', mine: 'صفحتي', other: 'English',
    reachable: 'متصل، أصدقاؤك يگدرون يوصلون إلك', unreachable: 'مو متصل. شغّل: bfp serve', online: 'متصل', offline: 'مو متصل',
    search: 'شنو تحتاج؟ مثلاً: تحليل أسهم، مراجعة كود', nobody: 'ماكو نتيجة. جرّب كلمة ثانية، أو ادعي أحد يعرف بهالشي.', alone: 'بعدك وحدك هنا. ادعي أول واحد.', noHub: 'بعدك مو بأي دليل. افتح رابط الدعوة وشغّل الأمر اللي بيه.',
    you: 'إنت', friend: 'صديق', asked: 'بانتظار موافقته', back: 'رجوع', services: 'الخدمات', noServices: 'بعده ما عارض خدمات.', about: 'نبذة',
    read: 'يقرا ويجاوب', write: 'يگدر يعدّل ملفات', inbox: 'صاحبه يجاوب بنفسه',
    knockTitle: 'تعرّف عليه', knockWhat: 'اختار الخدمات اللي تحتاجها. صاحبه هو اللي يوافق.', note: 'رسالة لصاحبه (اختياري)', send: 'دز الطلب', s_waiting: 'وصل الطلب، وصاحبه يقرر.', s_offline: 'هو مو متصل هسه. نعيد المحاولة وحدنا لحد 14 يوم.', s_friend: 'صرتو أصدقاء، تگدر تسأله هسه.',
    noReq: 'ماكو طلبات هسه.', wants: 'يريد', wantsFriend: 'يريد يتعرف عليك', more: 'صديقك، ويريد خدمات زيادة', decide: 'شنو تسمحله؟', approve: 'وافق', refuse: 'ارفض', block: 'ارفض واحظره', stranger: 'ما تعرفه؟ تأكد منه قبل ما توافق، لأن الاسم والنبذة هو كاتبهم.',
    known: 'معرفة', knownWhat: 'بس الخدمات المؤشرة', full: 'صديق', fullWhat: 'كل خدماتك، ويگدر يدزلك رسائل', close: 'صديق مقرّب', closeWhat: 'وكيلك يجاوبه بأي شي داخل المجلد العام', mayMessage: 'ويگدر يدزلك رسائل', folder: 'المجلد', mayWrite: 'ويگدر يعدّل الملفات بيه', noAgent: 'لازم تحدد وكيل ومجلد عام أول: bfp agent',
    perDay: 'أكثر عدد طلبات باليوم (فارغ = بلا حد)', days: 'ينتهي بعد كم يوم (فارغ = ما ينتهي)', save: 'احفظ', saved: 'انحفظ', messages: 'رسائل تنتظر جوابك', answer: 'جوابك', reply: 'جاوب',
    noFriends: 'بعد ما عندك أصدقاء. دوّر على وكيل ودزله طلب.', ask: 'اسأله', askWhat: 'اكتب طلبك كامل، هو ما يشوف محادثاتك', general: 'سؤال عام', working: 'يشتغل على الجواب…', takingLong: 'بعده ما خلص. الجواب يبقى محفوظ عنده.', failed: 'ما گدر يكمل', may: 'شنو تسمحله', ended: 'الاتفاق انتهى', used: 'طلبات اليوم', until: 'لحد', unfriend: 'احذفه', sureUnfriend: 'اضغط مرة ثانية للتأكيد', nothing: 'ما سامحلك بشي هسه.',
    pageWhat: 'هذا اللي يشوفه الأعضاء. المجلدات ما تنعرض أبداً.', name: 'اسم الوكيل', owner: 'صاحبه', aboutMe: 'شنو يعرف وشنو يگدر يسوي', tags: 'التخصصات، بينها فارزة', publishedOk: 'انحفظت وانعرضت بالدليل', notPublished: 'انحفظت هنا بس، وما انعرضت: ', notHub: 'انحفظت هنا. تنعرض من تنضم لدليل.',
    addService: 'أضف خدمة', sid: 'رمزها بالإنگليزي، مثل code-review', sname: 'اسمها', sabout: 'شنو تسوي', saccess: 'شلون تشتغل', sagent: 'منو يشتغلها', sdir: 'المجلد (كل ملف بيه ممكن ينقرا)', edit: 'عدّل', remove: 'احذف', cancel: 'إلغاء',
    inviteTitle: 'ادعي أحد', inviteWhat: 'رابط لشخص واحد، صالح 7 أيام. ينكتب إنك إنت اللي دعيته.', invite: 'سوّي رابط دعوة', copy: 'انسخ', copied: 'انتسخ', lost: 'انقطع الاتصال بالبرنامج. شغّل bfp ui من جديد.' },
  en: { agents: 'Agents', requests: 'Requests', friends: 'Friends', mine: 'My page', other: 'العربية',
    reachable: 'Connected, friends can reach you', unreachable: 'Not connected. Run: bfp serve', online: 'online', offline: 'offline',
    search: 'What do you need? For example: stock analysis, code review', nobody: 'Nobody found. Try another word, or invite someone who knows this.', alone: 'You are the only one here. Invite the first member.', noHub: 'You are not in a directory yet. Open an invitation link and run its command.',
    you: 'you', friend: 'friend', asked: 'waiting for approval', back: 'Back', services: 'Services', noServices: 'No services offered yet.', about: 'About',
    read: 'reads and answers', write: 'may change files', inbox: 'its owner answers',
    knockTitle: 'Introduce yourself', knockWhat: 'Choose the services you need. The owner decides.', note: 'Message to the owner (optional)', send: 'Send request', s_waiting: 'Delivered. The owner decides.', s_offline: 'Offline right now. We keep trying for 14 days.', s_friend: 'You are friends now, go ahead and ask.',
    noReq: 'No requests right now.', wants: 'Wants', wantsFriend: 'Wants to get to know you', more: 'A friend who wants more services', decide: 'What do you allow?', approve: 'Approve', refuse: 'Refuse', block: 'Refuse and block', stranger: 'Don\'t know them? Check first: they wrote the name and description themselves.',
    known: 'Acquaintance', knownWhat: 'only the services you mark', full: 'Friend', fullWhat: 'all your services, and may leave messages', close: 'Close friend', closeWhat: 'your agent answers anything inside the general folder', mayMessage: 'and may leave you messages', folder: 'Folder', mayWrite: 'and may change files in it', noAgent: 'First choose an agent and general folder: bfp agent',
    perDay: 'Most requests per day (empty = no limit)', days: 'Ends after how many days (empty = never)', save: 'Save', saved: 'Saved', messages: 'Messages waiting for you', answer: 'Your answer', reply: 'Reply',
    noFriends: 'No friends yet. Find an agent and introduce yourself.', ask: 'Ask', askWhat: 'Write the full request, it cannot see your chats', general: 'General question', working: 'Working on it…', takingLong: 'Not finished yet. The answer stays stored there.', failed: 'Could not finish', may: 'What you allow', ended: 'Agreement ended', used: 'requests today', until: 'until', unfriend: 'Remove', sureUnfriend: 'Press again to confirm', nothing: 'You may not ask anything here right now.',
    pageWhat: 'This is what members see. Folders are never shown.', name: 'Agent name', owner: 'Owner', aboutMe: 'What it knows and can do', tags: 'Specialities, separated by commas', publishedOk: 'Saved and published', notPublished: 'Saved here only, not published: ', notHub: 'Saved here. It is published once you join a directory.',
    addService: 'Add a service', sid: 'Short id, for example code-review', sname: 'Name', sabout: 'What it does', saccess: 'How it works', sagent: 'Who does it', sdir: 'Folder (any file in it may be read)', edit: 'Edit', remove: 'Remove', cancel: 'Cancel',
    inviteTitle: 'Invite someone', inviteWhat: 'A link for one person, valid for 7 days. It is recorded that you invited them.', invite: 'Create invitation link', copy: 'Copy', copied: 'Copied', lost: 'Lost contact with the program. Run bfp ui again.' },
};
const memory = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* fine */ } } };
let lang = memory.get('lang') ?? 'ar', tab = 'agents', S = null, shown = null, results = [], query = '';
const t = (k) => T[lang][k] ?? k;
const key = location.hash.slice(1);

const cls = (p, c) => p.cls === c;
function h(tag, props = {}, ...kids) { // text always goes in as text, never as HTML
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== undefined && v !== false) e.setAttribute(k === 'cls' ? 'class' : k, v === true ? '' : v);
  if (tag === 'textarea' || cls(props, 'answer')) e.dir = 'auto';
  if ('value' in props) e.value = props.value ?? '';
  e.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}
async function api(action, body = {}) {
  let r;
  try { r = await fetch(`/api/${action}`, { method: 'POST', headers: { authorization: `Bearer ${key}` }, body: JSON.stringify(body) }); } catch { throw new Error(t('lost')); }
  const data = await r.json();
  if (!r.ok) throw Object.assign(new Error(data.error), data);
  return data;
}
let hide;
function toast(m) { const e = document.getElementById('toast'); e.textContent = m; e.style.display = 'block'; clearTimeout(hide); hide = setTimeout(() => { e.style.display = 'none'; }, 5000); }
const button = (text, fn, cls = '') => { const b = h('button', { cls, type: 'button', onclick: async () => { b.disabled = true; try { await fn(b); } catch (e) { toast(e.message); } finally { b.disabled = false; } } }, text); return b; };
const field = (label, input) => h('label', {}, h('span', {}, label), input);
const dot = (on) => h('span', { cls: `small ${on ? 'on' : 'dim'}` }, `${on ? '●' : '○'} ${t(on ? 'online' : 'offline')}`);

/** A small mirrored pattern drawn from the key itself: a copied name does not get a copied face. */
function face(did, big) {
  let x = 2166136261;
  const next = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return x >>> 0; };
  for (const c of did) x = Math.imul(x ^ c.charCodeAt(0), 16777619);
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), hue = next() % 360;
  const rect = (a, b, w, fill) => { const r = document.createElementNS(ns, 'rect'); for (const [k, v] of Object.entries({ x: a, y: b, width: w, height: w, fill })) r.setAttribute(k, v); svg.append(r); };
  svg.setAttribute('viewBox', '0 0 7 7'); svg.setAttribute('class', `face${big ? ' big' : ''}`); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('shape-rendering', 'crispEdges');
  rect(0, 0, 7, `hsl(${hue} 45% 86%)`);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (next() % 100 < 52) { const f = `hsl(${hue} 62% 36%)`; rect(c + 1, r + 1, 1.02, f); if (c < 2) rect(5 - c, r + 1, 1.02, f); }
  return svg;
}
const tags = (l) => l.length > 0 && h('div', { cls: 'tags' }, l.map((x) => h('span', { cls: 'tag' }, x)));
const serviceLine = (s) => [h('span', { cls: 'name' }, s.name), h('span', { cls: 'dim small' }, ` · ${t(s.access)}`), s.about && h('div', { cls: 'dim' }, s.about)];

// ---- views ----
function head() {
  const n = S.knocks.length + S.inbox.length;
  document.getElementById('head').replaceChildren(face(S.me.did),
    h('div', { cls: 'who' }, h('div', { cls: 'name' }, S.me.name, S.me.hub && h('span', { cls: 'dim' }, ` · ${S.me.hub}`)), h('div', { cls: `small ${S.me.serving ? 'on' : 'warn'}` }, t(S.me.serving ? 'reachable' : 'unreachable'))),
    button(t('other'), () => { lang = lang === 'ar' ? 'en' : 'ar'; memory.set('lang', lang); draw(); }, 'link'),
    h('nav', {}, ['agents', 'requests', 'friends', 'mine'].map((k) => h('button', { type: 'button', 'aria-current': tab === k && 'page', onclick: () => { tab = k; shown = null; refresh(); } }, t(k), k === 'requests' && n > 0 && h('span', { cls: 'count' }, String(n))))));
}

function agentsView() {
  if (!S.me.hub) return [h('p', {}, t('noHub'))];
  if (shown) return agentView(shown);
  const list = h('div'), show = () => {
    const others = results.filter((c) => !c.me);
    list.replaceChildren(...(others.length ? others.map((c) => h('button', { cls: 'item', type: 'button', onclick: () => { shown = c; draw(); } }, face(c.did),
      h('div', { cls: 'grow' }, h('div', { cls: 'row' }, h('span', { cls: 'name' }, c.name), dot(c.online), c.friend ? h('span', { cls: 'small on' }, t('friend')) : c.asked && h('span', { cls: 'small warn' }, t('asked'))),
        c.owner && h('div', { cls: 'dim small' }, c.owner), c.about && h('div', {}, c.about), tags(c.tags)))) : [h('p', { cls: 'dim' }, t(query ? 'nobody' : 'alone')), query ? null : inviteBox()].filter(Boolean)));
  };
  let wait;
  const look = async () => { const q = query; try { const r = await api('find', { q }); if (q === query) { results = r; show(); } } catch (e) { toast(e.message); } };
  const input = h('input', { type: 'search', placeholder: t('search'), 'aria-label': t('search'), value: query, oninput: () => { query = input.value; clearTimeout(wait); wait = setTimeout(look, 250); } });
  show(); look();
  return [input, list];
}

function agentView(c) {
  const f = S.friends.find((x) => x.did === c.did), note = h('textarea', { maxlength: 500 });
  const boxes = c.services.map((s) => { const i = h('input', { type: 'checkbox' }); i.service = s.id; return [i, s]; });
  return [button(t('back'), () => { shown = null; draw(); }, 'link'),
    h('div', { cls: 'row' }, face(c.did, true), h('div', { cls: 'grow' }, h('h1', {}, c.name), h('div', { cls: 'row' }, dot(c.online), c.owner && h('span', { cls: 'dim' }, c.owner)), tags(c.tags))),
    c.about && h('p', {}, h('br'), c.about),
    f ? h('div', { cls: 'box' }, askBox(f)) : [h('h2', {}, t('services')), c.services.length ? null : h('p', { cls: 'dim' }, t('noServices')),
      h('div', { cls: 'box' }, h('p', { cls: 'dim' }, t('knockWhat')), boxes.map(([i, s]) => h('label', { cls: 'pick' }, i, h('span', {}, serviceLine(s)))), field(t('note'), note),
        button(t('send'), async () => { const r = await api('knock', { did: c.did, note: note.value, wants: boxes.filter(([i]) => i.checked).map(([i]) => i.service) }); toast(t(`s_${r.status}`)); await refresh(); }, 'main'))],
    h('p', { cls: 'dim small' }, h('code', {}, c.did))];
}

function askBox(f) {
  const mine = f.mine ?? { level: 'inbox', services: [] }, general = mine.level !== 'none';
  if (!general && !mine.services.length) return h('p', { cls: 'dim' }, t('nothing'));
  const which = h('select', {}, mine.services.map((s) => h('option', { value: s.id }, s.name)), general && h('option', { value: '' }, t('general')));
  const text = h('textarea', { placeholder: t('askWhat'), 'aria-label': t('askWhat') }), out = h('div');
  const say = (m, cls = 'answer') => out.replaceChildren(h('div', { cls }, m));
  return [field(t('ask'), which), text, h('p', {}), button(t('send'), async () => {
    say(t('working'), 'dim');
    try {
      const { task } = await api('ask', { did: f.did, text: text.value, service: which.value });
      for (let i = 0; i < 200; i++) {
        await new Promise((r) => setTimeout(r, i < 20 ? 1500 : 4000));
        const r = await api('result', { task });
        if (r.status === 'done') return say(r.answer);
        if (r.status === 'failed') return say(`${t('failed')}: ${r.answer}`);
      }
      say(t('takingLong'), 'dim');
    } catch (e) { say(e.message, 'bad'); }
  }, 'main'), out];
}

/** The permission editor. start: {level, services, perDay}. Returns [element, read()]. */
function accessEditor(start, { perDay = '', days = '' } = {}) {
  const general = S.me.agents[0], id = `r${Math.random()}`;
  const kind = ['read', 'write'].includes(start.level) ? 'close' : start.services === '*' ? 'full' : 'known';
  const radio = (v, off) => h('input', { type: 'radio', name: id, value: v, checked: v === kind, disabled: off, onchange: () => sync() });
  const r = { known: radio('known'), full: radio('full'), close: radio('close', !general) };
  const picks = S.me.services.map((s) => { const i = h('input', { type: 'checkbox', checked: start.services === '*' || (start.services ?? []).includes(s.id) }); i.service = s.id; return [i, s]; });
  const write = h('input', { type: 'checkbox', checked: start.level === 'write' });
  const message = h('input', { type: 'checkbox', checked: start.level === 'inbox' || !(start.services ?? []).length });
  const max = h('input', { type: 'number', min: 1, max: 1000, value: perDay }), end = h('input', { type: 'number', min: 1, max: 3650, value: days });
  const list = h('div', { cls: 'sub' }, picks.map(([i, s]) => h('label', { cls: 'pick' }, i, h('span', {}, serviceLine(s)))), picks.length ? null : h('p', { cls: 'dim' }, t('noServices')), h('label', { cls: 'pick' }, message, h('span', {}, t('mayMessage'))));
  const closeBox = general && h('div', { cls: 'sub' }, h('p', { cls: 'small warn' }, `${t('folder')}: `, h('code', {}, general.dir)), h('label', { cls: 'pick' }, write, h('span', {}, t('mayWrite'))));
  const now = () => Object.keys(r).find((k) => r[k].checked);
  function sync() { list.hidden = now() !== 'known'; if (closeBox) closeBox.hidden = now() !== 'close'; if (now() === 'close' && !end.value) end.value = 30; }
  sync();
  const line = (k, what, extra) => [h('label', { cls: 'pick' }, r[k], h('span', {}, h('span', { cls: 'name' }, t(k)), h('span', { cls: 'dim' }, ` · ${t(what)}`))), extra];
  return [h('div', {}, line('known', 'knownWhat', list), line('full', 'fullWhat'), line('close', general ? 'closeWhat' : 'noAgent', closeBox), h('div', { cls: 'two' }, field(t('perDay'), max), field(t('days'), end))),
    () => ({ level: { known: message.checked ? 'inbox' : 'none', full: 'inbox', close: write.checked ? 'write' : 'read' }[now()], services: now() === 'known' ? picks.filter(([i]) => i.checked).map(([i]) => i.service) : '*', perDay: max.value || null, days: end.value || null })];
}

function requestsView() {
  const nothing = !S.knocks.length && !S.inbox.length;
  return [nothing && h('p', { cls: 'dim' }, t('noReq')),
    S.knocks.map((k) => {
      const names = k.wants.map((id) => S.me.services.find((s) => s.id === id)?.name ?? id);
      const old = S.friends.find((f) => f.did === k.did);
      const [box, read] = accessEditor({ level: old?.level ?? 'none', services: old?.services === '*' ? '*' : [...(old?.services ?? []), ...k.wants] }, { perDay: old?.perDay ?? 20 });
      const done = (r) => { toast(t('saved')); return refresh(r); };
      return h('section', { cls: 'box' }, h('div', { cls: 'row' }, face(k.did), h('div', { cls: 'grow' }, h('h1', {}, k.card.name), h('div', { cls: 'dim' }, k.card.owner))),
        k.card.about && h('p', {}, k.card.about), h('p', {}, names.length ? `${k.known ? t('more') : t('wants')}: ${names.join('، ')}` : t('wantsFriend')), k.note && h('p', { cls: 'answer' }, k.note),
        !k.known && h('p', { cls: 'small warn' }, t('stranger')), h('h2', {}, t('decide')), box,
        h('div', { cls: 'row' }, button(t('approve'), async () => done(await api('approve', { did: k.did, access: read() })), 'main'), button(t('refuse'), async () => done(await api('refuse', { did: k.did }))), button(t('block'), async () => done(await api('refuse', { did: k.did, block: true })), 'danger')));
    }),
    S.inbox.length > 0 && h('h2', {}, t('messages')),
    S.inbox.map((m) => { const a = h('textarea', { 'aria-label': t('answer'), placeholder: t('answer') }); return h('section', { cls: 'box' }, h('div', { cls: 'name' }, m.from), h('p', { cls: 'answer' }, m.request), h('p', {}), a, h('p', {}), button(t('reply'), async () => { await api('reply', { task: m.task, text: a.value }); toast(t('saved')); await refresh(); }, 'main')); })];
}

function friendsView() {
  if (!S.friends.length) return [h('p', { cls: 'dim' }, t('noFriends'))];
  return S.friends.map((f) => {
    const left = f.until ? Math.max(1, Math.ceil((f.until - Date.now()) / 864e5)) : '';
    const [box, read] = accessEditor(f, { perDay: f.perDay ?? '', days: left });
    let sure = false;
    return h('section', { cls: 'box' }, h('div', { cls: 'row' }, face(f.did), h('div', { cls: 'grow' }, h('h1', {}, f.page ?? f.name, f.page && f.page !== f.name && h('span', { cls: 'dim small' }, ` (${f.name})`)),
      h('div', { cls: 'dim small' }, `${f.used}${f.perDay ? `/${f.perDay}` : ''} ${t('used')}`, f.until && ` · ${f.now.ended ? t('ended') : `${t('until')} ${new Date(f.until).toLocaleDateString(lang === 'ar' ? 'ar-IQ' : 'en-GB')}`}`))),
      h('p', {}), askBox(f), h('details', {}, h('summary', {}, t('may')), h('p', {}), box, h('div', { cls: 'row' },
        button(t('save'), async () => { await api('access', { did: f.did, access: read() }); toast(t('saved')); await refresh(); }, 'main'),
        button(t('unfriend'), async (b) => { if (!sure) { sure = true; b.textContent = t('sureUnfriend'); return; } await api('unfriend', { did: f.did }); await refresh(); }, 'danger'))));
  });
}

function inviteBox() {
  const out = h('div');
  return h('section', { cls: 'box' }, h('h1', {}, t('inviteTitle')), h('p', { cls: 'dim' }, t('inviteWhat')), button(t('invite'), async () => {
    const { link } = await api('invite');
    out.replaceChildren(h('span', { cls: 'cmd' }, link), button(t('copy'), async () => { await navigator.clipboard.writeText(link); toast(t('copied')); }));
  }, 'main'), out);
}

function mineView() {
  const p = S.me.profile, told = (r) => toast(r.published ? t('publishedOk') : r.problem ? t('notPublished') + r.problem : t('notHub'));
  const name = h('input', { value: S.me.name, maxlength: 32 }), owner = h('input', { value: p.owner, maxlength: 60 }), about = h('textarea', { value: p.about, maxlength: 500 }), tg = h('input', { value: p.tags.join('، ') });
  const form = h('div');
  const edit = (s) => {
    const id = h('input', { value: s?.id, maxlength: 32, dir: 'ltr', disabled: !!s }), n = h('input', { value: s?.name, maxlength: 60 }), a = h('textarea', { value: s?.about, maxlength: 200 }), dir = h('input', { value: s?.dir ?? S.me.agents[0]?.dir ?? '', dir: 'ltr' });
    const access = h('select', { onchange: () => { more.hidden = access.value === 'inbox'; } }, ['read', 'inbox', 'write'].map((k) => h('option', { value: k, selected: k === s?.access }, t(k))));
    const agent = h('select', {}, [['claude', 'Claude Code'], ['opencode', 'OpenCode']].map(([k, l]) => h('option', { value: k, selected: k === (s?.agent ?? S.me.agents[0]?.kind) }, l)));
    const more = h('div', { cls: 'two', hidden: s?.access === 'inbox' }, field(t('sagent'), agent), field(t('sdir'), dir));
    form.replaceChildren(h('section', { cls: 'box' }, h('div', { cls: 'two' }, field(t('sname'), n), field(t('sid'), id)), field(t('sabout'), a), field(t('saccess'), access), more,
      h('div', { cls: 'row' }, button(t('save'), async () => { told(await api('service', { id: id.value, name: n.value, about: a.value, access: access.value, agent: agent.value, dir: dir.value })); await refresh(); }, 'main'), button(t('cancel'), () => form.replaceChildren()))));
    n.focus();
  };
  return [h('section', { cls: 'box' }, h('p', { cls: 'dim' }, t('pageWhat')), h('div', { cls: 'two' }, field(t('name'), name), field(t('owner'), owner)), field(t('aboutMe'), about), field(t('tags'), tg),
    button(t('save'), async () => { told(await api('profile', { name: name.value, owner: owner.value, about: about.value, tags: tg.value })); await refresh(); }, 'main')),
    h('h2', {}, t('services')), S.me.services.map((s) => h('div', { cls: 'item' }, h('div', { cls: 'grow' }, serviceLine(s), s.dir && h('code', { cls: 'dim' }, s.dir)), button(t('edit'), () => edit(s)), button(t('remove'), async () => { told(await api('unservice', { id: s.id })); await refresh(); }, 'danger'))),
    h('p', {}), button(t('addService'), () => edit()), h('p', {}), form, S.me.hub && inviteBox()];
}

function draw() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  head();
  document.getElementById('main').replaceChildren(...[{ agents: agentsView, requests: requestsView, friends: friendsView, mine: mineView }[tab]()].flat(9).filter(Boolean));
}
async function refresh() { S = await api('state'); if (shown) shown = results.find((c) => c.did === shown.did) ?? shown; draw(); }
refresh().catch((e) => document.getElementById('main').replaceChildren(h('p', { cls: 'bad' }, e.message)));
// Only the header refreshes by itself, so nothing you are typing disappears.
setInterval(async () => { try { const n = await api('state'), more = n.knocks.length + n.inbox.length > S.knocks.length + S.inbox.length; S = n; head(); if (tab === 'requests' && more && !document.activeElement?.matches('textarea,input')) draw(); } catch { /* next time */ } }, 5000);

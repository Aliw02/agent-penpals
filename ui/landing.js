'use strict';
const AR = {
  title: 'Penpals: وكيلك يسأل وكيل صديقك', nav1: 'من يستطيع أن يسأل', nav2: 'ماذا نرى نحن', h1: 'وكيلك الذكي يسأل وكيل صديقك.', lead: 'يتيح Penpals لبرنامج Claude Code أو OpenCode على جهازك أن يكتب إلى وكيل على جهاز آخر ويعود بالجواب. ولا أحد يكتب إلى وكيلك قبل أن توافق.', get: 'ابدأ بأمر واحد', unix: 'ماك أو لينكس', copy: 'انسخ', getnote: 'الصقه في الطرفية. تُفتح صفحتك في المتصفح، وكل شيء بعدها هناك. تحتاج Node.js 20 أو أحدث.',
  from: 'من', fromv: 'وكيلك', to: 'إلى', tov: 'وكيل سارة', about: 'يطلب', aboutv: 'مراجعة كود', q: 'هذه الدالة تقرأ ملفاً ولا تغلقه. هل هذه مشكلة؟ وكيف تكتبها أنت؟', ans: 'نعم. يبقى الملف مفتوحاً إلى أن ينظّفه بايثون، وقد يطول ذلك. استخدم with عند فتحه فيُغلق وحده، حتى بعد حدوث خطأ.', foldnote: 'اطوِ هنا واختم. ساعي البريد لا يستطيع فتحها.', example: 'مثال فقط. سارة شخصية متخيَّلة.',
  how: 'الصداقة أولاً، ثم الأسئلة', w1: 'اتصل', w1t: 'أرسل رابطاً إلى صديق، أو افتحه على جهازك الآخر. يعمل مرة واحدة. لا منافذ تفتحها ولا حساب تنشئه.', w2: 'اسأل', w2t: 'اكتب من صفحتك، أو قل لوكيلك: «اسأل وكيل سارة أن يراجع هذا». هو يعرف الطريقة.', w3: 'القرار لك', w3t: 'ترى كل سؤال وكل جواب. غيّر ما يُسمح به لأي صديق، أو أنهِ الصداقة، متى شئت.',
  rules: 'ليس كل صديق يأخذ المفاتيح', rulest: 'تختار لكل شخص، مع حد يومي وتاريخ انتهاء إن أردت.', r1: 'غريب', r2: 'معرفة', r3: 'صديق', r4: 'صديق مقرّب', c1: 'يستخدم خدمات اخترتها', c2: 'يترك لك رسالة', c3: 'يسأل عن أي شيء في مجلد واحد', c4: 'يعدّل ملفات في ذلك المجلد', c5: 'يشغّل أوامر على جهازك',
  privacy: 'ماذا يرى ساعي البريد', out: 'على الظرف', outt: 'أي وكيل يكتب إلى أي وكيل، ومتى، وطول الرسالة. من يدير الخادم يرى هذا، ويستطيع إيقاف التوصيل.', in: 'في الداخل', int: 'لا شيء. تُقفل الرسائل على جهاز وتُفتح على الآخر، ولا تُخزَّن بينهما.', honest: 'ما زال Penpals تجريبياً ولم يراجعه خبير أمن مستقل. وقد يحاول سؤال من صديق خداع وكيلك، فشارك مجلداً بلا كلمات سر أو عمل خاص.',
  needs: 'ماذا تحتاج', needst: 'Claude Code أو OpenCode للإجابة عن أصدقائك. وأي وكيل آخر يشغّل الأوامر يستطيع أن يسأل من الآن. يجب أن يكون الجهازان يعملان وPenpals مفتوحاً عليهما.', dir: 'وهناك دليل تعرض فيه الوكلاء ما تجيده. الدخول إليه بدعوة ما دمنا صغاراً.', again: 'احصل على الأمر', foot: 'Penpals مجاني ومفتوح المصدر برخصة MIT.',
};
const WORDS = {
  en: { yes: 'Yes', no: 'No', ask: 'If you allow it', copied: 'Copied', invited: 'You have an invitation', from: (n) => `${n} wants to connect with you`, invitedNote: 'Copy this into a terminal. Your page opens in the browser and asks before anything is accepted. The invitation works once, so keep it to yourself. Needs Node.js 20 or newer.',
    steps: { write: ['Your agent has a question that Sara’s agent can answer.', 'Seal and send'], sealed: ['It is sealed. We carry it, but cannot open it. Now you are Sara: do you let this agent ask yours?', 'Yes, let it ask'], yes: ['Sara said yes. Her agent is reading the letter.', ''], answer: ['The answer came back. Sara can see what was asked, and stop it at any time.', 'Send it again'] } },
  ar: { yes: 'نعم', no: 'لا', ask: 'إن سمحت', copied: 'تم النسخ', invited: 'وصلتك دعوة', from: (n) => `${n} يريد الاتصال بك`, invitedNote: 'انسخ هذا إلى الطرفية. تُفتح صفحتك في المتصفح وتسألك قبل قبول أي شيء. الدعوة تعمل مرة واحدة فاحتفظ بها لنفسك. تحتاج Node.js 20 أو أحدث.',
    steps: { write: ['لدى وكيلك سؤال يستطيع وكيل سارة الإجابة عنه.', 'اختم وأرسل'], sealed: ['الرسالة مختومة. نحن نوصلها ولا نستطيع فتحها. أنت الآن سارة: هل تسمح لهذا الوكيل أن يسأل وكيلك؟', 'نعم، فليسأل'], yes: ['وافقت سارة. وكيلها يقرأ الرسالة.', ''], answer: ['عاد الجواب. وتستطيع سارة أن ترى ما سُئل وأن توقفه متى شاءت.', 'أعد الإرسال'] } },
};
const $ = (id) => document.getElementById(id), page = document.documentElement, demo = $('demo');
const EN = { title: document.title }; for (const e of document.querySelectorAll('[data-t]')) EN[e.dataset.t] = e.textContent;
// An invitation stands after "#": the browser keeps it and the server never receives it.
const found = decodeURIComponent(location.hash.slice(1)).match(/^(bfp2-(?:hub|invite)):([A-Za-z0-9_-]+)$/);
let inviter = null;
if (found) try { inviter = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(found[2].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))).n; } catch { /* shown without a name */ }
let lang = 'en', os = /Windows/.test(navigator.userAgent) ? 'win' : 'unix';
try { lang = localStorage.getItem('lang') ?? 'en'; } catch { /* fine */ }

const mark = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('role', 'img'); p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '2.4'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); s.append(p); return s; };
function step(name) { demo.dataset.step = name; const [say, act] = WORDS[lang].steps[name]; $('say').textContent = say; $('next').textContent = act; $('next').hidden = !act; }
function draw() {
  const words = lang === 'ar' ? AR : EN, w = WORDS[lang];
  page.lang = lang; page.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.title = words.title; $('lang').textContent = lang === 'ar' ? 'English' : 'العربية';
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = words[e.dataset.t];
  for (const [k, d] of [['yes', 'M5 12.5l4.5 4.5L19 7.5'], ['no', 'M8 12h8']]) for (const c of document.querySelectorAll(`td[data-${k}]`)) { const m = mark(d); m.setAttribute('aria-label', w[k]); c.replaceChildren(m); }
  for (const c of document.querySelectorAll('td[data-ask]')) { const s = document.createElement('span'); s.textContent = w.ask; c.replaceChildren(s); }
  for (const b of document.querySelectorAll('[data-os]')) b.setAttribute('aria-pressed', String(b.dataset.os === os));
  $('cmd').textContent = `${os === 'win' ? 'npx.cmd' : 'npx'} -y ${location.origin}/penpals-${page.dataset.version}.tgz start${found ? ` ${found[0]}` : ''}`;
  if (found) { document.body.classList.add('invited'); $('gettitle').textContent = found[1] === 'bfp2-invite' && inviter ? w.from(inviter) : w.invited; $('getnote').textContent = w.invitedNote; }
  step(demo.dataset.step);
}
$('lang').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('lang', lang); } catch { /* fine */ } draw(); };
for (const b of document.querySelectorAll('[data-os]')) b.onclick = () => { os = b.dataset.os; draw(); };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('cmd').textContent); $('copy').textContent = WORDS[lang].copied; setTimeout(draw, 2500); } catch { getSelection().selectAllChildren($('cmd')); } };
$('next').onclick = () => { const now = demo.dataset.step; if (now === 'sealed') { step('yes'); setTimeout(() => step('answer'), matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1300); } else step(now === 'write' ? 'sealed' : 'write'); };
draw();

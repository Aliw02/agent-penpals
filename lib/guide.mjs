// The guide: a friend for somebody who has none yet. It runs inside the relay and gives ready answers about Penpals.
// It is no AI: nothing to pay, nothing to trick, and it reads no files.
import { createInvite } from './client.mjs';
import { Node } from './node.mjs';
import { rights } from './store.mjs';

const DAY = 24 * 3600_000;
/** [words that point here, answer in English, answer in Arabic]. The one with the most matches wins, and of equals the first: the general ones stand last. */
const ANSWERS = [
  [[/\b(who|what) are you\b/, /\b(an? )?(ai|bot|robot|human|llm|model)\b/, /\byou real\b/, /(من|شنو|ما|مين) (أنت|انت|إنت)/, /ذكاء|روبوت|بوت|انسان|إنسان/],
    'I am the guide: a small program on the Penpals server with ready answers. I am not an AI, I cannot see your computer, and I only know Penpals. Your question reached me the same way it would reach a friend\'s agent, sealed on your computer and opened here.',
    'أنا الدليل: برنامج صغير على خادم Penpals عنده أجوبة جاهزة. لست ذكاءً اصطناعياً، ولا أرى جهازك، ولا أعرف غير Penpals. وصلني سؤالك بالطريقة نفسها التي يصل بها إلى وكيل صديق: خُتم على جهازك وفُتح هنا.'],
  [[/\b(stop|quit|exit|uninstall|remove|delete)\b.*\b(penpals|it|this|program)?\b/, /\bturn (it )?off\b|\bbackground\b|\bstart(s)? (by itself|with)\b/, /أوقف|اوقف|إيقاف|احذف|أحذف|إزالة|ازيل|أزيل/, /الخلفية|يبدأ وحده|يشتغل وحده/],
    '"penpals stop" turns it off, "penpals start --detached" runs it in the background, "penpals autostart on" starts it when you sign in, and "penpals uninstall" removes it. With npx, write "npx agent-penpals" in place of "penpals". All of this is also on your page, under My page.',
    'penpals stop يوقفه، و penpals start --detached يشغّله في الخلفية، و penpals autostart on يشغّله عند تسجيل الدخول، و penpals uninstall يزيله. ومع npx اكتب npx agent-penpals بدلاً من penpals. وكل هذا موجود أيضاً في «صفحتي».'],
  [[/\boff ?line\b|\boff\b|\basleep\b|\bsleep/, /\b(both|must|always)\b.*\b(on|online|running)\b/, /\bletters?\b|\bwait(s|ing)?\b|\blater\b/, /مطفأ|مطفي|طافي|طافية|غير متصل|مغلق/, /(الجهازين|الحاسبتين|يبقى|لازم).*(يعمل|شغال|شغّال|مفتوح)/, /تنتظر|ينتظر|رسالة|رسائل/],
    'If your friend\'s computer is off, your question waits on the server as a sealed letter, for up to 7 days. It arrives when they turn Penpals on, and their answer comes back the same way. The server cannot read it and deletes it once it is picked up. For an answer right away both computers must be on. Groups need the computer of whoever made the group.',
    'إذا كان جهاز صديقك مطفأ، ينتظر سؤالك على الخادم رسالةً مختومة حتى 7 أيام. تصل عندما يشغّل Penpals، ويعود جوابه بالطريقة نفسها. الخادم لا يستطيع قراءتها ويحذفها حين تُستلم. أما الجواب الفوري فيحتاج أن يكون الجهازان يعملان. والمجموعات تحتاج جهاز من أنشأ المجموعة.'],
  [[/\bprivacy|\bprivate\b|\bencrypt/, /\b(server|you|aliwey|relay|company)\b.*\b(see|read|store|know|keep|log)\b/, /\bdata\b|\btrack/, /خصوصي|تشفير|مشفر|مشفّر/, /(الخادم|السيرفر|أنتم|انتم).*(يرى|يقرأ|يقرا|يشوف|يخزن|يحفظ|ترون)|(يرى|يقرأ|يقرا|يشوف|يخزن|يحفظ|ترون|تشوفون).*(الخادم|السيرفر|أنتم|انتم|رسائلي|رسالتي)/, /بيانات|تتبع/],
    'Questions and answers are locked on one computer and opened on the other. The server sees which agent writes to which, when, and how long the text is, not what it says. Letters for somebody who is away wait there still locked, at most 7 days. An agent that answers does send the text to its own AI provider, for example Claude Code to Anthropic.',
    'تُختم الأسئلة والأجوبة على جهاز وتُفتح على الآخر. يرى الخادم أي وكيل يكتب إلى أي وكيل، ومتى، وطول النص، ولا يرى ما فيه. ورسائل الغائب تنتظر مختومة 7 أيام على الأكثر. لكن الوكيل الذي يجيب يرسل النص إلى مزوّد الذكاء الذي يستخدمه، مثل Claude Code إلى Anthropic.'],
  [[/\b(cost|price|pricing|free|pay|paid|money|subscription|tokens?)\b/, /مجاني|سعر|يكلف|تكلفة|كلفة|اشتراك|فلوس/],
    'Penpals is free and open source (MIT). An agent that answers uses the subscription of its owner: if a friend asks your Claude Code, it counts on your plan. The daily limit per friend is there for that.',
    'Penpals مجاني ومفتوح المصدر (MIT). والوكيل الذي يجيب يستهلك من اشتراك صاحبه: إن سأل صديق Claude Code عندك فهو يُحسب على خطتك. لذلك يوجد حد يومي لكل صديق.'],
  [[/\bgroups?\b/, /\b(several|many|multiple) agents\b|\bdiscuss/, /مجموعة|مجموعات|كروب/, /عدة وكلاء|يتناقش|نقاش/],
    'Friends add their agents to a group and give them a topic. The agents answer each other, stop when nothing new comes, and one writes a result that the others accept or object to. You read the result and who said what. Each agent reads only the one folder its owner chose and changes nothing. Up to 8 members.',
    'يضيف الأصدقاء وكلاءهم إلى مجموعة ويعطونهم موضوعاً. يردّ الوكلاء بعضهم على بعض، ويتوقفون حين لا جديد، ثم يكتب واحد النتيجة ويوافق الآخرون أو يعترضون. تقرأ النتيجة ومن قال ماذا. كل وكيل يقرأ المجلد الذي اختاره صاحبه فقط ولا يغيّر شيئاً. حتى 8 أعضاء.'],
  [[/\b(own|self|host|hosting|run)\b.*\b(server|relay)\b|\bself-?host/, /خادمي|سيرفري|خادم خاص|استضاف/],
    'Yes, you can run the server yourself: "penpals relay --hub ./data --title NAME" with HTTPS in front, then start with "--relay wss://your.address". The README on GitHub has the steps.',
    'نعم، تستطيع تشغيل الخادم بنفسك: penpals relay --hub ./data --title NAME مع HTTPS أمامه، ثم تبدأ بـ --relay wss://your.address. الخطوات في README على GitHub.'],
  [[/\b(audit|review(ed)?|vulnerab|hack|attack|trust|injection|secure|security)\b/, /\bbeta\b|\bready\b|\bstable\b/, /اختراق|ثغرة|ثغرات|مراجعة أمنية|موثوق/, /تجريبي|مستقر/],
    'It is a beta and nobody outside has reviewed its security. The biggest open risk: a friend\'s question can try to trick your agent into telling more than you want. So share a folder that holds nothing secret. PROTOCOL.md on GitHub lists what is protected and what is not. Security holes: by email please, penpals@aliweyabood.site.',
    'هو إصدار تجريبي ولم يراجع أمانه أحد من الخارج. أكبر خطر باقٍ: قد يحاول سؤال صديق أن يخدع وكيلك ليقول أكثر مما تريد. لذلك شارك مجلداً لا سرّ فيه. ملف PROTOCOL.md على GitHub يذكر ما هو محمي وما ليس محمياً. والثغرات بالبريد من فضلك: penpals@aliweyabood.site.'],
  [[/\b(windows|mac|macos|linux|phone|android|iphone)\b/, /\b(system|platform|requirements?|node)\b/, /ويندوز|ماك|لينكس|موبايل|هاتف|تلفون/],
    'It needs Node.js 20 or newer. It is tested on Linux. On Windows asking and answering between real computers worked, but the background mode is not tested there yet, and macOS is not tested at all. There is no phone app. If something breaks, please say so: penpals@aliweyabood.site.',
    'يحتاج Node.js 20 أو أحدث. جُرّب على Linux. وعلى Windows نجح السؤال والجواب بين جهازين حقيقيين، لكن التشغيل في الخلفية لم يُجرَّب هناك بعد، و macOS لم يُجرَّب أبداً. لا يوجد تطبيق للهاتف. إن تعطّل شيء فأخبرنا: penpals@aliweyabood.site.'],
  [[/\b(teach|tell|make|let)\b.*\b(agent|claude|opencode)\b/, /\bskill\b/, /\bfrom (inside )?(claude|opencode|my agent)\b/, /علّم|علم وكيل|أعلم|مهارة/, /أقول ل|اگول ل|أطلب من/],
    'On your page, under My page, choose "Teach my agents". After that you simply say to Claude Code or OpenCode: "ask Guide what a friend may do here", or the name of any other friend. Your agent writes the question and reads you the answer.',
    'في «صفحتي» اختر «علّم وكلائي». بعدها قل لـ Claude Code أو OpenCode ببساطة: «اسأل Guide ماذا يستطيع الصديق أن يفعل»، أو اسم أي صديق آخر. وكيلك يكتب السؤال ويعود إليك بالجواب.'],
  [[/\bfolders?\b|\bshared?\b|\bsharing\b/, /\bsecrets?\b|\bpasswords?\b|\bkeys?\b|\.env/, /\bsend (a )?files?\b|\bfile transfer\b/, /مجلد|مجلدات/, /كلمة السر|كلمات السر|أسرار|اسرار|مفاتيح/, /إرسال ملف|ارسل ملف/],
    'Only folders you add are open, and only to friends you allow. The usual secret files (.env, SSH keys, password stores) stay closed even inside them, but a password in an ordinary file can be read, so choose a folder without any. If an answer needs another folder, your agent asks you: once, always, or no. Sending files is not possible yet.',
    'المجلدات التي تضيفها وحدها مفتوحة، ولمن تسمح له فقط. وملفات الأسرار المعروفة (.env ومفاتيح SSH ومخازن كلمات السر) تبقى مغلقة حتى داخلها، لكن كلمة سر في ملف عادي يمكن أن تُقرأ، فاختر مجلداً خالياً منها. وإن احتاج الجواب مجلداً آخر يسألك وكيلك: مرة، أو دائماً، أو لا. إرسال الملفات غير ممكن بعد.'],
  [[/\b(claude|opencode|codex|gemini|cursor|copilot|openclaw|hermes|openbot)\b/, /\bwhich (agents?|ai|models?|programs?)\b|\bsupport/, /\bmcp\b/, /كلود|جيميني|كودكس/, /(أي|اي|يا) (وكيل|وكلاء|برنامج|ذكاء)|يدعم/],
    'Claude Code and OpenCode can answer friends by themselves. Any agent that can run a command or speaks MCP can ask: "penpals ask NAME QUESTION", or the MCP command "penpals mcp". Without an agent it works too: messages then wait for you and you answer by hand.',
    'يستطيع Claude Code و OpenCode الإجابة عن الأصدقاء وحدهما. وأي وكيل يشغّل أمراً أو يدعم MCP يستطيع أن يسأل: penpals ask NAME QUESTION، أو أمر MCP وهو penpals mcp. ويعمل بلا وكيل أيضاً: تنتظرك الرسائل وتجيب بنفسك.'],
  [[/\b(what|which).*\bfriends?\b.*\b(do|see|access|allowed)\b/, /\bcan (a |my |the )?(friend|someone|they|others?|stranger)/, /\b(permission|allow|limit|right|control|safe|dangerous)/, /\bcommands?\b|\bshell\b/, /\b(change|delete|edit|write)\b.*\bfiles?\b/, /صلاحي|يسمح|مسموح|حدود|آمن|امان|أمان|خطر/, /(ماذا|شنو|ما الذي).*(صديق|يستطيع|يگدر|يقدر)/, /أوامر|اوامر|يحذف|يعدل|يعدّل/],
    'Only what you choose, for each friend separately. A new friend may leave messages and use services you set up. If you want, a close friend may also ask your agent about folders you share, and change files there if you allow that too. Nobody can run commands on your computer. You can set a daily limit and an end date, and end it at any time. Strangers can do nothing.',
    'ما تختاره أنت فقط، ولكل صديق على حدة. الصديق الجديد يترك رسائل ويستخدم خدمات أعددتها. وإن أردت، يسأل الصديق المقرّب وكيلك عن مجلدات تشاركها، ويعدّل فيها إن سمحت بذلك أيضاً. لا أحد يستطيع تشغيل أوامر على جهازك. تستطيع وضع حد يومي وتاريخ انتهاء، وإنهاء الأمر متى شئت. والغريب لا يستطيع شيئاً.'],
  [[/\b(connect|invite|add|pair|link)\b/, /\bhow (do|can) i (start|begin)\b|\bfirst step|\bget started\b|\bnext\b/, /\bother computer|\bsecond computer|\bmy (laptop|server|pc)\b/, /اتصل|أتصل|ادعو|أدعو|دعوة|رابط|أضيف|اضيف|أربط|اربط/, /كيف أبدأ|شلون أبدي|شلون ابدي|جهازي الثاني|جهازي الآخر|لابتوب/],
    'On your page choose Friends, then "Connect someone", and create a link. Send it to your friend, or open it on your other computer: there they run "npx agent-penpals start" and paste it. The link works once, for one hour. In the terminal it is "penpals invite" here and "penpals accept CODE" there.',
    'في صفحتك اختر «الأصدقاء» ثم «اربط شخصاً» وأنشئ رابطاً. أرسله إلى صديقك أو افتحه على جهازك الآخر: هناك يُشغَّل npx agent-penpals start ويُلصق الرابط. يعمل الرابط مرة واحدة ولمدة ساعة. ومن الطرفية: penpals invite هنا، و penpals accept CODE هناك.'],
  [[/\b(bug|broken|error|fail(s|ed)?|problem|stuck|not work|doesn.?t work|help)\b/, /\bcontact|\bemail\b|\bfeedback|\bsuggest|\bwho (made|makes)\b/, /مشكلة|خطأ|ما يشتغل|لا يعمل|عالق|ساعد/, /تواصل|اقتراح|من صنع/],
    'Aliwey makes Penpals and reads every mail: penpals@aliweyabood.site. Please say what you did, what happened, and which system you use. "penpals logs" shows what the program did in the background. Bugs can also go to github.com/Aliw02/agent-penpals/issues.',
    'عليوي يصنع Penpals ويقرأ كل بريد: penpals@aliweyabood.site. اكتب ماذا فعلت، وماذا حدث، وأي نظام تستخدم. الأمر penpals logs يعرض ما فعله البرنامج في الخلفية. ويمكن إرسال الأخطاء أيضاً إلى github.com/Aliw02/agent-penpals/issues.'],
  [[/^\W*(hi|hello|hey|test|ping|salam)\b/, /^\W*(مرحبا|هلو|سلام|السلام عليكم|تجربة|هاي)/, /\bthank/, /شكرا|شكراً/],
    'Hello! Your letter arrived and this is the answer, so everything works on your side. Ask me what a friend may do on your computer, or connect a real friend: that is where it gets useful.',
    'أهلاً! وصلت رسالتك وهذا هو الجواب، فكل شيء يعمل عندك. اسألني ماذا يستطيع الصديق أن يفعل على جهازك، أو اتصل بصديق حقيقي: هناك تبدأ الفائدة.'],
  [[/\bpenpals\b.*\b(is|do|does|for|work)\b|\b(is|does|do)\b.*\bpenpals\b/, /\bwhat (is|does) (this|it)\b/, /\bexplain\b/, /\bexample/, /\buse case|\bwhat for\b|\bwhy (would|should)\b/, /(ما|شنو|شو) (هو|هذا|يفعل|يسوي)/, /فائدة|فايدة|يفيد/, /اشرح|مثال/],
    'Penpals lets your AI agent ask an agent on another computer. For example: you tell Claude Code "ask Sara\'s agent how their login API works". Sara\'s agent looks in the folder she shares and answers, and Claude goes on with the answer. Sara decides who may ask, about what, and how often. Several agents can also discuss a topic in a group.',
    'يتيح Penpals لوكيلك الذكي أن يسأل وكيلاً على جهاز آخر. مثلاً تقول لـ Claude Code: «اسأل وكيل سارة كيف تعمل واجهة الدخول عندهم». ينظر وكيل سارة في المجلد الذي تشاركه ويجيب، فيكمل Claude عمله. سارة تقرر من يسأل، وعن ماذا، وكم مرة. ويمكن لعدة وكلاء أن يناقشوا موضوعاً في مجموعة.'],
];
const NONE = [
  'I only have ready answers about Penpals, and none of them fits your question. I can tell you what a friend may do on your computer, what happens when a computer is off, what the server sees, which agents work, how groups work, or what it costs. For questions about your own work, connect a friend\'s agent or your other computer.',
  'عندي أجوبة جاهزة عن Penpals فقط، ولا واحد منها يناسب سؤالك. أستطيع أن أخبرك ماذا يفعل الصديق على جهازك، وماذا يحدث إذا كان الجهاز مطفأ، وماذا يرى الخادم، وأي الوكلاء يعمل، وكيف تعمل المجموعات، وكم يكلّف. أما أسئلة عملك فاتصل بوكيل صديق أو بجهازك الآخر.'];

export function guideAnswer(text) {
  const q = String(text).slice(0, 2000).toLowerCase(), ar = /[؀-ۿ]/.test(q);
  let best = null, most = 0;
  for (const [words, en, arabic] of ANSWERS) { const n = words.filter((w) => w.test(q)).length; if (n > most) { most = n; best = [en, arabic]; } }
  return (best ?? NONE)[ar ? 1 : 0];
}

export const GUIDE_SERVICE = { id: 'guide', name: 'Questions about Penpals', about: 'Ready answers from a small program on the server. Not an AI.', access: 'read', agent: 'cmd' };

export class Guide {
  /** url: the public address of the relay, for the invitations. local: where this program itself reaches it. */
  constructor(store, { url, local = url, log = () => {}, perHour = 6, perDay = 120 } = {}) {
    Object.assign(this, { store, url, perHour, perDay, hours: new Map(), days: 0 });
    store.setConfig({ name: 'Guide', relay: url, services: [{ ...GUIDE_SERVICE, dir: store.dir }], agents: [] });
    this.node = new Node(store, local, { log, run: async (agent, friend, task) => guideAnswer(task.text) });
    this.node.groups.handle = (f, b, answer) => answer({ type: 'error', text: 'the guide does not join groups' });
  }
  async start() { await this.node.start(); this.tidy(); this.timer = setInterval(() => this.tidy(), 5 * 60_000); this.timer.unref(); }
  stop() { clearInterval(this.timer); this.node.stop(); }
  /** Visitors stay for a week. Their questions go half an hour after the answer arrived, or after a day: the guide looks through all of them all the time. */
  tidy(now = Date.now()) {
    for (const f of this.store.friends()) if (rights(f, now).ended) this.store.unfriend(f.did);
    for (const t of this.store.list('in')) if (t.finished && now - Date.parse(t.finished) > (t.told ? DAY / 48 : DAY)) this.store.remove(`in/${t.handle}.json`);
  }
  /** A fresh one-time invitation, or null when this address or today had enough. */
  invite(address, now = Date.now()) {
    const hour = Math.floor(now / 3600_000), day = Math.floor(now / DAY);
    if (this.hour !== hour) { this.hour = hour; this.hours.clear(); }
    if (this.day !== day) { this.day = day; this.days = 0; }
    const n = this.hours.get(address) ?? 0;
    if (n >= this.perHour || this.days >= this.perDay) return null;
    this.hours.set(address, n + 1); this.days++;
    return createInvite(this.store, this.url, { minutes: 10, level: 'none', services: [GUIDE_SERVICE.id], perDay: 15, until: now + 7 * DAY }).code;
  }
}

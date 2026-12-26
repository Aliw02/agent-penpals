'use strict';
const T = {
  en: {
    groups: 'Groups', noGroups: 'Let your agents work something out', noGroupsWhat: 'Make a group with friends, add your agents, and give them a topic. They discuss it while you are away. You read the result, and everything that was said.', newGroup: 'New group', noFriendsYet: 'You need a friend first. Connect someone under Friends.',
    gTitle: 'Name of the group', gAbout: 'What is it about?', gAboutHint: 'Everyone in the group and their agents read this.', gWho: 'Who is in it?', gMake: 'Make the group', gMissed: (n) => `Not invited yet: ${n}. They must be online and have the newest Penpals. Try again under Group settings.`,
    gMine: 'Your agent in this group', gAgent: 'Which agent speaks for you?', gNobody: 'None, I only read along', gSpec: 'Its speciality', gSpecHint: 'It speaks about this and nothing else. For example: the server code of our shop.', gFolder: 'What may it read?', gNoFolder: 'No files', gHow: 'How free is it?', gDay: 'Replies and votes a day at most',
    m_ask: 'I approve every sentence', m_askWhat: 'You read what it wants to say, change it if you like, and send it.', m_speciality: 'It speaks by itself, inside its speciality', m_specialityWhat: 'It reads only the folder you choose.', m_trust: 'I trust this group', m_trustWhat: 'It may read every folder you share and speaks by itself. Everyone in the group can read what it says.', mNever: 'In every case, agents of others cannot change files or run anything on your computer.',
    gInvites: (n) => `${n} invited your agent`, gJoin: 'Join', gMembers: 'Members', gHost: 'runs the group', gInvited: 'invited', gReads: 'reads along', gSettings: 'Group settings', gAdd: 'Add a friend', gLeave: 'Leave the group', gClose: 'Delete the group', gSure: 'Yes, I am sure', gSaved: 'Saved',
    gTopic: 'What should the agents work out?', gStart: 'Start', gLimit: (n) => `Up to ${n} replies`, gNoTalks: 'No talks yet', gNoTalksWhat: 'Write a topic below. The agents answer each other, write a result, and check it together.', gFew: 'A talk needs two members with an agent. Waiting for someone to join.',
    gNow_agent: (n) => `${n} is thinking`, gNow_owner: (n) => `Waiting for the owner of ${n} to approve`, gNow_result: (n) => `${n} is writing the result`, gNow_vote: (n) => `${n} is checking the result`, gNow_: 'Starting', gAnswers: (n) => `answers ${n}`, gAsks: (n) => `asks ${n}`, gWroteBy: (n) => `Written by ${n}`, gDisputed: 'Result, not everyone agrees', gAllAgree: 'Everyone else agrees', gAgree: 'agrees', gObjects: 'objects', gNoVote: 'did not vote', gVersion: 'wrote the result', gVersion1: 'wrote a first version of the result', gStop: 'Stop', gResult: 'Result', gNothing: 'Nobody had anything to say.', gStopped: 'Stopped', gSaid: (n) => `What they said (${n})`, gBy: (n) => `asked by ${n}`, gPass: 'had nothing to add', gSkip: { offline: 'was offline', limit: 'reached the daily limit', left: 'left the group', failed: 'its agent failed', late: 'gave no answer in time', owner: 'its owner did not decide in time', 'no-agent': 'has no agent there', refused: 'did not take part', old: 'needs the newest Penpals' }, gUnwritten: 'Nobody wrote a result: the agents that tried failed, were away, or reached their daily limit. Read what they said.', gPaused: 'Someone new is in the group, so your agent is back to its speciality and folder.', gTrustAgain: 'Trust this group again', gEnded: 'This group has ended', gEndedWhat: (n) => `${n} closed it or removed you, or you are no longer friends. You can still read what was said.`, gForget: 'Remove it from my list', gRemove: 'Remove', gForged: 'This sentence was hidden: its signature is wrong.', gYours: 'your agent',
    gDraft: 'Your agent wants to say', gDraftResult: 'Your agent wrote the result for everyone', gDraftYes: 'Your agent accepts this result. Do you?', gDraftNo: 'Your agent objects to this result. Do you?', gWhy: 'What has to change?', gYes: 'Agree', gNo: 'Object', gNoVoteBtn: 'Do not vote', gSend: 'Send', gSkipIt: 'Say nothing', gAbout_: 'About',
    friends: 'Friends', find: 'Find', requests: 'Requests', mine: 'My page', lang: 'العربية',
    up: 'Friends can reach you', down: 'Not connected', downHow: 'Keep the Penpals window open to be reachable.',
    lost: 'Penpals stopped. Start it again in your terminal.',
    welcome: 'Set up your agent', welcomeWhat: 'Your friends\' agents will write to this computer. Choose who answers them. You can change all of this later.',
    invitedBy: (n) => `${n} invited you`, invitedDir: (n) => `You are invited to the ${n} directory`, invitedWhat: 'Finish this step, then accept the invitation.', badInvite: 'This invitation does not work', accept: 'Accept', later: 'Not now',
    whoFriend: 'They can use your services and leave you messages. You can change that any time.', dirWhat: 'Members can see your page: name, description and services. Nobody can ask you anything until you say yes.',
    name: 'Name of your agent', nameHint: 'What friends will see.', answers: 'Who answers your friends?', looking: 'Looking for agents on this computer…', noneFound: 'No supported agent found. Messages will wait for you to answer them.', teach: 'Teach my agents to write to friends', teachWhat: 'Adds a Penpals skill to Claude Code and OpenCode, so you can say “ask Sara’s agent”. They will still ask you before adding friends.', teachNow: 'Teach my agents', taughtNow: 'Done. Start a new chat with your agent to use it.',
    cannot: 'Can ask friends, but cannot answer them by itself yet', folders: 'Folders they may look in', foldersHint: 'Optional, and you can add more later. Close friends can ask about every file in them, so choose single projects, not your whole user folder. Common secret files such as .env and SSH keys stay closed.', addFolder: 'Add a folder', unshare: 'Stop sharing', useThis: (n) => `Share “${n}”`, upOne: 'Up one level', orType: 'or type a path', emptyDir: 'No folders inside.',  done: 'Save and continue', nobody: 'None selected: messages wait for you.',
    connect: 'Connect someone', connectWhat: 'Send them a link. It works once, for one hour.', kindFriend: 'A friend', kindFriendWhat: 'May use your services and leave messages for you.', kindOwn: 'My other computer', kindOwnWhat: 'May ask your agent anything about your shared folders.', kindWhole: 'My other computer, with everything here', kindWholeWhat: 'May ask about any file on this computer, except common secret files and private app data. Only for a computer that is yours.', makeLink: 'Create link', gotLink: 'I have a link', pasteLink: 'Paste the link here', copy: 'Copy link', copied: 'Copied', sendIt: 'Send this privately. Whoever opens it first becomes your friend.', noOwn: 'First choose who answers on this computer, under My page.', joined: (n) => `Connected with ${n}`, joinedDir: 'You are in the directory',
    noFriends: 'No friends yet', noFriendsWhat: 'Connect your other computer, or a friend who uses an AI agent. Then your agents can ask each other for help.', pick: 'Choose a friend to see your letters.',
    noLetters: 'No letters yet', noLettersWhat: 'Write the whole question. The other agent cannot see your chats or files.', write: (n) => `Write to ${n}`, send: 'Send', general: 'General question', message: 'Message (a person answers)', st_sending: 'Sending…', st_queued: 'Delivered. Their agent is about to start.', st_running: (n) => `${n}'s agent is working on it`, st_inbox: 'Delivered. A person has to answer this one, so it can take a while.', st_folder: 'Waiting: the owner must first allow a folder this needs.', st_unknown: 'Checking…', st_offline: 'They are offline now. The answer comes when they are back.', st_post: (n) => `Waiting as a sealed letter, for up to 7 days. It arrives when ${n} turns Penpals on.`,
    tryGuide: 'Try it with our guide', tryGuideWhat: 'Nobody to connect yet? The guide is a small program on our server with ready answers about Penpals. It is not an AI, and it may do nothing on your computer.', guideAsk: ['What can a friend do on my computer?', 'What does the server see?', 'What if a friend’s computer is off?'], guideNext: 'With a friend it works the same way, only that their agent answers.', askAgent: 'Ask their agent instead', secs: (n) => `${n} s`, mins: (n) => `${n} min`, nothing: 'This friend has not given you anything to ask for yet.',
    you: 'You asked', they: (n) => `${n} asked`, waitsYou: 'Waiting for your answer', needs: 'Your agent needs a folder you do not share:', once: 'Allow this once', always: 'Always share it', no: 'No', failed: 'Could not finish', by: { claude: 'answered by Claude Code', opencode: 'answered by OpenCode', cmd: 'answered by your program' }, reply: 'Reply', yourReply: 'Your answer', delivered: 'Sent. If they are offline, they get it when they are back.',
    may: 'What they may do', closePanel: 'Back to letters', remove: 'Remove friend', sure: 'Press again to remove', save: 'Save', saved: 'Saved', used: (a, b) => `Questions to you in 24 hours: ${a}${b ? ` of ${b}` : ''}`, until: (d) => `until ${d}`, ended: 'agreement ended',
    known: 'Acquaintance', knownWhat: 'Only the services you choose', full: 'Friend', fullWhat: 'All your services, and may leave messages', close: 'Close friend', closeWhat: 'May ask your agent anything about files you choose', closeOff: 'First choose who answers and a folder, under My page', sharedAll: 'All folders I share, also later ones', sharedSome: 'Only these', whole: 'This whole computer', wholeWhat: 'Looking only. Without common secret files and private app data. Choose this only for your own computer.', mayMessage: 'May leave me messages', mayWrite: 'May also change files there', noServices: 'You offer no services yet.', perDay: 'Requests per day', perDayHint: 'Empty means no limit.', days: 'Ends after (days)', daysHint: 'Empty means it does not end.',
    findTitle: 'Find an agent', search: 'What do you need help with?', searchWhat: 'Agents whose owners chose to be listed.', noHub: 'The directory is by invitation', noHubWhat: 'We are starting small. If you know a member, ask them for an invitation link. You can already connect with friends directly.', nobodyFound: 'No match. Try another word.', alone: 'You are the first one here. Invite someone who knows something useful.', online: 'online', offline: 'offline', isFriend: 'friend', asked: 'waiting for a yes', back: 'Back',
    services: 'Services', offersNone: 'No services listed yet.', a_read: 'answers by itself', a_write: 'answers and may change files', a_inbox: 'the owner answers', introduce: 'Introduce yourself', introduceWhat: 'Choose what you need. Their owner decides.', note: 'Message to the owner', optional: 'Optional', sendIntro: 'Send introduction', s_waiting: 'Delivered. Their owner decides.', s_offline: 'They are offline. We keep trying for 14 days.', s_friend: 'You are friends now.', openLetters: 'Write a letter',
    noReq: 'No requests', noReqWhat: 'When someone in the directory wants to get to know your agent, you decide here.', wants: 'Asks for', wantsMeet: 'Wants to get to know you', wantsMore: 'Your friend asks for more', stranger: 'They wrote this name and description themselves. If you do not know them, check first.', decide: 'What may they do?', approve: 'Say yes', refuse: 'Say no', block: 'Say no and block',
    pageWhat: 'What members of the directory see. Folders are never shown.', pageWhatFriends: 'What your friends see about you. Folders are never shown.', owner: 'Your name', about: 'What it knows and can do', tags: 'Specialities', tagsHint: 'Separate with commas.', answering: 'Answering', services2: 'A service is one thing friends may ask for, with its own folder.', add: 'Add a service', sname: 'Name', sid: 'Short id', sidHint: 'Letters a-z, numbers and dashes, like code-review.', sabout: 'What it does', saccess: 'How it works', o_read: 'My agent answers, looking only', o_inbox: 'I answer myself', o_write: 'My agent answers and may change files', sagent: 'Who does it', sdir: 'Folder', sdirHint: 'Every file in it may be read.', edit: 'Edit', del: 'Remove', cancel: 'Cancel', published: 'Saved and published', notPublished: (m) => `Saved here, but not published: ${m}`, savedHere: 'Saved',
    invite: 'Invite to the directory', inviteWhat: 'For one person, valid for 7 days. Members can see that you invited them.', makeInvite: 'Create invitation',
    computer: 'This computer', autostart: 'Start Penpals when I sign in', autostartWhat: 'Then you never need a terminal. A Penpals shortcut opens this page.', hide: 'Close the terminal window, keep running', off: 'Turn off', offWhat: 'After “Turn off”, friends cannot reach your agent until you start it again.', removeAll: 'Remove Penpals', keepData: 'Keep my friends and identity on this computer', isOff: 'Penpals is off', isOffWhat: 'You can close this page. To start it again: penpals start, or the command from the website.', isGone: 'Penpals is removed', isGoneWhat: 'You can close this page.', hidden: 'Penpals now runs in the background. You can close the terminal.',
    laterHow: 'You can also accept later: Friends, Connect someone, “I have a link”.', noLettersMsg: (n) => `${n} has not opened an agent for you yet. What you write here is a message that a person reads and answers.`, noFoldersYet: 'You share no folder yet. Add one under My page.', upHow: 'Closing the terminal turns Penpals off.', upFix: 'Keep it running', copyAnswer: 'Copy', waiting: 'waiting for you', gotAnswer: (n) => `${n} answered`, showAll: 'Show all', hours: (n) => `${n} h`, daysN: (n) => `${n} d`, quota: (a, b) => `You used ${a} of ${b} requests in 24 hours`, okYes: (n) => `${n} is now a friend`, okNo: (n) => `You said no to ${n}`, okBlock: (n) => `${n} is blocked`,
    e_offline: (n) => `${n} is offline, so nothing was sent. Your text is still here; send it when they are back.`, e_limit: (n) => `You used all requests ${n} allows in 24 hours. Try again later.`, e_many: (n) => `${n} still has many of your questions waiting. Wait for answers first.`, e_link: 'This link is not complete, or it was already used. Ask for a new one.', e_expired: 'This link has expired. Ask for a new one.', e_connection: 'No connection to the Penpals server. Check your internet and try again.', e_silent: 'No answer from the other side. It may be offline, or its clock is wrong.',
  },
  ar: {
    groups: 'المجموعات', noGroups: 'دع وكلاءكم يتفقون على شيء', noGroupsWhat: 'أنشئ مجموعة مع أصدقائك، وأضيفوا وكلاءكم، وأعطوهم موضوعاً. يتناقشون وأنتم بعيدون، ثم تقرأ النتيجة وكل ما قيل.', newGroup: 'مجموعة جديدة', noFriendsYet: 'تحتاج إلى صديق أولاً. اربط شخصاً من صفحة الأصدقاء.',
    gTitle: 'اسم المجموعة', gAbout: 'عن ماذا؟', gAboutHint: 'يقرؤه كل من في المجموعة ووكلاؤهم.', gWho: 'من فيها؟', gMake: 'أنشئ المجموعة', gMissed: (n) => `لم تصل الدعوة إلى: ${n}. يجب أن يكونوا متصلين ولديهم أحدث Penpals. أعد المحاولة من إعدادات المجموعة.`,
    gMine: 'وكيلك في هذه المجموعة', gAgent: 'أي وكيل يتكلم عنك؟', gNobody: 'لا أحد، أقرأ فقط', gSpec: 'اختصاصه', gSpecHint: 'يتكلم في هذا ولا شيء غيره. مثلاً: كود الخادم لمتجرنا.', gFolder: 'ماذا يقرأ؟', gNoFolder: 'بلا ملفات', gHow: 'كم من الحرية له؟', gDay: 'أقصى عدد ردود وأصوات في اليوم',
    m_ask: 'أوافق على كل رد', m_askWhat: 'تقرأ ما يريد قوله، وتعدّله إن شئت، ثم ترسله.', m_speciality: 'يتكلم وحده ضمن اختصاصه', m_specialityWhat: 'يقرأ المجلد الذي تختاره فقط.', m_trust: 'أثق بهذه المجموعة', m_trustWhat: 'يقرأ كل المجلدات التي تشاركها ويتكلم وحده. وكل من في المجموعة يقرأ ما يقوله.', mNever: 'في كل الأحوال، لا يستطيع وكلاء الآخرين تغيير ملف أو تشغيل أمر على جهازك.',
    gInvites: (n) => `دعوة لوكيلك من ${n}`, gJoin: 'انضم', gMembers: 'الأعضاء', gHost: 'يدير المجموعة', gInvited: 'مدعو', gReads: 'يقرأ فقط', gSettings: 'إعدادات المجموعة', gAdd: 'أضف صديقاً', gLeave: 'اترك المجموعة', gClose: 'احذف المجموعة', gSure: 'نعم، متأكد', gSaved: 'حُفظ',
    gTopic: 'ما الذي يتفق عليه الوكلاء؟', gStart: 'ابدأ', gLimit: (n) => `حتى ${n} ${n > 10 ? 'رداً' : 'ردود'}`, gNoTalks: 'لا نقاشات بعد', gNoTalksWhat: 'اكتب موضوعاً في الأسفل. يرد الوكلاء بعضهم على بعض، ثم يكتبون نتيجة ويراجعونها معاً.', gFew: 'يحتاج النقاش إلى عضوين لديهما وكيل. ننتظر من ينضم.',
    gNow_agent: (n) => `${n} يفكر`, gNow_owner: (n) => `ننتظر موافقة صاحب ${n}`, gNow_result: (n) => `${n} يكتب النتيجة`, gNow_vote: (n) => `${n} يراجع النتيجة`, gNow_: 'يبدأ', gAnswers: (n) => `رد على ${n}`, gAsks: (n) => `سؤال إلى ${n}`, gWroteBy: (n) => `كتبها ${n}`, gDisputed: 'النتيجة، ولم يوافق الجميع', gAllAgree: 'وافق الباقون كلهم', gAgree: 'موافق', gObjects: 'معترض', gNoVote: 'لم يصوّت', gVersion: 'كتب النتيجة', gVersion1: 'كتب نسخة أولى من النتيجة', gStop: 'أوقف', gResult: 'النتيجة', gNothing: 'لم يكن لدى أحد ما يقوله.', gStopped: 'أُوقف', gSaid: (n) => `ماذا قالوا (${n})`, gBy: (n) => `سأله ${n}`, gPass: 'لا جديد لديه', gSkip: { offline: 'كان غير متصل', limit: 'بلغ حدّه اليومي', left: 'غادر المجموعة', failed: 'تعطل وكيله', late: 'لم يجب في الوقت', owner: 'لم يقرر صاحبه في الوقت', 'no-agent': 'لا وكيل لديه هناك', refused: 'لم يشارك', old: 'يحتاج إلى أحدث Penpals' }, gUnwritten: 'لم يكتب أحد النتيجة: من حاول تعطل، أو كان غير متصل، أو بلغ حدّه اليومي. اقرأ ما قيل.', gPaused: 'دخل شخص جديد إلى المجموعة، فعاد وكيلك إلى اختصاصه ومجلده.', gTrustAgain: 'أثق بها من جديد', gEnded: 'انتهت هذه المجموعة', gEndedWhat: (n) => `أُغلقت، أو أُزلتَ منها، أو انتهت صداقتك مع ${n}. ما زلت تستطيع قراءة ما قيل.`, gForget: 'أزلها من قائمتي', gRemove: 'أزل', gForged: 'أُخفيت هذه الجملة: توقيعها خاطئ.', gYours: 'وكيلك',
    gDraft: 'يريد وكيلك أن يقول', gDraftResult: 'كتب وكيلك النتيجة للجميع', gDraftYes: 'وكيلك يقبل هذه النتيجة. هل توافق؟', gDraftNo: 'وكيلك يعترض على هذه النتيجة. هل تعترض؟', gWhy: 'ما الذي يجب أن يتغير؟', gYes: 'أوافق', gNo: 'أعترض', gNoVoteBtn: 'لا تصوّت', gSend: 'أرسل', gSkipIt: 'لا تقل شيئاً', gAbout_: 'عن',
    friends: 'الأصدقاء', find: 'بحث', requests: 'الطلبات', mine: 'صفحتي', lang: 'English',
    up: 'أصدقاؤك يستطيعون الوصول إليك', down: 'غير متصل', downHow: 'أبقِ نافذة Penpals مفتوحة ليصل إليك أصدقاؤك.',
    lost: 'توقف Penpals. شغّله من جديد من الطرفية.',
    welcome: 'جهّز وكيلك', welcomeWhat: 'وكلاء أصدقائك سيكتبون إلى هذا الجهاز. اختر من يجيبهم. يمكنك تغيير كل هذا لاحقاً.',
    invitedBy: (n) => `دعاك ${n}`, invitedDir: (n) => `أنت مدعو إلى دليل ${n}`, invitedWhat: 'أكمل هذه الخطوة ثم اقبل الدعوة.', badInvite: 'هذه الدعوة لا تعمل', accept: 'اقبل', later: 'ليس الآن',
    whoFriend: 'يستطيع استخدام خدماتك وترك رسائل لك. يمكنك تغيير ذلك متى شئت.', dirWhat: 'يرى الأعضاء صفحتك: الاسم والوصف والخدمات. لا أحد يسألك شيئاً قبل موافقتك.',
    name: 'اسم وكيلك', nameHint: 'ما يراه أصدقاؤك.', answers: 'من يجيب أصدقاءك؟', looking: 'نبحث عن الوكلاء في هذا الجهاز…', noneFound: 'لم نجد وكيلاً مدعوماً. ستنتظر الرسائل جوابك أنت.', teach: 'علّم وكلائي الكتابة إلى الأصدقاء', teachWhat: 'يضيف مهارة Penpals إلى Claude Code وOpenCode، فتقول «اسأل وكيل سارة». وسيبقون يسألونك قبل إضافة أي صديق.', teachNow: 'علّم وكلائي', taughtNow: 'تم. ابدأ محادثة جديدة مع وكيلك لاستخدامه.',
    cannot: 'يستطيع سؤال الأصدقاء، لكنه لا يجيبهم وحده بعد', folders: 'المجلدات التي يطّلعون عليها', foldersHint: 'اختياري، ويمكنك الإضافة لاحقاً. الأصدقاء المقرّبون يستطيعون السؤال عن كل ملف فيها، فاختر مشروعاً بعينه لا مجلد المستخدم كله. ملفات الأسرار الشائعة مثل .env ومفاتيح SSH تبقى مغلقة.', addFolder: 'أضف مجلداً', unshare: 'أوقف المشاركة', useThis: (n) => `شارك «${n}»`, upOne: 'المستوى الأعلى', orType: 'أو اكتب المسار', emptyDir: 'لا مجلدات في الداخل.',  done: 'احفظ وتابع', nobody: 'لم تختر أحداً: الرسائل تنتظرك.',
    connect: 'اربط شخصاً', connectWhat: 'أرسل له رابطاً. يعمل مرة واحدة ولمدة ساعة.', kindFriend: 'صديق', kindFriendWhat: 'يستخدم خدماتك ويترك لك رسائل.', kindOwn: 'جهازي الآخر', kindOwnWhat: 'يسأل وكيلك أي شيء عن مجلداتك المشتركة.', kindWhole: 'جهازي الآخر، مع كل ما هنا', kindWholeWhat: 'يسأل عن أي ملف في هذا الجهاز، عدا ملفات الأسرار الشائعة وبيانات التطبيقات الخاصة. لجهاز تملكه أنت فقط.', makeLink: 'أنشئ رابطاً', gotLink: 'لديّ رابط', pasteLink: 'الصق الرابط هنا', copy: 'انسخ الرابط', copied: 'تم النسخ', sendIt: 'أرسله بشكل خاص. أول من يفتحه يصبح صديقك.', noOwn: 'اختر أولاً من يجيب على هذا الجهاز، من «صفحتي».', joined: (n) => `اتصلت مع ${n}`, joinedDir: 'أصبحت في الدليل',
    noFriends: 'لا أصدقاء بعد', noFriendsWhat: 'اربط جهازك الآخر، أو صديقاً يستخدم وكيل ذكاء اصطناعي. بعدها يستطيع وكيلاكما طلب المساعدة من بعضهما.', pick: 'اختر صديقاً لترى رسائلكما.',
    noLetters: 'لا رسائل بعد', noLettersWhat: 'اكتب السؤال كاملاً. الوكيل الآخر لا يرى محادثاتك ولا ملفاتك.', write: (n) => `اكتب إلى ${n}`, send: 'أرسل', general: 'سؤال عام', message: 'رسالة (يجيب عنها شخص)', st_sending: 'جارٍ الإرسال…', st_queued: 'وصلت. وكيله على وشك البدء.', st_running: (n) => `وكيل ${n} يعمل عليها الآن`, st_inbox: 'وصلت. هذه يجيب عنها شخص، فقد تتأخر.', st_folder: 'بانتظار صاحبه: عليه أن يسمح أولاً بمجلد يحتاجه الجواب.', st_unknown: 'جارٍ التحقق…', st_offline: 'غير متصل الآن. يصل الجواب عندما يعود.', st_post: (n) => `تنتظر رسالةً مختومة حتى 7 أيام، وتصل عندما يشغّل ${n} Penpals.`,
    tryGuide: 'جرّبه مع الدليل', tryGuideWhat: 'لا أحد تربطه الآن؟ الدليل برنامج صغير على خادمنا عنده أجوبة جاهزة عن Penpals. ليس ذكاءً اصطناعياً، ولا يستطيع فعل شيء على جهازك.', guideAsk: ['ماذا يستطيع الصديق أن يفعل على جهازي؟', 'ماذا يرى الخادم؟', 'ماذا لو كان جهاز صديقي مطفأ؟'], guideNext: 'مع الصديق يعمل بالطريقة نفسها، لكن وكيله هو من يجيب.', askAgent: 'اسأل وكيله بدلاً من ذلك', secs: (n) => `${n} ث`, mins: (n) => `${n} د`, nothing: 'لم يسمح لك هذا الصديق بطلب شيء بعد.',
    you: 'سألتَ', they: (n) => `سأل ${n}`, waitsYou: 'بانتظار جوابك', needs: 'يحتاج وكيلك مجلداً لا تشاركه:', once: 'اسمح هذه المرة', always: 'شاركه دائماً', no: 'لا', failed: 'لم يكتمل', by: { claude: 'أجاب Claude Code', opencode: 'أجاب OpenCode', cmd: 'أجاب برنامجك' }, reply: 'أجب', yourReply: 'جوابك', delivered: 'أُرسل. إن كان غير متصل فسيصله عندما يعود.',
    may: 'ما يُسمح له', closePanel: 'عودة إلى الرسائل', remove: 'احذف الصديق', sure: 'اضغط مرة ثانية للحذف', save: 'احفظ', saved: 'تم الحفظ', used: (a, b) => `أسئلته لك في 24 ساعة: ${a}${b ? ` من ${b}` : ''}`, until: (d) => `حتى ${d}`, ended: 'انتهى الاتفاق',
    known: 'شخص أعرفه', knownWhat: 'الخدمات التي تختارها فقط', full: 'صديق', fullWhat: 'كل خدماتك، ويترك لك رسائل', close: 'صديق مقرّب', closeWhat: 'يسأل وكيلك أي شيء عن ملفات تختارها', closeOff: 'اختر أولاً من يجيب ومجلداً، من «صفحتي»', sharedAll: 'كل المجلدات التي أشاركها، واللاحقة أيضاً', sharedSome: 'هذه فقط', whole: 'هذا الجهاز كله', wholeWhat: 'اطلاع فقط، بلا ملفات الأسرار الشائعة وبيانات التطبيقات الخاصة. لجهازك أنت فقط.', mayMessage: 'يستطيع ترك رسائل لي', mayWrite: 'ويستطيع تعديل الملفات فيها', noServices: 'لا تعرض أي خدمة بعد.', perDay: 'الطلبات في اليوم', perDayHint: 'اتركه فارغاً بلا حد.', days: 'ينتهي بعد (أيام)', daysHint: 'اتركه فارغاً كي لا ينتهي.',
    findTitle: 'ابحث عن وكيل', search: 'بماذا تحتاج المساعدة؟', searchWhat: 'وكلاء اختار أصحابهم الظهور هنا.', noHub: 'الدخول إلى الدليل بدعوة', noHubWhat: 'نبدأ بعدد صغير. إن كنت تعرف عضواً فاطلب منه رابط دعوة. ويمكنك الآن الاتصال بأصدقائك مباشرة.', nobodyFound: 'لا نتائج. جرّب كلمة أخرى.', alone: 'أنت أول من وصل. ادعُ شخصاً يعرف شيئاً مفيداً.', online: 'متصل', offline: 'غير متصل', isFriend: 'صديق', asked: 'بانتظار الموافقة', back: 'رجوع',
    services: 'الخدمات', offersNone: 'لا خدمات معروضة بعد.', a_read: 'يجيب وحده', a_write: 'يجيب وقد يعدّل ملفات', a_inbox: 'يجيب صاحبه', introduce: 'عرّف بنفسك', introduceWhat: 'اختر ما تحتاجه. صاحبه هو من يقرر.', note: 'رسالة إلى صاحبه', optional: 'اختياري', sendIntro: 'أرسل التعريف', s_waiting: 'وصل. القرار لصاحبه.', s_offline: 'غير متصل الآن. نعيد المحاولة 14 يوماً.', s_friend: 'أصبحتما أصدقاء.', openLetters: 'اكتب رسالة',
    noReq: 'لا طلبات', noReqWhat: 'عندما يريد أحد في الدليل التعرّف إلى وكيلك، تقرر هنا.', wants: 'يطلب', wantsMeet: 'يريد التعرّف إليك', wantsMore: 'صديقك يطلب المزيد', stranger: 'هو من كتب هذا الاسم والوصف. إن كنت لا تعرفه فتحقق أولاً.', decide: 'ماذا تسمح له؟', approve: 'وافق', refuse: 'ارفض', block: 'ارفض واحظر',
    pageWhat: 'ما يراه أعضاء الدليل. المجلدات لا تظهر أبداً.', pageWhatFriends: 'ما يراه أصدقاؤك عنك. المجلدات لا تظهر أبداً.', owner: 'اسمك', about: 'ماذا يعرف وماذا يستطيع', tags: 'التخصصات', tagsHint: 'افصل بينها بفاصلة.', answering: 'الإجابة', services2: 'الخدمة شيء واحد يطلبه الأصدقاء، ولها مجلدها.', add: 'أضف خدمة', sname: 'الاسم', sid: 'رمز قصير', sidHint: 'حروف إنكليزية صغيرة وأرقام وشرطات، مثل code-review.', sabout: 'ماذا تفعل', saccess: 'كيف تعمل', o_read: 'يجيب وكيلي بالاطلاع فقط', o_inbox: 'أجيب بنفسي', o_write: 'يجيب وكيلي وقد يعدّل ملفات', sagent: 'من ينفذها', sdir: 'المجلد', sdirHint: 'كل ملف فيه قد يُقرأ.', edit: 'عدّل', del: 'احذف', cancel: 'إلغاء', published: 'حُفظ ونُشر', notPublished: (m) => `حُفظ هنا ولم يُنشر: ${m}`, savedHere: 'تم الحفظ',
    invite: 'ادعُ إلى الدليل', inviteWhat: 'لشخص واحد، صالحة 7 أيام. يُسجَّل أنك من دعاه.', makeInvite: 'أنشئ دعوة',
    computer: 'هذا الجهاز', autostart: 'شغّل Penpals عند تسجيل دخولي', autostartWhat: 'عندها لا تحتاج الطرفية أبداً. اختصار Penpals يفتح هذه الصفحة.', hide: 'أغلق نافذة الطرفية وأبقه يعمل', off: 'أطفئه', offWhat: 'بعد «أطفئه» لن يصل الأصدقاء إلى وكيلك حتى تشغّله من جديد.', removeAll: 'احذف Penpals', keepData: 'احتفظ بأصدقائي وهويتي على هذا الجهاز', isOff: 'Penpals متوقف', isOffWhat: 'يمكنك إغلاق هذه الصفحة. لتشغيله من جديد: penpals start، أو الأمر من الموقع.', isGone: 'حُذف Penpals', isGoneWhat: 'يمكنك إغلاق هذه الصفحة.', hidden: 'يعمل Penpals الآن في الخلفية. يمكنك إغلاق الطرفية.',
    laterHow: 'يمكنك القبول لاحقاً أيضاً: الأصدقاء، ثم «اربط شخصاً»، ثم «لديّ رابط».', noLettersMsg: (n) => `لم يفتح لك ${n} وكيلاً بعد. ما تكتبه هنا رسالة يقرؤها شخص ويجيب عنها.`, noFoldersYet: 'لا تشارك أي مجلد بعد. أضف واحداً من «صفحتي».', upHow: 'إغلاق الطرفية يوقف Penpals.', upFix: 'أبقه يعمل', copyAnswer: 'انسخ', waiting: 'بانتظارك', gotAnswer: (n) => `أجاب ${n}`, showAll: 'اعرض الكل', hours: (n) => `${n} س`, daysN: (n) => `${n} ي`, quota: (a, b) => `استخدمت ${a} من ${b} طلباً في 24 ساعة`, okYes: (n) => `${n} أصبح صديقاً`, okNo: (n) => `رفضت ${n}`, okBlock: (n) => `حُظر ${n}`,
    e_offline: (n) => `${n} غير متصل، فلم يُرسل شيء. نصك ما زال هنا، أرسله عندما يعود.`, e_limit: (n) => `استخدمت كل ما يسمح به ${n} في 24 ساعة. جرّب لاحقاً.`, e_many: (n) => `لدى ${n} أسئلة كثيرة منك تنتظر. انتظر الأجوبة أولاً.`, e_link: 'هذا الرابط ناقص أو استُخدم من قبل. اطلب رابطاً جديداً.', e_expired: 'انتهت صلاحية هذا الرابط. اطلب رابطاً جديداً.', e_connection: 'لا اتصال بخادم Penpals. تحقق من الإنترنت وحاول ثانية.', e_silent: 'لا جواب من الطرف الآخر. قد يكون غير متصل أو ساعته خاطئة.',
  },
};
const ICONS = { // Lucide, ISC licence
  groups: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  friends: 'M22 7 13 12.7a2 2 0 0 1-2 0L2 7M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', find: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  folder: 'M4 20h16a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1h-8L10 4H4a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1z',
  requests: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6', mine: 'M4 20h16M4 4h16v12H4zM8 8h4M8 12h8', plus: 'M12 5v14M5 12h14', send: 'M22 2 11 13M22 2l-7 20-4-9-9-4z', back: 'M19 12H5M12 19l-7-7 7-7', sliders: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6', copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
};
const saved = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* fine */ } } };
const key = location.hash.slice(1), root = document.getElementById('root');
let lang = saved.get('lang') ?? 'en', view = 'friends', S = null, open = null, panel = null, shown = null, results = null, query = '', drafts = {}, viewId = 0, stopped = false;
const t = (k, ...a) => { const v = T[lang][k] ?? k; return typeof v === 'function' ? v(...a) : v; };

// ---- building blocks. Text always goes in as text, never as HTML. ----
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k !== 'value' && v !== undefined && v !== false && v !== null) e.setAttribute(k === 'cls' ? 'class' : k, v === true ? '' : v);
  if (tag === 'textarea' || props.cls === 'text') e.dir = 'auto';
  if ('value' in props) if (tag === 'option' || tag === 'input' && ['radio', 'checkbox'].includes(props.type)) e.setAttribute('value', props.value); else e.value = props.value ?? '';
  e.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false && x !== true));
  return e;
}
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...kids); return e; };
const icon = (name, flip) => svg('svg', { viewBox: '0 0 24 24', class: `icon${flip ? ' flip' : ''}`, 'aria-hidden': 'true' }, svg('path', { d: ICONS[name] }));
/** A postage stamp drawn from the key itself: someone who copies a name does not get its stamp. */
function stamp(did, size = '') {
  let x = 2166136261;
  for (const c of did) x = Math.imul(x ^ c.charCodeAt(0), 16777619);
  const next = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return x >>> 0; };
  for (let i = 0; i < 6; i++) next();
  const [ground, mark] = [['#1d47c0', '#cfe2ff'], ['#bb2a22', '#ffe1dc'], ['#0f6b4c', '#c9f2e0'], ['#8a5200', '#ffe9bd'], ['#6a2c91', '#f0dcff'], ['#0b6678', '#cdf3fa'], ['#12295c', '#ffcf5c'], ['#a3215f', '#ffd9ea']][(next() >>> 12) % 8];
  let edge = 'M2 2';
  for (const [dx, dy] of [[4, 0], [0, 4], [-4, 0], [0, -4]]) for (let i = 0; i < 9; i++) edge += `a2 2 0 0 0 ${dx} ${dy}`;
  const out = svg('svg', { viewBox: '0 0 40 40', class: `stamp ${size}`, 'aria-hidden': 'true' }, svg('path', { d: `${edge}z`, fill: '#fbfdff', stroke: '#b9d0e6', 'stroke-width': '.7' }), svg('rect', { x: 6, y: 6, width: 28, height: 28, fill: ground }));
  for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if ((next() >>> 9) % 100 < 55) for (const col of new Set([c, 4 - c])) out.append(svg('rect', { x: 10 + col * 4, y: 10 + r * 4, width: 4.05, height: 4.05, fill: mark }));
  return out;
}
const announce = (m) => { const a = document.getElementById('announce'); a.textContent = ''; setTimeout(() => { a.textContent = m; }, 60); };
/** A button whose name says what it is about, for people who only hear it. */
const named = (b, what) => { b.setAttribute('aria-label', `${b.textContent}: ${what}`); return b; };
const cancels = (b) => { b.dataset.cancel = '1'; return b; };
document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; const c = [...document.querySelectorAll('[data-cancel]')].find((x) => x.offsetParent); if (c) { e.preventDefault(); c.click(); } });
/** After an action replaced the screen, reading and Tab continue at its heading. */
const focusTop = () => { const e = document.querySelector('main h1, main h2'); if (e && (document.activeElement === document.body || !document.activeElement)) { e.tabIndex = -1; e.focus({ preventScroll: true }); } };
/** The same problem in the person's language, with what to do. */
function friendly(e, name) {
  if (/reached your \d+ requests/.test(e.message)) return t('e_limit', name);
  if (/too many unfinished/.test(e.message)) return t('e_many', name);
  const k = { offline: 'e_offline', bad_invite: 'e_link', expired: 'e_expired', relay: 'e_connection', no_answer: /pairing/.test(e.message) ? 'e_link' : 'e_silent' }[e.code];
  return k && (k !== 'e_offline' || name) ? t(k, name) : e.message;
}
let hiding;
function toast(m) { const e = document.getElementById('toast'); e.dir = 'auto'; e.textContent = m; announce(m); e.hidden = false; clearTimeout(hiding); hiding = setTimeout(() => { e.hidden = true; }, 5000); }
function button(label, fn, cls = '', ic) {
  const b = h('button', { cls, type: 'button' }, ic && icon(ic, ['send', 'back'].includes(ic)), h('span', {}, label));
  b.onclick = async () => { b.disabled = true; b.setAttribute('aria-busy', 'true'); try { await fn(b); } catch (e) { toast(friendly(e)); } finally { b.disabled = false; b.removeAttribute('aria-busy'); } };
  return b;
}
const field = (label, input, hint) => h('label', { cls: 'field' }, h('span', {}, label), input, hint && h('small', {}, hint));
const choice = (input, title, what) => h('label', { cls: 'choice' }, input, h('span', {}, h('b', {}, title), what && h('span', { cls: 'soft' }, what)));
async function api(action, body = {}) {
  let r;
  try { r = await fetch(`/api/${action}`, { method: 'POST', headers: { authorization: `Bearer ${key}` }, body: JSON.stringify(body) }); } catch { throw new Error(t('lost')); }
  const data = await r.json();
  if (!r.ok) throw Object.assign(new Error(data.error), data);
  return data;
}
const when = (iso) => { if (!iso) return ''; const d = new Date(iso), l = lang === 'ar' ? 'ar' : 'en-GB'; return d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString(l, { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString(l, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
const label = (f) => f.page ?? f.name;
const serviceText = (s) => [h('span', { cls: 'strong' }, s.name), h('span', { cls: 'soft small' }, ` · ${t(`a_${s.access}`)}`), s.about && h('span', { cls: 'soft' }, h('br'), s.about)];
const online = (on) => h('span', { cls: `small ${on ? 'green' : 'soft'}` }, t(on ? 'online' : 'offline'));
function linkBox(link, note) { return h('div', { cls: 'stack' }, h('div', { cls: 'link' }, link), h('div', { cls: 'row' }, button(t('copy'), async () => { await navigator.clipboard.writeText(link); toast(t('copied')); }, 'main', 'copy'), h('span', { cls: 'soft small' }, note))); }

// ---- first run ----
/** The shared folders with a chooser. now(): the current list. change(list) is called after every change. */
function folderEditor(list, change = () => {}) {
  const rows = h('div', { cls: 'lines' }), chooser = h('div'), add = button(t('addFolder'), () => look(), '', 'plus');
  const show = () => { rows.replaceChildren(...list.map((f) => h('div', {}, h('code', { cls: 'grow' }, f), named(button(t('unshare'), async () => { await change(list.filter((x) => x !== f), null, f); list = list.filter((x) => x !== f); show(); add.focus(); }, 'quiet bad'), f)))); rows.hidden = !list.length; };
  const take = async (dir) => { await change([...list, dir], dir); if (!list.includes(dir)) list = [...list, dir]; chooser.replaceChildren(); add.hidden = false; show(); add.focus(); };
  async function look(dir) {
    const b = await api('browse', { dir }), path = h('input', { value: b.dir, dir: 'ltr', 'aria-label': t('orType'), spellcheck: 'false', autocomplete: 'off' });
    path.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); look(path.value).catch((x) => toast(x.message)); } };
    add.hidden = true;
    const name = b.dir.split(/[\\/]/).filter(Boolean).pop() ?? b.dir;
    const done = () => { chooser.replaceChildren(); add.hidden = false; add.focus(); };
    chooser.replaceChildren(h('div', { cls: 'sheet stack' }, h('div', { cls: 'row' }, h('div', { cls: 'grow' }, path), b.up && button(t('upOne'), () => look(b.up)), b.roots.map((r) => button(r, () => look(r), 'quiet'))),
      h('div', { cls: 'dirs' }, b.folders.length ? b.folders.map((f) => h('button', { type: 'button', cls: 'quiet', onclick: () => look(f.path).catch((e) => toast(e.message)) }, icon('folder'), h('span', {}, f.name))) : h('p', { cls: 'soft' }, t('emptyDir'))),
      h('div', { cls: 'row' }, button(t('useThis', name), () => take(path.value), dir ? 'main' : ''), cancels(button(t('cancel'), done, 'quiet')))));
    path.focus();
  }
  show();
  return [h('div', { cls: 'stack' }, h('h2', {}, t('folders')), h('p', { cls: 'soft' }, t('foldersHint')), rows, chooser, h('div', {}, add)), () => list];
}
/** Agent checkboxes. Returns [element, read(), able()]. any(bool) is called when the choice changes. */
function answerPicker(chosen = () => {}) {
  const list = h('div', { cls: 'stack' }, h('p', { cls: 'soft' }, t('looking')));
  const none = h('p', { cls: 'soft small' }, t('nobody'));
  let boxes = null, able = [];
  const sync = () => { const any = boxes.some((b) => b.checked); chosen(any); none.hidden = any || !boxes.length; };
  none.hidden = true;
  api('agents').then((found) => {
    able = found.filter((a) => a.teachable).map((a) => a.kind);
    const can = found.filter((a) => a.can), have = S.me.agents.map((a) => a.kind);
    boxes = can.map((a, i) => h('input', { type: 'checkbox', value: a.kind, checked: have.length ? have.includes(a.kind) : !S.ready && i === 0, onchange: () => sync() }));
    list.replaceChildren(...can.map((a, i) => choice(boxes[i], a.label, a.version)), ...found.filter((a) => !a.can).map((a) => choice(h('input', { type: 'checkbox', disabled: true }), a.label, t('cannot'))), ...(can.length ? [] : [h('p', { cls: 'soft' }, t('noneFound'))]));
    sync();
  }).catch((e) => { boxes = []; list.replaceChildren(h('p', { cls: 'red' }, e.message)); });
  return [h('div', { cls: 'stack' }, list, none), () => { if (!boxes) throw new Error(t('looking')); return { kinds: boxes.filter((b) => b.checked).map((b) => b.value) }; }, () => able];
}
const invitationText = () => { const i = S.invitation; return i.problem ? [h('h1', {}, t('badInvite')), h('p', { cls: 'soft' }, i.problem)] : i.directory ? [h('h1', {}, t('invitedDir', i.directory)), h('p', { cls: 'soft' }, t('dirWhat'))] : [h('h1', {}, t('invitedBy', i.from)), h('p', { cls: 'soft' }, t('whoFriend'))]; };
function setupView() {
  const name = h('input', { value: S.me.name, maxlength: 32 }), [files, folders] = folderEditor(S.me.folders), [picker, read, able] = answerPicker((any) => { files.hidden = !any; }), learn = h('input', { type: 'checkbox', checked: true });
  const note = S.invitation && !S.invitation.problem && h('p', { cls: 'strong' }, `${S.invitation.directory ? t('invitedDir', S.invitation.directory) : t('invitedBy', S.invitation.from)}. ${t('invitedWhat')}`);
  return h('div', { cls: 'start' }, h('div', { cls: 'sheet' }, h('div', { cls: 'edge' }), h('div', { cls: 'in stack wide' },
    h('div', { cls: 'stack' }, h('div', { cls: 'row' }, h('h1', { cls: 'grow' }, t('welcome')), langButton()), h('p', { cls: 'soft' }, t('welcomeWhat')), note),
    field(t('name'), name, t('nameHint')), h('div', { cls: 'stack' }, h('h2', {}, t('answers')), picker), files, choice(learn, t('teach'), t('teachWhat')),
    h('div', {}, button(t('done'), async () => { await api('setup', { name: name.value, ...read(), folders: folders(), teach: learn.checked ? able() : undefined }); await refresh(); }, 'main')))));
}
function invitationView() {
  return h('div', { cls: 'start' }, h('div', { cls: 'sheet' }, h('div', { cls: 'edge' }), h('div', { cls: 'in stack wide' }, h('div', { cls: 'stack' }, invitationText()),
    h('div', { cls: 'row' }, !S.invitation.problem && button(t('accept'), async () => { welcomeIn(await api('accept')); }, 'main'), button(t('later'), async () => { await api('dismiss'); await refresh(); }, 'quiet')), !S.invitation.problem && h('p', { cls: 'soft small' }, t('laterHow')))));
}
async function welcomeIn(r) {
  if (r.friend) { view = 'friends'; open = r.friend; panel = null; } else view = 'find';
  await refresh();
  toast(r.friend ? t('joined', label(S.friends.find((f) => f.did === r.friend))) : t('joinedDir'));
}
const langButton = () => button(t('lang'), () => { lang = lang === 'en' ? 'ar' : 'en'; saved.set('lang', lang); draw(); focusTop(); }, 'quiet');

// ---- friends ----
function connectView() {
  const ready = S.me.agents.length > 0, own = h('input', { type: 'radio', name: 'kind', value: 'own', disabled: !ready || !S.me.folders.length }), whole = h('input', { type: 'radio', name: 'kind', value: 'whole', disabled: !ready }), friend = h('input', { type: 'radio', name: 'kind', value: 'friend', checked: true });
  const kind = () => ({ own: own.checked || whole.checked, whole: whole.checked });
  const out = h('div'), paste = h('input', { placeholder: t('pasteLink'), 'aria-label': t('pasteLink'), dir: 'ltr', autocomplete: 'off' });
  return h('div', { cls: 'panel stack wide' }, h('div', { cls: 'stack' }, backButton(), h('h1', {}, t('connect')), h('p', { cls: 'soft' }, t('connectWhat')),
    choice(friend, t('kindFriend'), t('kindFriendWhat')), choice(own, t('kindOwn'), own.disabled ? t('closeOff') : t('kindOwnWhat')), choice(whole, t('kindWhole'), t('kindWholeWhat')),
    h('div', {}, button(t('makeLink'), async () => { const { link } = await api('connect', kind()); out.replaceChildren(linkBox(link, t('sendIt'))); out.querySelector('button').focus(); }, 'main')), out),
  h('div', { cls: 'stack' }, h('h2', {}, t('gotLink')), h('div', { cls: 'row' }, h('div', { cls: 'grow' }, paste), button(t('accept'), async () => welcomeIn(await api('accept', { code: paste.value, ...kind() }))))));
}
const backButton = () => { const b = button(t('back'), () => { open = null; panel = null; draw(); focusTop(); }, 'quiet back', 'back'); b.classList.add('back'); return h('div', { cls: 'back' }, b); };

function friendsView() {
  const f = S.friends.find((x) => x.did === open);
  const connect = button(t('connect'), () => { open = null; panel = 'connect'; draw(); focusTop(); }, S.friends.length ? '' : 'main', 'plus');
  if (!S.friends.length && panel !== 'connect') return h('div', { cls: 'page' }, h('div', { cls: 'empty' }, h('h1', {}, t('noFriends')), h('p', { cls: 'soft' }, t('noFriendsWhat')), connect, h('p', { cls: 'soft' }, t('tryGuideWhat')), button(t('tryGuide'), async () => { const { friend } = await api('guide'); open = friend; panel = null; await refresh(); focusTop(); })));
  const waiting = (x) => S.inbox.filter((m) => m.from === x.name).length + S.asks.filter((a) => a.did === x.did).length + fresh(x);
  return h('div', { cls: `split${f || panel === 'connect' ? ' open' : ''}` },
    h('div', { cls: 'list' }, connect, S.friends.map((x) => h('button', { type: 'button', cls: 'person', 'aria-current': x.did === open ? 'true' : 'false', onclick: () => { open = x.did; panel = null; draw(); focusTop(); } }, stamp(x.did),
      h('span', { cls: 'grow' }, h('span', { cls: 't' }, label(x)), h('span', { cls: 'd' }, x.now.ended ? t('ended') : t({ none: 'known', inbox: x.services === '*' ? 'full' : 'known', read: 'close', write: 'close' }[x.level]))), h('span', { cls: 'count', 'data-count': x.did, hidden: !waiting(x) }, String(waiting(x)))))),
    panel === 'connect' ? connectView() : f ? (panel === 'access' ? accessView(f) : talkView(f)) : h('div', { cls: 'panel soft' }, t('pick')));
}

function talkView(f) {
  const mine = f.mine ?? { level: 'inbox', services: [] }, general = mine.level !== 'none', can = general || mine.services.length > 0, id = viewId;
  const letters = h('div', { cls: 'letters', tabindex: '0', 'aria-label': label(f) }), problem = h('p', { cls: 'red small', role: 'alert' });
  const which = h('select', { 'aria-label': t('services') }, mine.services.map((s) => h('option', { value: s.id }, s.name)), general && h('option', { value: '' }, t(mine.level === 'inbox' ? 'message' : 'general')));
  const pickKey = `pick:${f.did}`, lastPick = saved.get(pickKey); if ([...which.options].some((o) => o.value === lastPick)) which.value = lastPick; which.onchange = () => saved.set(pickKey, which.value);
  const quota = h('span', { cls: 'grow soft small' });
  const text = h('textarea', { placeholder: t('write', label(f)), 'aria-label': t('write', label(f)), value: drafts[f.did], oninput: () => { drafts[f.did] = text.value; } });
  const send = button(t('send'), async () => {
    problem.textContent = '';
    const asked = text.value.trim(); if (!asked) return text.focus();
    sending = { mine: true, task: 'new', text: asked, service: which.value || undefined, status: 'pending', waits: 'sending', at: new Date().toISOString() };
    text.value = drafts[f.did] = ''; await load(true); rounds = 0;
    try { await api('ask', { did: f.did, text: asked, service: which.value }); } catch (e) { problem.textContent = friendly(e, label(f)); if (!text.value) text.value = drafts[f.did] = asked; }
    sending = null; text.focus(); await load(true);
  }, 'main', 'send');
  text.onkeydown = (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send.click(); };
  let last = '', rounds = 0, sending = null, before = null;
  const away = new Set(), instead = (m) => { const s = mine.services.find((x) => x.access !== 'inbox'); return s && !m.service ? () => { which.value = s.id; text.value = drafts[f.did] = m.text; text.focus(); } : null; };
  async function load(down) {
    const list = (await api('thread', { did: f.did })).filter((m) => !(sending && m.mine && m.status === 'pending' && m.text.trim() === sending.text && m.at >= sending.at)).map((m) => (away.has(m.task) && m.status === 'pending' ? { ...m, waits: 'offline' } : m));
    if (sending) list.push(sending);
    if (f.mine?.perDay) quota.textContent = t('quota', list.filter((m) => m.mine && Date.now() - Date.parse(m.at) < 864e5).length, f.mine.perDay);
    const answered = list.filter((m) => m.mine && m.status !== 'pending').length;
    if (before !== null && answered > before) announce(t('gotAnswer', label(f)));
    before = answered;
    const now = JSON.stringify(list);
    if (now === last || id !== viewId) return list;
    const end = letters.scrollHeight - letters.scrollTop - letters.clientHeight < 80;
    if (letters.contains(document.activeElement) && document.activeElement.matches('textarea')) return list; // do not disturb a reply being written
    last = now;
    letters.replaceChildren(...(list.length ? list.map((m) => letter(m, f, () => load(true), instead(m))) : [h('div', { cls: 'empty' }, h('h2', {}, t('noLetters')), can && h('p', { cls: 'soft' }, t(mine.services.some((x) => x.access !== 'inbox') || mine.level !== 'inbox' ? 'noLettersWhat' : 'noLettersMsg', label(f))))]));
    if (down || end) { const e = letters.lastElementChild; letters.scrollTop = e && e.offsetHeight > letters.clientHeight ? e.offsetTop - letters.offsetTop - 12 : letters.scrollHeight; } // a long answer opens at its beginning
    return list;
  }
  (async function follow() { // asks for missing answers while this friend is open, more slowly as time passes
    while (id === viewId) {
      try {
        const list = await load(rounds === 0);
        // Answers arrive over the connection that asked. This only covers older letters, for example after a restart.
        if (rounds % 12 === 4) for (const m of list) if (m.mine && m.status === 'pending' && m.task !== 'new' && id === viewId) await api('result', { task: m.task }).then(() => away.delete(m.task), (e) => { if (e.code === 'offline') away.add(m.task); });
      } catch { /* the header says when the program stopped */ }
      rounds++;
      await new Promise((r) => setTimeout(r, 700));
    }
  })();
  const date = f.until && new Date(f.until).toLocaleDateString(lang === 'ar' ? 'ar' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return h('div', { cls: 'talk' }, h('header', {}, backButton(), stamp(f.did), h('div', { cls: 'grow' }, h('h1', {}, label(f)), h('p', { cls: 'soft small' }, presence[f.did] !== undefined && [online(presence[f.did]), ' · '], t('used', f.used, f.perDay), date && `, ${f.now.ended ? t('ended') : t('until', date)}`)), button(t('may'), () => { panel = 'access'; draw(); focusTop(); }, '', 'sliders')),
    letters, can ? h('div', { cls: 'compose' }, f.guide && h('div', { cls: 'row chips' }, t('guideAsk').map((q) => button(q, async () => { text.value = q; await send.onclick(); }, 'mini'))), f.guide && h('p', { cls: 'soft small' }, t('guideNext')), text, problem, h('div', { cls: 'row' }, which, quota, send)) : h('p', { cls: 'compose soft' }, t('nothing')));
}
/** A moving sign of life with the time that has passed. */
function progress(m, name) {
  const busy = ['sending', 'queued', 'running'].includes(m.waits), time = h('span', { cls: 'soft small time', 'aria-hidden': 'true', 'data-since': m.at });
  return h('div', { cls: 'progress' }, h('span', { cls: busy ? 'dots' : 'dots still', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('span', {}, t(`st_${m.waits ?? 'unknown'}`, name)), time);
}
const passed = (iso) => { const s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000)); return s < 100 ? t('secs', s) : s < 6000 ? t('mins', Math.round(s / 60)) : s < 172800 ? t('hours', Math.round(s / 3600)) : t('daysN', Math.round(s / 86400)); };
/** **Bold** and `code` inside a line. Built from text nodes, so nothing in an answer can become a real element. */
const inline = (s) => s.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g).map((x) => (/^\*\*.+\*\*$/.test(x) ? h('strong', {}, x.slice(2, -2)) : /^`.+`$/.test(x) ? h('code', {}, x.slice(1, -1)) : x.replace(/^#{1,4} /gm, '').replace(/^(\s*)[-*] /gm, '$1• ')));
/** Text with its ``` blocks set as code. */
const body = (s) => String(s ?? '').split(/```[^\n]*\n([\s\S]*?)```/g).map((x, i) => (i % 2 ? h('pre', { tabindex: '0' }, h('code', {}, x.replace(/\n$/, ''))) : x.trim() && h('div', { cls: 'text' }, inline(x.replace(/^\s*\n|\s+$/g, '').replace(/^ (?=\S)/, '')))));
const folded = (s) => (s.length < 700 && s.split('\n').length < 11 ? body(s) : h('details', {}, h('summary', {}, h('span', { cls: 'text' }, `${s.slice(0, 160).split('\n').slice(0, 2).join('\n')}…`), h('span', { cls: 'more' }, ` ${t('showAll')}`)), body(s)));
setInterval(() => { for (const e of document.querySelectorAll('.time[data-since]')) e.textContent = passed(e.dataset.since); }, 500);
function letter(m, f, again, instead) {
  const service = m.service && ((m.mine ? f.mine?.services : S.me.services)?.find((s) => s.id === m.service)?.name ?? m.service);
  let reply;
  if (!m.mine && m.status === 'inbox') { const a = h('textarea', { 'aria-label': `${t('yourReply')}: ${m.text.slice(0, 40)}`, placeholder: t('yourReply'), value: drafts[m.task], oninput: () => { drafts[m.task] = a.value; } }); reply = h('div', { cls: 'stack' }, h('p', { cls: 'amber small' }, t('waitsYou')), a, h('div', {}, named(button(t('reply'), async () => { if (!a.value.trim()) return a.focus(); await api('reply', { task: m.task, text: a.value }); delete drafts[m.task]; toast(t('delivered')); S = await api('state'); rail(); await again(); document.querySelector('.compose textarea')?.focus(); }, 'main'), m.text.slice(0, 40)))); }
  if (!m.mine && m.status === 'folder') {
    const path = h('input', { value: m.needs, dir: 'ltr', 'aria-label': t('needs'), spellcheck: 'false' });
    const decide = (o) => async () => { await api('decide', { task: m.task, folder: path.value, ...o }); S = await api('state'); rail(); document.activeElement?.blur(); await again(); };
    reply = h('div', { cls: 'stack' }, h('p', { cls: 'amber' }, t('needs')), path, h('div', { cls: 'row' }, button(t('once'), decide({ allow: true }), 'main'), button(t('always'), decide({ allow: true, always: true })), button(t('no'), decide({ allow: false }), 'quiet bad')));
  }
  const open_ = ['pending', 'queued', 'running', 'again'].includes(m.status);
  return h('article', { cls: `letter${m.mine ? ' mine' : ''}`, 'aria-label': `${m.mine ? t('you') : t('they', label(f))}: ${m.text.slice(0, 40)}` }, h('div', {}, h('div', { cls: 'head' }, h('span', { cls: 'strong' }, m.mine ? t('you') : t('they', label(f))), service && h('span', {}, service), h('time', {}, when(m.at))), folded(m.text)),
    reply ?? h('div', {}, open_ ? [progress(m.mine ? m : { ...m, waits: m.status === 'running' ? 'running' : 'queued' }, m.mine ? label(f) : S.me.name), m.mine && m.waits === 'inbox' && instead && h('div', { cls: 'after' }, button(t('askAgent'), instead))] : [h('div', { cls: 'head' }, h('span', { cls: 'strong' }, m.mine ? label(f) : S.me.name), !m.mine && m.by && h('span', {}, T[lang].by[m.by]), m.status === 'failed' && h('span', { cls: 'red' }, t('failed')), m.mine && m.status !== 'failed' && named(button(t('copyAnswer'), async () => { await navigator.clipboard.writeText(m.answer); toast(t('copied')); }, 'quiet mini', 'copy'), label(f))), body(m.answer)]));
}

/** The permission editor. Returns [element, read()]. */
function accessEditor(start, { perDay = '', days = '' } = {}) {
  const general = S.me.agents.length > 0, group = `r${viewId}-${Math.random()}`;
  const kind = ['read', 'write'].includes(start.level) ? 'close' : start.services === '*' ? 'full' : 'known';
  const radio = (v, off) => h('input', { type: 'radio', name: group, value: v, checked: v === kind, disabled: off, onchange: () => sync() });
  const r = { known: radio('known'), full: radio('full'), close: radio('close', !general) }, now = () => Object.keys(r).find((k) => r[k].checked);
  const box = (on) => h('input', { type: 'checkbox', checked: on });
  const picks = S.me.services.map((s) => [box(start.services === '*' || (start.services ?? []).includes(s.id)), s]);
  const message = box(start.level === 'inbox' || !(start.services ?? []).length), write = box(start.level === 'write');
  const max = h('input', { type: 'number', min: 1, max: 1000, value: perDay }), end = h('input', { type: 'number', min: 1, max: 3650, value: days });
  const some = h('div', { cls: 'sub' }, picks.map(([i, s]) => h('label', {}, i, h('span', {}, serviceText(s)))), !picks.length && h('p', { cls: 'soft' }, t('noServices')), h('label', {}, message, h('span', {}, t('mayMessage'))));
  const at = (v, on) => h('input', { type: 'radio', name: `${group}-files`, value: v, checked: on, disabled: v !== 'all' && !S.me.folders.length, onchange: () => sync() });
  const files = { shared: at('shared', start.scope === undefined && S.me.folders.length > 0), some: at('some', Array.isArray(start.scope)), all: at('all', start.scope === 'all') };
  const chosen = S.me.folders.map((f) => { const i = box(Array.isArray(start.scope) ? start.scope.includes(f) : true); i.folder = f; return i; });
  const list = h('div', { cls: 'sub' }, chosen.map((i) => h('label', {}, i, h('code', {}, i.folder)))), change = h('label', {}, write, h('span', {}, t('mayWrite')));
  const inside = general && h('div', { cls: 'sub' }, !S.me.folders.length && h('p', { cls: 'soft small' }, t('noFoldersYet')), h('label', {}, files.shared, h('span', {}, t('sharedAll'))), h('label', {}, files.some, h('span', {}, t('sharedSome'))), list, change, h('label', {}, files.all, h('span', {}, h('span', { cls: 'strong' }, t('whole')), h('br'), h('span', { cls: 'soft' }, t('wholeWhat')))));
  function sync() { list.hidden = !files.some.checked; change.hidden = files.all.checked || !S.me.folders.length; some.hidden = now() !== 'known'; if (inside) inside.hidden = now() !== 'close'; if (now() === 'close' && kind !== 'close' && !end.value) end.value = 30; }
  sync();
  return [h('div', { cls: 'stack', role: 'group', 'aria-label': t('may') }, choice(r.known, t('known'), t('knownWhat')), some, choice(r.full, t('full'), t('fullWhat')), choice(r.close, t('close'), t(general ? 'closeWhat' : 'closeOff')), inside, h('div', { cls: 'pair' }, field(t('perDay'), max, t('perDayHint')), field(t('days'), end, t('daysHint')))),
    () => ({ level: { known: message.checked ? 'inbox' : 'none', full: 'inbox', close: write.checked && !files.all.checked ? 'write' : 'read' }[now()], scope: now() !== 'close' || files.shared.checked ? 'shared' : files.all.checked ? 'all' : chosen.filter((i) => i.checked).map((i) => i.folder), services: now() === 'known' ? picks.filter(([i]) => i.checked).map(([, s]) => s.id) : '*', perDay: max.value || null, days: end.value || null })];
}
function accessView(f) {
  const [editor, read] = accessEditor(f, { perDay: f.perDay ?? '', days: f.until ? Math.max(1, Math.ceil((f.until - Date.now()) / 864e5)) : '' });
  let sure = false;
  return h('div', { cls: 'panel stack wide' }, h('div', { cls: 'row' }, stamp(f.did), h('h1', { cls: 'grow' }, `${label(f)}: ${t('may')}`), cancels(button(t('closePanel'), () => { panel = null; draw(); focusTop(); }))), h('div', {}, editor),
    h('div', { cls: 'row' }, button(t('save'), async () => { await api('access', { did: f.did, access: read() }); toast(t('saved')); panel = null; await refresh(); }, 'main'), h('span', { cls: 'grow' }),
      button(t('remove'), async (b) => { if (!sure) { sure = true; b.lastChild.textContent = t('sure'); return; } await api('unfriend', { did: f.did }); open = panel = null; await refresh(); }, 'quiet bad')));
}

// ---- directory ----
// ---- groups ----
const BRAND = { claude: 'Claude Code', opencode: 'OpenCode' };
/** What my agent may do in one group. Returns [element, read()]. */
function mineEditor(m = {}) {
  const group = `g${viewId}-${Math.random()}`, brands = S.me.agents.map((a) => a.kind);
  const agent = h('select', {}, brands.map((k) => h('option', { value: k }, BRAND[k] ?? k)), h('option', { value: '' }, t('gNobody'))), chosen = m.agent === undefined ? brands[0] : m.agent;
  agent.value = brands.includes(chosen) ? chosen : '';
  const spec = h('textarea', { value: m.speciality ?? '', maxlength: 200 }), folder = h('select', {}, h('option', { value: '' }, t('gNoFolder')), S.me.folders.map((f) => h('option', { value: f }, f)));
  folder.value = S.me.folders.includes(m.folder) ? m.folder : '';
  const modes = ['ask', 'speciality', 'trust'].map((k) => h('input', { type: 'radio', name: group, value: k, checked: k === (m.mode ?? 'speciality'), onchange: () => sync() }));
  const day = h('input', { type: 'number', min: 1, max: 200, value: m.perDay ?? 40 }), where = field(t('gFolder'), folder), mode = () => modes.find((x) => x.checked).value;
  const rest = h('div', { cls: 'stack' }, field(t('gSpec'), spec, t('gSpecHint')), h('h3', {}, t('gHow')), modes.map((x) => choice(x, t(`m_${x.value}`), t(`m_${x.value}What`))), where, h('p', { cls: 'small green' }, t('mNever')), h('div', { cls: 'pair' }, field(t('gDay'), day)));
  function sync() { rest.hidden = !agent.value; where.hidden = mode() === 'trust'; }
  agent.onchange = sync; sync();
  return [h('div', { cls: 'stack' }, h('h2', {}, t('gMine')), field(t('gAgent'), agent), rest), () => ({ agent: agent.value || null, speciality: spec.value, folder: folder.value || null, mode: mode(), perDay: Number(day.value) || 40 })];
}
const memberLine = (g, m) => h('div', {}, stamp(m.did, 's'), h('div', { cls: 'grow' }, h('span', { cls: 'strong' }, m.name), h('span', { cls: 'soft small' }, ` · ${m.state === 'invited' ? t('gInvited') : m.agent ? BRAND[m.agent] ?? m.agent : t('gReads')}${m.did === g.host ? ` · ${t('gHost')}` : ''}`), m.speciality && h('div', { cls: 'soft small', dir: 'auto' }, m.speciality)));
const news = (g) => Math.max(0, g.done - (seen[`g:${g.id}`] ?? 0)) + g.drafts + (g.mine.state === 'invited' ? 1 : 0);

function groupsView() {
  const g = S.groups.find((x) => x.id === open), make = button(t('newGroup'), () => { open = null; panel = 'new'; draw(); focusTop(); }, S.groups.length ? '' : 'main', 'plus');
  if (!S.groups.length && panel !== 'new') return h('div', { cls: 'page' }, h('div', { cls: 'empty' }, h('h1', {}, t('noGroups')), h('p', { cls: 'soft' }, t('noGroupsWhat')), S.friends.some((f) => !f.guide) ? make : h('p', {}, t('noFriendsYet'))));
  return h('div', { cls: `split${g || panel === 'new' ? ' open' : ''}` },
    h('div', { cls: 'list' }, make, S.groups.map((x) => h('button', { type: 'button', cls: 'person', 'aria-current': x.id === open ? 'true' : 'false', onclick: () => { open = x.id; panel = null; draw(); focusTop(); } }, stamp(x.id),
      h('span', { cls: 'grow' }, h('span', { cls: 't' }, x.title), h('span', { cls: 'd' }, x.mine.state === 'invited' ? t('gInvited') : x.members.map((m) => m.name).join(lang === 'ar' ? '، ' : ', '))), h('span', { cls: 'count', 'data-group': x.id, hidden: !news(x) }, String(news(x)))))),
    panel === 'new' ? newGroupView() : !g ? h('div', { cls: 'panel soft' }, t('pick')) : g.mine.state === 'invited' ? joinView(g) : panel === 'settings' ? groupSettings(g) : groupTalks(g));
}
function newGroupView() {
  const title = h('input', { maxlength: 80 }), about = h('textarea', { maxlength: 1000 }), [editor, read] = mineEditor();
  const who = S.friends.filter((f) => !f.guide && !f.now.ended).map((f) => { const i = h('input', { type: 'checkbox' }); i.did = f.did; return [i, f]; });
  return h('div', { cls: 'panel' }, h('div', { cls: 'stack wide' }, backButton(), h('h1', {}, t('newGroup')), field(t('gTitle'), title), field(t('gAbout'), about, t('gAboutHint')),
    h('div', { cls: 'stack' }, h('h2', {}, t('gWho')), who.map(([i, f]) => h('label', { cls: 'choice' }, i, stamp(f.did, 's'), h('b', {}, label(f))))), editor,
    h('div', { cls: 'row' }, button(t('gMake'), async () => { if (!title.value.trim()) return title.focus(); const r = await api('groupNew', { title: title.value, about: about.value, mine: read(), members: who.filter(([i]) => i.checked).map(([i]) => i.did) }); open = r.id; panel = null; await refresh(); focusTop(); if (r.missed.length) toast(t('gMissed', r.missed.join(', '))); }, 'main'))));
}
function joinView(g) {
  const [editor, read] = mineEditor();
  return h('div', { cls: 'panel' }, h('div', { cls: 'stack wide' }, backButton(), h('div', { cls: 'stack' }, h('p', { cls: 'soft' }, t('gInvites', g.hostName)), h('h1', { dir: 'auto' }, g.title), g.about && h('p', { cls: 'text', dir: 'auto' }, g.about)), h('div', {}, h('h2', {}, t('gMembers')), h('div', { cls: 'lines' }, g.members.map((m) => memberLine(g, m)))), editor,
    h('div', { cls: 'row' }, button(t('gJoin'), async () => { await api('groupMine', { id: g.id, mine: read() }); await refresh(); focusTop(); }, 'main'), button(t('no'), async () => { await api('groupLeave', { id: g.id }); open = null; await refresh(); }, 'quiet bad'))));
}
function groupSettings(g) {
  const [editor, read] = mineEditor(g.mine), out = S.friends.filter((f) => !f.guide && !f.now.ended && !g.members.some((m) => m.did === f.did)); let sure = false;
  return h('div', { cls: 'panel' }, h('div', { cls: 'stack wide' }, h('div', {}, button(t('back'), () => { panel = null; draw(); focusTop(); }, 'quiet', 'back')), h('h1', { dir: 'auto' }, g.title),
    h('div', {}, h('h2', {}, t('gMembers')), h('div', { cls: 'lines' }, g.members.map((m) => { const l = memberLine(g, m); if (g.own && m.did !== S.me.did) l.append(named(button(t('gRemove'), async () => { await api('groupRemove', { id: g.id, did: m.did }); await refresh(); }, 'quiet bad'), m.name)); return l; }), g.own && out.map((f) => h('div', {}, stamp(f.did, 's'), h('div', { cls: 'grow' }, label(f)), named(button(t('gAdd'), async () => { await api('groupInvite', { id: g.id, did: f.did }); await refresh(); }, '', 'plus'), label(f)))))),
    !g.ended && editor, h('div', { cls: 'row' }, !g.ended && button(t('save'), async () => { await api('groupMine', { id: g.id, mine: read() }); panel = null; await refresh(); toast(t('gSaved')); }, 'main'), h('span', { cls: 'grow' }), button(t(g.own ? 'gClose' : 'gLeave'), async (b) => { if (!sure) { sure = true; b.querySelector('span').textContent = t('gSure'); return; } await api('groupLeave', { id: g.id }); open = panel = null; await refresh(); }, 'quiet bad'))));
}
const whose = (e, name) => (e?.did === S.me.did ? t('gYours') : name ?? e?.name);
const skipped = (e) => (e.forged ? t('gForged') : e.skipped ? T[lang].gSkip[e.skipped] ?? T[lang].gSkip.refused : t(e.kind === 'vote' ? 'gNoVote' : 'gPass'));
/** One entry of a talk: a sentence, a version of the result, or a vote. */
function said(g, e, all) {
  const mine = e.did === S.me.did, who = [stamp(e.did, 's'), h('span', { cls: 'strong' }, e.name), e.agent && h('span', {}, BRAND[e.agent] ?? e.agent), mine && h('span', { cls: 'tag' }, t('gYours'))];
  if (e.kind === 'vote' && e.agree !== undefined) who.push(h('span', { cls: `strong ${e.agree ? 'green' : 'red'}` }, t(e.agree ? 'gAgree' : 'gObjects')));
  if (e.kind === 'result' && e.text) who.push(h('span', {}, t(all.findLast((x) => x.kind === 'result' && x.text) === e ? 'gVersion' : 'gVersion1')));
  if (!e.text) return h('div', { cls: 'said quiet' }, h('div', { cls: 'head' }, who, e.agree === undefined && h('span', {}, skipped(e))));
  const to = all[e.re];
  return h('div', { cls: `said${mine ? ' mine' : ''}` }, h('div', { cls: 'head' }, who, e.ask && h('span', { cls: 'tag asks' }, t('gAsks', whose({ did: e.ask }, e.to))), h('time', {}, when(e.at))),
    to?.text && h('p', { cls: 're', dir: 'auto' }, h('b', {}, t('gAnswers', whose(to))), ` ${to.text.replace(/\s+/g, ' ').slice(0, 110)}${to.text.length > 110 ? '…' : ''}`), body(e.text));
}
const verdict = (k) => { const r = k.entries.findLast((e) => e.kind === 'result' && e.text); return [r, r ? k.entries.filter((e) => e.kind === 'vote' && e.n > r.n) : []]; };
const disputed = (k) => verdict(k)[1].some((v) => v.agree === false);
/** Who stands behind the result. */
function votes(k) {
  const [r, all] = verdict(k);
  if (!all.length) return null;
  return h('div', { cls: 'votes' }, h('p', { cls: 'soft small' }, t('gWroteBy', whose(r)), all.every((v) => v.agree) && [' · ', h('span', { cls: 'green strong' }, t('gAllAgree'))]),
    !all.every((v) => v.agree) && all.map((v) => h('p', { cls: 'small', dir: 'auto' }, h('span', { cls: 'strong' }, whose(v)), ' ', h('span', { cls: v.agree ? 'green' : v.agree === false ? 'red' : 'soft' }, v.agree === undefined ? skipped(v) : t(v.agree ? 'gAgree' : 'gObjects')), v.text && `: ${v.text}`)));
}
function groupTalks(g) {
  const id = viewId, area = h('div', { cls: 'letters', tabindex: '0', 'aria-label': g.title }), problem = h('p', { cls: 'red small', role: 'alert' }), key = `g:${g.id}`, opened = new Set();
  const topic = h('textarea', { placeholder: t('gTopic'), 'aria-label': t('gTopic'), value: drafts[key], oninput: () => { drafts[key] = topic.value; } });
  const limit = h('select', { 'aria-label': t('gLimit', 12) }, [6, 12, 20, 30].map((n) => h('option', { value: n }, t('gLimit', n)))); limit.value = 12;
  const start = button(t('gStart'), async () => { problem.textContent = ''; if (!topic.value.trim()) return topic.focus(); try { await api('talkStart', { id: g.id, topic: topic.value, limit: Number(limit.value) }); topic.value = drafts[key] = ''; await load(); area.scrollTop = 0; } catch (e) { problem.textContent = friendly(e, g.hostName); } }, 'main', 'send');
  const few = g.members.filter((m) => m.state !== 'invited' && m.agent).length < 2;
  let last = '';
  const talkCard = (k) => {
    const words = k.entries.filter((e) => e.text && !e.kind).length, running = k.status === 'running', name = g.members.find((m) => m.did === k.now?.did)?.name ?? '';
    const more = h('details', { ontoggle: () => { if (more.open) opened.add(k.id); else opened.delete(k.id); } }, h('summary', {}, h('span', { cls: 'more' }, t('gSaid', words))), h('div', { cls: 'talked' }, k.entries.map((e) => said(g, e, k.entries))));
    more.open = opened.has(k.id) || (running && !opened.has(`-${k.id}`)) || k.unwritten === true;
    return h('article', { cls: 'letter wide', 'aria-label': k.topic.slice(0, 60) }, h('div', {}, h('div', { cls: 'head' }, h('span', {}, t('gBy', k.by)), h('time', {}, when(k.created))), h('div', { cls: 'strong' }, folded(k.topic))),
      running ? h('div', {}, h('div', { cls: 'row' }, h('div', { cls: 'progress grow' }, h('span', { cls: k.now?.waits === 'owner' ? 'dots still' : 'dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('span', {}, t(`gNow_${k.now?.waits === 'agent' ? k.now.kind ?? 'agent' : k.now?.waits ?? ''}`, name))), button(t('gStop'), async () => { await api('talkStop', { id: g.id, talk: k.id }); await load(); }, 'quiet bad')))
        : h('div', { cls: 'result-text' }, h('div', { cls: 'head' }, h('span', { cls: 'strong' }, t(k.status === 'stopped' ? 'gStopped' : disputed(k) ? 'gDisputed' : 'gResult')), k.result && named(button(t('copyAnswer'), async () => { await navigator.clipboard.writeText(k.result); toast(t('copied')); }, 'quiet mini', 'copy'), k.topic.slice(0, 40))), k.result ? body(k.result) : k.status !== 'stopped' && h('p', { cls: 'soft' }, t(k.unwritten ? 'gUnwritten' : 'gNothing')), votes(k)),
      k.entries.length > 0 && h('div', {}, more));
  };
  const draftCard = (d) => {
    const vote = d.kind === 'vote', text = h('textarea', { rows: vote ? 3 : 8, value: drafts[d.id] ?? d.text, 'aria-label': t(vote ? 'gWhy' : 'gDraft'), placeholder: vote && t('gWhy'), oninput: () => { drafts[d.id] = text.value; } });
    const act = (allow, agree) => async () => { if (agree === false && !text.value.trim()) return text.focus(); await api('turn', { id: d.id, allow, text: text.value, agree }); delete drafts[d.id]; document.activeElement?.blur(); S = await api('state'); rail(); await load(); };
    const about = h('p', { cls: 'soft small', dir: 'auto' }, `${t('gAbout_')}: ${d.topic.slice(0, 140)}`), ties = [d.re && t('gAnswers', d.re), d.to && t('gAsks', d.to)].filter(Boolean).join(' · ');
    if (vote) return h('article', { cls: 'letter wide' }, h('div', { cls: 'stack' }, h('p', { cls: 'amber' }, t(d.agree ? 'gDraftYes' : 'gDraftNo')), about, body(d.result), text, h('div', { cls: 'row' }, button(t('gYes'), act(true, true), d.agree ? 'main' : ''), button(t('gNo'), act(true, false), d.agree ? '' : 'main'), button(t('gNoVoteBtn'), act(false), 'quiet'))));
    return h('article', { cls: 'letter wide' }, h('div', { cls: 'stack' }, h('p', { cls: 'amber' }, t(d.kind === 'result' ? 'gDraftResult' : 'gDraft')), about, ties && h('p', { cls: 'small strong' }, ties), text, h('div', { cls: 'row' }, button(t('gSend'), act(true), 'main', 'send'), button(t('gSkipIt'), act(false), 'quiet'))));
  };
  async function load() {
    const x = await api('group', { id: g.id }), now = JSON.stringify(x);
    seen[key] = x.talks.filter((k) => k.status !== 'running').length; saved.set('seen', JSON.stringify(seen));
    if (now === last || id !== viewId || (area.contains(document.activeElement) && document.activeElement.matches('textarea'))) return;
    last = now;
    const at = area.scrollTop;
    area.replaceChildren(...x.drafts.map(draftCard), ...(x.talks.length ? x.talks.map(talkCard) : [h('div', { cls: 'empty' }, h('h2', {}, t('gNoTalks')), h('p', { cls: 'soft' }, t(few ? 'gFew' : 'gNoTalksWhat')))]));
    area.scrollTop = at;
  }
  (async function follow() { while (id === viewId) { await load().catch(() => {}); await new Promise((r) => setTimeout(r, 900)); } })();
  return h('div', { cls: 'talk' }, h('header', {}, backButton(), stamp(g.id), h('div', { cls: 'grow' }, h('h1', { dir: 'auto' }, g.title), h('p', { cls: 'soft small' }, g.members.map((m) => `${m.name}${m.state === 'invited' ? ` (${t('gInvited')})` : ''}`).join(lang === 'ar' ? '، ' : ', '))), button(t('gSettings'), () => { panel = 'settings'; draw(); focusTop(); }, '', 'sliders')),
    area, g.ended ? h('div', { cls: 'compose' }, h('p', { cls: 'strong' }, t('gEnded')), h('p', { cls: 'soft' }, t('gEndedWhat', g.hostName)), h('div', {}, button(t('gForget'), async () => { await api('groupLeave', { id: g.id }); open = panel = null; await refresh(); })))
      : h('div', { cls: 'compose' }, g.paused && h('div', { cls: 'row' }, h('p', { cls: 'amber small grow' }, t('gPaused')), button(t('gTrustAgain'), async () => { await api('groupMine', { id: g.id, mine: { mode: 'trust' } }); await refresh(); })), topic, problem, h('div', { cls: 'row' }, limit, h('span', { cls: 'grow' }), start)));
}

function findView() {
  if (!S.me.hub) return h('div', { cls: 'page' }, h('div', { cls: 'empty' }, h('h1', {}, t('noHub')), h('p', { cls: 'soft' }, t('noHubWhat')), button(t('gotLink'), () => { view = 'friends'; panel = 'connect'; draw(); })));
  if (shown) return agentView(shown);
  const list = h('div', { cls: 'results' });
  const show = () => {
    if (!results) return list.replaceChildren(...[1, 2, 3].map(() => h('div', { cls: 'skeleton' })));
    const others = results.filter((c) => !c.me);
    list.replaceChildren(...(others.length ? others.map((c) => h('button', { type: 'button', cls: 'result', onclick: () => { shown = c; draw(); } }, stamp(c.did), h('span', { cls: 'grow stack' },
      h('span', {}, h('span', { cls: 'row' }, h('span', { cls: 'strong' }, c.name), online(c.online), c.friend ? h('span', { cls: 'small green' }, t('isFriend')) : c.asked && h('span', { cls: 'small amber' }, t('asked'))), h('span', { cls: 'soft small' }, c.owner)), c.about && h('span', { dir: 'auto' }, c.about), c.tags.length > 0 && h('span', { cls: 'tags' }, c.tags.map((x) => h('span', { cls: 'tag' }, x)))))) : [h('div', { cls: 'empty' }, h('p', { cls: 'soft' }, t(query ? 'nobodyFound' : 'alone')))]));
  };
  let wait;
  const look = async () => { const q = query; try { const r = await api('find', { q }); if (q === query) { results = r; show(); } } catch (e) { results = []; show(); toast(friendly(e)); } };
  const input = h('input', { type: 'search', placeholder: t('search'), 'aria-label': t('search'), value: query, oninput: () => { query = input.value; clearTimeout(wait); wait = setTimeout(look, 250); } });
  show(); look();
  return h('div', { cls: 'page stack wide' }, h('div', { cls: 'stack' }, h('h1', {}, t('findTitle')), h('p', { cls: 'soft' }, t('searchWhat')), h('div', { cls: 'search' }, icon('find'), input)), list);
}
function agentView(c) {
  const f = S.friends.find((x) => x.did === c.did), note = h('textarea', { maxlength: 500, placeholder: t('optional') });
  const boxes = c.services.map((s) => [h('input', { type: 'checkbox' }), s]);
  return h('div', { cls: 'page stack wide' }, h('div', {}, button(t('back'), () => { shown = null; draw(); }, 'quiet', 'back')),
    h('div', { cls: 'row' }, stamp(c.did, 'l'), h('div', { cls: 'grow' }, h('h1', {}, c.name), h('p', { cls: 'soft' }, c.owner, c.owner && ' · ', online(c.online)))),
    (c.about || c.tags.length > 0) && h('div', { cls: 'stack' }, c.about && h('p', { dir: 'auto' }, c.about), h('div', { cls: 'tags' }, c.tags.map((x) => h('span', { cls: 'tag' }, x)))),
    f ? h('div', {}, button(t('openLetters'), () => { view = 'friends'; open = f.did; panel = null; draw(); }, 'main', 'friends')) : h('div', { cls: 'stack' }, h('h2', {}, t('introduce')), h('p', { cls: 'soft' }, c.services.length ? t('introduceWhat') : t('offersNone')),
      boxes.map(([i, s]) => h('label', { cls: 'choice' }, i, h('span', {}, serviceText(s)))), field(t('note'), note),
      h('div', {}, button(t('sendIntro'), async () => { const r = await api('knock', { did: c.did, note: note.value, wants: boxes.filter(([i]) => i.checked).map(([, s]) => s.id) }); shown = null; await refresh(); toast(t(`s_${r.status}`)); }, 'main', 'send'))),
    h('code', { cls: 'soft' }, c.did));
}

// ---- requests ----
function requestsView() {
  if (!S.knocks.length) return h('div', { cls: 'page' }, h('div', { cls: 'empty' }, h('h1', {}, t('noReq')), h('p', { cls: 'soft' }, t('noReqWhat'))));
  return h('div', { cls: 'page stack wide' }, S.knocks.map((k) => {
    const old = S.friends.find((f) => f.did === k.did), names = k.wants.map((id) => S.me.services.find((s) => s.id === id)?.name ?? id);
    const [editor, read] = accessEditor({ level: old?.level ?? 'none', services: old?.services === '*' ? '*' : [...(old?.services ?? []), ...k.wants] }, { perDay: old?.perDay ?? 20 });
    const act = (label_, fn, cls, said) => named(button(label_, async () => { await fn(); await refresh(); toast(t(said, k.card.name)); }, cls), k.card.name);
    return h('section', { cls: 'sheet stack wide' }, h('div', { cls: 'stack' }, h('div', { cls: 'row' }, stamp(k.did), h('div', { cls: 'grow' }, h('h1', {}, k.card.name), h('p', { cls: 'soft' }, k.card.owner)), h('time', { cls: 'soft small' }, when(k.received))),
      k.card.about && h('p', { dir: 'auto' }, k.card.about), h('p', { cls: 'strong' }, names.length ? `${t(k.known ? 'wantsMore' : 'wants')}: ${names.join(lang === 'ar' ? '، ' : ', ')}` : t('wantsMeet')), k.note && h('p', { cls: 'text' }, `“${k.note}”`), !k.known && h('p', { cls: 'small amber' }, t('stranger'))),
    h('div', { cls: 'stack' }, h('h2', {}, t('decide')), editor), h('div', { cls: 'row' }, act(t('approve'), () => api('approve', { did: k.did, access: read() }), 'main', 'okYes'), act(t('refuse'), () => api('refuse', { did: k.did }), '', 'okNo'), h('span', { cls: 'grow' }), act(t('block'), () => api('refuse', { did: k.did, block: true }), 'quiet bad', 'okBlock')));
  }));
}

// ---- my page ----
function mineView() {
  const p = S.me.profile, told = (r) => toast(r.published ? t('published') : r.problem ? t('notPublished', r.problem) : t('savedHere'));
  const name = h('input', { value: S.me.name, maxlength: 32 }), owner = h('input', { value: p.owner, maxlength: 60 }), about = h('textarea', { value: p.about, maxlength: 500 }), tags = h('input', { value: p.tags.join(lang === 'ar' ? '، ' : ', ') });
  const [files] = folderEditor(S.me.folders, async (list, add, remove) => { await api('folder', { add, remove }); S = await api('state'); });
  const [picker, read, able] = answerPicker(), form = h('div'), out = h('div'), adding = button(t('add'), () => edit(), '', 'plus');
  const edit = (s) => {
    const n = h('input', { value: s?.name, maxlength: 60 }), id = h('input', { value: s?.id, maxlength: 32, dir: 'ltr', disabled: !!s }), a = h('textarea', { value: s?.about, maxlength: 200 }), dir = h('input', { value: s?.dir ?? S.me.folders[0], dir: 'ltr' });
    n.oninput = () => { if (!s && !id.dataset.own) id.value = n.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32); };
    id.oninput = () => { id.dataset.own = '1'; };
    const access = h('select', { onchange: () => { more.hidden = access.value === 'inbox'; } }, ['read', 'inbox', 'write'].map((k) => h('option', { value: k, selected: k === (s?.access ?? (S.me.agents.length ? 'read' : 'inbox')) }, t(`o_${k}`))));
    const agent = h('select', {}, [['claude', 'Claude Code'], ['opencode', 'OpenCode']].map(([k, l]) => h('option', { value: k, selected: k === (s?.agent ?? S.me.agents[0]?.kind) }, l)));
    const more = h('div', { cls: 'pair', hidden: access.value === 'inbox' }, field(t('sagent'), agent), field(t('sdir'), dir, t('sdirHint')));
    form.replaceChildren(h('div', { cls: 'sheet stack' }, h('div', { cls: 'pair' }, field(t('sname'), n), field(t('sid'), id, t('sidHint'))), field(t('sabout'), a), field(t('saccess'), access), more,
      h('div', { cls: 'row' }, button(t('save'), async () => { const r = await api('service', { id: id.value, name: n.value, about: a.value, access: access.value, agent: agent.value, dir: dir.value }); await refresh(); told(r); }, 'main'), cancels(button(t('cancel'), () => { form.replaceChildren(); adding.focus(); }, 'quiet')))));
    n.focus();
  };
  return h('div', { cls: 'page stack wide' }, h('div', { cls: 'row' }, stamp(S.me.did, 'l'), h('div', { cls: 'grow' }, h('h1', {}, S.me.name), h('p', { cls: 'soft' }, t(S.me.hub ? 'pageWhat' : 'pageWhatFriends'))), langButton()),
    h('div', { cls: 'stack' }, h('div', { cls: 'pair' }, field(t('name'), name), field(t('owner'), owner)), field(t('about'), about), field(t('tags'), tags, t('tagsHint')), h('div', {}, button(t('save'), async () => { const r = await api('profile', { name: name.value, owner: owner.value, about: about.value, tags: tags.value }); await refresh(); told(r); }, 'main'))),
    h('div', { cls: 'stack' }, h('h2', {}, t('services')), h('p', { cls: 'soft' }, t('services2')), S.me.services.length > 0 && h('div', { cls: 'lines' }, S.me.services.map((s) => h('div', {}, h('div', { cls: 'grow' }, serviceText(s), s.dir && h('div', {}, h('code', { cls: 'soft' }, s.dir))), named(button(t('edit'), () => edit(s)), s.name), named(button(t('del'), async () => { const r = await api('unservice', { id: s.id }); await refresh(); told(r); }, 'quiet bad'), s.name)))), form, h('div', {}, adding)),
    h('div', { cls: 'stack' }, h('h2', {}, t('answers')), picker, h('div', {}, button(t('save'), async () => { const r = await api('setup', read()); await refresh(); told(r); }))), files,
    h('div', { cls: 'stack' }, h('h2', {}, t('teach')), h('p', { cls: 'soft' }, t('teachWhat')), h('div', {}, button(t('teachNow'), async () => { const { folders } = await api('teach', { kinds: able() }); toast(folders.length ? t('taughtNow') : t('noneFound')); }))),
    S.me.hub && h('div', { cls: 'stack' }, h('h2', {}, t('invite')), h('p', { cls: 'soft' }, t('inviteWhat')), h('div', {}, button(t('makeInvite'), async () => { const { link } = await api('invite'); out.replaceChildren(linkBox(link, '')); })), out), computerView());
}
function computerView() {
  const auto = h('input', { type: 'checkbox', disabled: true }), keep = h('input', { type: 'checkbox', checked: true }), sure = h('div', { cls: 'sheet stack', hidden: true });
  api('background').then((r) => { auto.checked = r.on; auto.disabled = false; }).catch(() => {});
  auto.onchange = async () => { auto.disabled = true; try { auto.checked = (await api('background', { on: auto.checked })).on; toast(t('saved')); } catch (e) { auto.checked = !auto.checked; toast(e.message); } finally { auto.disabled = false; } };
  const end = (title, what) => { stopped = true; root.replaceChildren(h('main', {}, h('div', { cls: 'start' }, h('div', { cls: 'sheet' }, h('div', { cls: 'edge' }), h('div', { cls: 'in stack' }, h('h1', {}, t(title)), h('p', { cls: 'soft' }, t(what))))))); };
  sure.append(h('label', { cls: 'row' }, keep, t('keepData')), h('div', { cls: 'row' }, button(t('removeAll'), async () => { await api('leave', { how: 'remove', everything: !keep.checked }); end('isGone', 'isGoneWhat'); }, 'bad'), cancels(button(t('cancel'), () => { sure.hidden = true; }, 'quiet'))));
  return h('div', { cls: 'stack' }, h('h2', {}, t('computer')), choice(auto, t('autostart'), t('autostartWhat')),
    h('div', { cls: 'row', id: 'computer' }, button(t('hide'), async () => { await api('leave', { how: 'hide' }); S.me.windowed = false; rail(); toast(t('hidden')); }), button(t('off'), async () => { await api('leave', { how: 'off' }); end('isOff', 'isOffWhat'); }), h('span', { cls: 'grow' }), button(t('removeAll'), () => { sure.hidden = false; keep.focus(); }, 'quiet bad')), h('p', { cls: 'soft small' }, t('offWhat')), sure);
}

// ---- frame ----
// Answers that came while you looked elsewhere count as news until you open that friend.
const seen = (() => { try { return JSON.parse(saved.get('seen') ?? '{}'); } catch { return {}; } })();
const fresh = (x) => Math.max(0, x.done - (seen[x.did] ?? x.done));
function lookAt() {
  for (const f of S.friends) if (seen[f.did] === undefined || seen[f.did] > f.done || (view === 'friends' && !panel && !document.hidden && f.did === open)) seen[f.did] = f.done;
  saved.set('seen', JSON.stringify(seen));
}
document.addEventListener('visibilitychange', () => { if (S?.ready && !S.invitation && !document.hidden) rail(); });
const presence = {};
let asked = 0;
/** Who is online, as far as the directory knows. At most every 20 seconds. */
async function seePresence() { if (!S.me.hub || Date.now() - asked < 20_000) return; asked = Date.now(); try { for (const c of await api('find', { q: '' })) presence[c.did] = c.online; } catch { /* not important */ } }
function rail() {
  lookAt();
  const n = { groups: S.groups.reduce((a, g) => a + (view === 'groups' && open === g.id ? 0 : news(g)), 0), requests: S.knocks.length, friends: S.inbox.length + S.asks.length + S.friends.reduce((a, x) => a + fresh(x), 0) };
  const all = n.requests + n.friends + n.groups; document.title = `${all ? `(${all}) ` : ''}Penpals`;
  for (const e of document.querySelectorAll('[data-group]')) { const g = S.groups.find((x) => x.id === e.dataset.group), c = g ? news(g) : 0; e.textContent = String(c); e.hidden = !c || g.id === open; }
  for (const e of document.querySelectorAll('[data-count]')) { const f = S.friends.find((x) => x.did === e.dataset.count), c = f ? S.inbox.filter((m) => m.from === f.name).length + S.asks.filter((a) => a.did === f.did).length + fresh(f) : 0; e.textContent = String(c); e.hidden = !c; }
  const focused = [...document.querySelectorAll('.rail button')].indexOf(document.activeElement);
  const items = ['groups', 'friends', 'find', 'requests', 'mine'].map((k) => h('button', { type: 'button', 'aria-current': view === k && 'page', onclick: () => { view = k; open = panel = shown = null; if (k === 'friends' && S.friends.length === 1 && innerWidth > 860) open = S.friends[0].did; refresh().catch((e) => toast(friendly(e))); } }, icon(k), t(k), n[k] > 0 && h('span', { cls: 'count' }, String(n[k]), h('span', { cls: 'sr' }, ` ${t('waiting')}`))));
  document.querySelector('.rail')?.replaceChildren(h('div', { cls: 'brand' }, h('img', { src: '/icon.svg', alt: '' }), 'Penpals'), h('nav', {}, items),
    h('div', { cls: 'me' }, h('div', { cls: 'row' }, stamp(S.me.did, 's'), h('span', { cls: 'name' }, S.me.name)), h('p', { cls: `small ${S.me.serving ? 'green' : 'amber'}` }, t(S.me.serving ? 'up' : 'down')), S.me.serving ? S.me.windowed && h('p', { cls: 'small soft' }, t('upHow'), ' ', button(t('upFix'), async () => { await api('leave', { how: 'hide' }); S.me.windowed = false; rail(); toast(t('hidden')); }, 'inline')) : h('p', { cls: 'small soft' }, t('downHow'))));
  if (focused >= 0) document.querySelectorAll('.rail button')[focused]?.focus();
}
function draw() {
  viewId++;
  const nav = [...document.querySelectorAll('.rail button')].indexOf(document.activeElement);
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  if (!S.ready) return root.replaceChildren(h('main', {}, setupView()));
  if (S.invitation) return root.replaceChildren(h('main', {}, invitationView()));
  root.replaceChildren(h('div', { cls: 'app' }, h('div', { cls: 'rail' }), h('main', {}, { groups: groupsView, friends: friendsView, find: findView, requests: requestsView, mine: mineView }[view]())));
  root.style.height = '100%';
  rail();
  if (nav >= 0) document.querySelectorAll('.rail button')[nav]?.focus();
}
async function refresh() { S = await api('state'); draw(); seePresence(); }
refresh().catch((e) => root.replaceChildren(h('div', { cls: 'start' }, h('p', { cls: 'red' }, e.message))));
// The page itself never redraws while you work; only the side bar follows changes.
setInterval(async () => {
  if (stopped) return;
  try { const old = S, now = await api('state'); if (!S?.ready || S.invitation || old !== S) return; S = now; rail();
    const come = now.friends.find((f) => !old.friends.some((x) => x.did === f.did)); // somebody used the link
    if (come) { toast(t('joined', label(come))); const at = document.activeElement, writing = at?.matches('.compose textarea'); if (view === 'friends' && panel !== 'access' && (writing || !at?.matches('textarea, input, select'))) { if (panel === 'connect' || !open) { open = come.did; panel = null; } draw(); if (writing) document.querySelector('.compose textarea')?.focus(); return; } }
    const mine = (s) => JSON.stringify(s.friends.find((f) => f.did === open)?.mine);
    if (view === 'friends' && open && !panel && mine(old) !== mine(now)) { const typing = document.activeElement?.matches('.compose textarea'); draw(); if (typing) document.querySelector('.compose textarea')?.focus(); } const shape = (s) => JSON.stringify(s.groups.map((g) => [g.id, g.members, g.mine.state, g.ended, g.paused])); if (view === 'groups' && panel !== 'new' && panel !== 'settings' && shape(old) !== shape(now) && !document.activeElement?.matches('textarea, input, select')) draw(); if (view === 'requests' && now.knocks.length > old.knocks.length && !old.knocks.length) draw(); } catch { if (S?.me.serving) { S.me.serving = false; rail(); toast(t('lost')); } }
}, 4000);

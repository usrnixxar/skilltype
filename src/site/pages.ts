import { COURSES } from './lessons';
import { halfTable, INSCRIPT_KEYS, keyboard, KRUTI_KEYS, krutiTable, URDU_KEYS, urduTable } from './keyboard';

/**
 * The reading pages of the site. The build writes each one as a plain HTML file, together with sitemap.xml,
 * so search engines read the same words as people do without running any script.
 */
export const SITE = 'https://skilltype.in';
export interface Page {
  path: string; lang: 'en' | 'hi'; title: string; description: string; h1: string; lead: string;
  play?: { href: string; label: string; image: string; alt: string; note: string };
  body: string; faq?: [string, string][]; game?: { name: string; image: string; languages: string[] }; 
  /** The script of this page, `strip` for the level and goal under the header, `hidden` for pages that search engines skip. */
  script?: 'speedTest' | 'lessonPage' | 'progressPage'; strip?: boolean; hidden?: boolean;
}
const COSMIC = '/?play=cosmic', FIGHTER = '/fighter/', EXPRESS = '/express/';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const LINKS: [string, string][] = [
  ['/typing-lessons/', 'Typing lessons'], ['/typing-games/', 'All typing games'], ['/typing-speed-test/', 'Typing speed test'], ['/hindi-typing-game/', 'Hindi typing game'], ['/kruti-dev-keyboard/', 'Kruti Dev keyboard chart'],
  ['/urdu-typing-game/', 'Urdu typing game'], ['/typing-games-for-kids/', 'Typing games for kids'], ['/games/cosmic-keys/', 'Cosmic Keys'], ['/games/typing-fighter/', 'Typing Fighter'], ['/games/word-express/', 'Word Express'],
];
const card = (href: string, image: string, name: string, text: string) => `<li><a href="${href}"><img src="${image}" alt="" width="1280" height="800" loading="lazy"><h3>${name}</h3><p>${text}</p></a></li>`;
const CARDS = {
  cosmic: card('/games/cosmic-keys/', '/game-cosmic-keys.svg', 'Cosmic Keys', 'Type the word on each ship to shoot it down. Every wave is faster.'),
  fighter: card('/games/typing-fighter/', '/game-typing-fighter.webp', 'Typing Fighter', 'Words are your weapon. Shoot ghosts, beat bots or fight a friend.'),
  express: card('/games/word-express/', '/game-word-express.webp', 'Word Express', 'Break the rocks on the track in English, Hindi or Urdu.'),
};

export const PAGES: Page[] = [
  {
    path: '/typing-games/', lang: 'en', strip: true, title: 'Free Typing Games Online: English, Hindi, Urdu | SkillType',
    description: 'Play free typing games online to improve speed and accuracy. Shoot ships, fight ghosts or drive a train in English, Hindi (Kruti Dev) and Urdu. Try without login.',
    h1: 'Free typing games online', lead: 'Three games that turn typing practice into play. Start any of them right now without a login, and come back with a free account to play every level.',
    body: `<ul class="games">${CARDS.cosmic}${CARDS.fighter}${CARDS.express}</ul>
<h2>Which typing game should you play?</h2>
<table><thead><tr><th>Game</th><th>Best for</th><th>Languages</th><th>Modes</th></tr></thead><tbody>
<tr><td><a href="/games/cosmic-keys/">Cosmic Keys</a></td><td>Building speed wave by wave</td><td>English</td><td>Arcade, practice</td></tr>
<tr><td><a href="/games/typing-fighter/">Typing Fighter</a></td><td>Typing under pressure, playing with friends</td><td>English</td><td>Solo, bots, online, private rooms</td></tr>
<tr><td><a href="/games/word-express/">Word Express</a></td><td>Learning Hindi and Urdu typing</td><td>English, Hindi, Urdu</td><td>12 stations</td></tr></tbody></table>
<h2>How typing games improve your speed</h2>
<p>Typing fast is a habit of the fingers. You get it by typing many short words correctly, again and again, until you stop thinking about where each key is. A game gives you a reason to repeat the same movement a hundred times, and it shows at once when a finger goes to the wrong key.</p>
<p>Start slower than you want to. A player at 95% accuracy gets faster every week. A player who rushes at 80% keeps practising the mistakes too.</p>
<h2>A 15 minute practice plan</h2>
<ol><li><b>3 minutes:</b> take the <a href="/typing-speed-test/">typing speed test</a> and note your WPM and accuracy.</li><li><b>10 minutes:</b> play one game. Look at the screen, not at your hands.</li><li><b>2 minutes:</b> write down the keys that you missed most, and type words with those letters slowly.</li></ol>`,
    faq: [['Are the games free?', 'Yes. The games and the account are free.'], ['Do I need to log in?', 'Not to try them. The first waves of Cosmic Keys, the first level and the first bot of Typing Fighter, and the first station of Word Express open without a login. A free login opens the rest.'], ['Can I play on a phone?', 'Yes. All three games work in a phone browser with the on-screen keyboard. For learning to touch type, use a real keyboard.']],
  },
  {
    path: '/typing-lessons/', lang: 'en', title: 'Free Typing Lessons: English, Kruti Dev, Urdu | SkillType', strip: true, script: 'lessonPage',
    description: 'Learn touch typing free, a few keys at a time. Step by step typing lessons for English, Hindi Kruti Dev, Hindi InScript and Urdu. No login needed.',
    h1: 'Typing lessons', lead: 'Learn the keyboard a few keys at a time, in the language you need.',
    body: `<div id="lesson" class="test" hidden></div><div id="lessons"><nav class="course-tabs" aria-label="Courses">${COURSES.map(c => `<a href="#${c.id}"><strong>${c.name}</strong><small id="n-${c.id}">${c.units.reduce((n, u) => n + u.lessons.length, 0)} lessons</small><i><b id="b-${c.id}"></b></i></a>`).join('')}</nav>
<div>${COURSES.map(c => { let n = 0; return `<section class="course" id="c-${c.id}"><h2>${c.name}</h2><p>${c.about}</p>${c.units.map(u => `<h3>${u.name}</h3><ol class="lesson-list" start="${n + 1}">${u.lessons.map(l => `<li><a href="#${l.id}"><span class="no">${++n}</span><span class="ti"${l.kind === 'keys' && c.lang !== 'en' ? ` lang="${c.lang}"` : ''}>${esc(l.title)}</span><span class="st"></span><span class="go">Start</span></a></li>`).join('')}</ol>`).join('')}</section>`; }).join('')}</div></div>
<div class="under"><h2>How the lessons work</h2><ol><li>Put your index fingers on F and J. Both keys have a small bump.</li><li>Type what you see. The next key lights up on the keyboard, with the finger that should press it.</li><li>Each lesson adds two or three keys, then mixes them with the keys that you already know and ends with real words.</li><li>You get one to three stars for accuracy. Go on when you have two.</li></ol>
<p>Hindi and Urdu lessons need no font and no change to your keyboard: keep it on English. See the <a href="/kruti-dev-keyboard/">Kruti Dev chart</a> for all keys on one page.</p></div>`,
    faq: [['Are the typing lessons free?', 'Yes, all of them, and they open without a login.'], ['How long does it take to learn touch typing?', 'Most people know where the keys are after one or two weeks with 15 minutes a day. Speed then grows with practice.'], ['Should I learn Kruti Dev or InScript?', 'Learn the one that your office or exam asks for. If nobody asks for Kruti Dev, InScript is the better choice, because it writes Unicode Hindi everywhere.'], ['Is my progress saved?', 'Yes, in this browser. If you use another computer, the stars do not move with you.']],
  },
  {
    path: '/progress/', lang: 'en', title: 'Your Typing Progress | SkillType', description: 'Your typing level, speed, accuracy, daily goal and badges on SkillType.', strip: true, script: 'progressPage', hidden: true,
    h1: 'Your progress', lead: 'Everything you type in lessons, tests and games counts here.',
    body: `<p class="note" id="guest-note" hidden>You are not logged in, so this is the progress of this browser. <a href="/?login=home">Log in</a> to keep your own.</p><div id="progress" class="progress"><noscript>This page needs JavaScript.</noscript></div>
<p class="note">Speed and accuracy in the header come from lessons and tests. Progress is kept in this browser.</p>`,
  },
  {
    path: '/typing-speed-test/', lang: 'en', title: 'Typing Speed Test: English, Hindi Kruti Dev, Urdu | SkillType',
    description: 'Free typing speed test for 1, 3 or 5 minutes. Check your WPM and accuracy in English, Hindi (Kruti Dev or InScript) and Urdu. No login needed.',
    h1: 'Typing speed test', lead: 'Check your typing speed in words per minute. The clock starts with your first key.', script: 'speedTest',
    body: `<section class="test" id="test" aria-label="Typing speed test"><noscript>The test needs JavaScript. Please turn it on in your browser.</noscript></section>
<h2>How your speed is counted</h2>
<p>One word is counted as five key presses, including spaces. So your speed is the number of correct key presses, divided by five, divided by the minutes of the test. Accuracy is the share of your key presses that were correct. A wrong key does not move you forward: press the right one to continue.</p>
<h2>What is a good typing speed?</h2>
<table><thead><tr><th>Speed</th><th>What it means</th></tr></thead><tbody><tr><td>Below 20 WPM</td><td>You are still looking for the keys. Learn the home row first.</td></tr><tr><td>20 to 35 WPM</td><td>Enough for everyday work, and the range where practice helps most.</td></tr><tr><td>35 to 50 WPM</td><td>Comfortable. Many typing jobs and tests ask for a speed in this range.</td></tr><tr><td>Above 50 WPM</td><td>Fast. Work on accuracy and longer tests now.</td></tr></tbody></table>
<p>If you are preparing for an exam, read its official notice for the speed, the font and the way mistakes are counted, because each exam has its own rule.</p>
<h2>Hindi typing test: Kruti Dev or InScript?</h2>
<p>Choose the layout that you will use in real work. Kruti Dev follows the old typewriter, and InScript is the standard Hindi layout of computers and phones. You do not have to install a font or change your keyboard for this test: keep it on English and press the keys of the layout. The next key is always shown below the text. See the <a href="/kruti-dev-keyboard/">Kruti Dev keyboard chart</a> if you do not know the keys yet.</p>`,
    faq: [['Is the typing speed test free?', 'Yes, and you can take it as often as you like without a login.'], ['Do I get a certificate?', 'Yes. After the test press Get certificate, write your name and download the picture. It shows a practice result, not an official exam result.'], ['Is my result saved?', 'Your best speed and your typing time are kept in this browser and shown on the Progress page.'], ['Can I take the Hindi or Urdu test on a phone?', 'The Hindi and Urdu tests need a real keyboard. On a phone you can take the English test, or play Word Express in Hindi and Urdu with its own on-screen keys.']],
  },
  {
    path: '/hindi-typing-game/', lang: 'hi', title: 'Hindi Typing Game: Kruti Dev और InScript, Free | SkillType',
    description: 'फ्री Hindi typing game ऑनलाइन खेलें। Kruti Dev या InScript कीबोर्ड से शब्द टाइप करें और ट्रेन के आगे के पत्थर तोड़ें। बिना लॉगिन और बिना फॉन्ट इंस्टॉल किए।',
    h1: 'हिन्दी टाइपिंग गेम (Kruti Dev और InScript)', lead: 'Word Express में हिन्दी शब्द टाइप करके ट्रेन के रास्ते के पत्थर तोड़िए। खेलते-खेलते कृति देव या इनस्क्रिप्ट कीबोर्ड याद हो जाता है।',
    play: { href: EXPRESS + '?lang=hi', label: 'हिन्दी में खेलें', image: '/game-word-express.webp', alt: 'Word Express: पटरी पर पत्थरों की ओर जाती ट्रेन', note: 'पहला स्टेशन बिना लॉगिन के खुलता है।' },
    body: `<h2>गेम कैसे खेलें</h2><ol><li>भाषा में हिन्दी चुनें, फिर कीबोर्ड चुनें: <b>Kruti Dev</b> या <b>InScript</b>।</li><li>कंप्यूटर का कीबोर्ड English पर ही रहने दें। कोई फॉन्ट इंस्टॉल नहीं करना है।</li><li>पत्थर पर लिखा शब्द टाइप करें। अगली कुंजी स्क्रीन पर दिखती है।</li><li>आठ शब्द पूरे करने पर ट्रेन अगले स्टेशन पहुँचती है। हर स्टेशन पर गति बढ़ती है।</li></ol>
<h2>Kruti Dev या InScript, कौन सा सीखें?</h2>
<table><thead><tr><th></th><th>Kruti Dev</th><th>InScript</th></tr></thead><tbody><tr><th>आधार</th><td>पुराने हिन्दी टाइपराइटर जैसा</td><td>कंप्यूटर और फोन का मानक हिन्दी कीबोर्ड</td></tr><tr><th>छोटी इ की मात्रा</th><td>अक्षर से पहले टाइप होती है</td><td>अक्षर के बाद टाइप होती है</td></tr><tr><th>आधे अक्षर</th><td>हर आधे अक्षर की अपनी कुंजी</td><td>अक्षर के बाद हलन्त</td></tr><tr><th>किसके लिए</th><td>जिन दफ्तरों और परीक्षाओं में कृति देव माँगा जाता है</td><td>वेबसाइट, ईमेल और यूनिकोड में काम</td></tr></tbody></table>
<p>किसी परीक्षा की तैयारी कर रहे हैं तो उसकी आधिकारिक सूचना में देखें कि कौन सा कीबोर्ड माँगा गया है, और शुरू से उसी पर अभ्यास करें।</p>
<h2>हिन्दी टाइपिंग की गति कैसे बढ़ाएँ</h2><ul class="text"><li>पहले सात दिन केवल सही टाइप करने पर ध्यान दें, गति पर नहीं।</li><li>बीच की पंक्ति की कुंजियाँ पहले याद करें: Kruti Dev में <b>क, त, ह, स, र</b> और <b>ा, े, ि, ी, य</b>।</li><li>रोज़ 15 मिनट काफी हैं, लेकिन रोज़।</li><li>हफ्ते में एक बार <a href="/typing-speed-test/?lang=hi">हिन्दी टाइपिंग टेस्ट</a> देकर अपनी गति लिख लें।</li></ul>
<h2>InScript कीबोर्ड चार्ट</h2><p>गेम में काम आने वाली कुंजियाँ। ऊपर पीला अक्षर Shift के साथ आता है। Kruti Dev के लिए <a href="/kruti-dev-keyboard/">कृति देव कीबोर्ड चार्ट</a> देखें।</p>${keyboard(INSCRIPT_KEYS, 'hi', 'InScript Hindi keyboard')}`,
    faq: [['क्या यह हिन्दी टाइपिंग गेम फ्री है?', 'हाँ। पहला स्टेशन बिना लॉगिन के खेल सकते हैं। फ्री लॉगिन करने पर सभी 12 स्टेशन खुल जाते हैं।'], ['क्या Kruti Dev फॉन्ट इंस्टॉल करना होगा?', 'नहीं। गेम कृति देव की कुंजियाँ खुद समझता है। कीबोर्ड English पर रखें।'], ['क्या फोन पर हिन्दी में खेल सकते हैं?', 'हाँ। फोन पर गेम के अपने हिन्दी बटन आते हैं। Kruti Dev का अभ्यास कंप्यूटर के कीबोर्ड पर ही करें।']],
  },
  {
    path: '/kruti-dev-keyboard/', lang: 'hi', title: 'Kruti Dev Keyboard Chart: Hindi Typing Keys | SkillType',
    description: 'Kruti Dev 010 keyboard chart हिन्दी में। हर अक्षर, मात्रा और आधे अक्षर की कुंजी देखें, फिर फ्री Hindi typing game में अभ्यास करें।',
    h1: 'Kruti Dev कीबोर्ड चार्ट', lead: 'Kruti Dev 010 में हर हिन्दी अक्षर, मात्रा और आधे अक्षर की कुंजी। नीचे का सफेद अक्षर सीधे और ऊपर का पीला अक्षर Shift के साथ आता है।',
    body: `${keyboard(KRUTI_KEYS, 'hi', 'Kruti Dev keyboard')}<p class="note">फोन पर चार्ट को दाएँ-बाएँ खिसकाएँ।</p>
<p><a class="play" href="${EXPRESS}?lang=hi">गेम में अभ्यास करें</a></p>
<h2>हर अक्षर की कुंजी</h2><p>कुछ अक्षर दो कुंजियों से बनते हैं: पहले आधा अक्षर, फिर खड़ी रेखा के लिए <kbd>K</kbd>। “ऊ” की कोई सीधी कुंजी नहीं है: <kbd>Alt</kbd> दबाए रखकर नंबर पैड पर 0197 टाइप करें।</p>${krutiTable()}
<h2>आधे अक्षर</h2>${halfTable()}
<h2>तीन नियम जो सबसे ज्यादा काम आते हैं</h2><ol><li><b>छोटी इ पहले:</b> “कि” के लिए पहले <kbd>F</kbd> और फिर <kbd>D</kbd> दबाएँ।</li><li><b>आधा अक्षर और खड़ी रेखा:</b> “ख” के लिए <kbd>[</kbd> और फिर <kbd>K</kbd>।</li><li><b>ओ की मात्रा:</b> “को” के लिए <kbd>D</kbd> <kbd>K</kbd> <kbd>S</kbd>।</li></ol>
<h2>Kruti Dev और Unicode में फर्क</h2><p>Kruti Dev एक फॉन्ट है। उसमें लिखा पाठ असल में अंग्रेज़ी के अक्षर हैं, जो उस फॉन्ट में हिन्दी दिखते हैं। इसलिए फॉन्ट हटाते ही “भारत” की जगह “Hkkjr” दिखता है। Unicode में लिखी हिन्दी हर कंप्यूटर और फोन पर हिन्दी ही रहती है।</p>`,
    faq: [['Kruti Dev में “क्ष”, “त्र” और “ज्ञ” कैसे लिखें?', 'क्ष के लिए Shift+[ और फिर K, त्र के लिए = और ज्ञ के लिए Shift+K दबाएँ।'], ['Kruti Dev में “श्र” की कुंजी कौन सी है?', 'Shift+J।'], ['अभ्यास कहाँ करें?', 'Word Express में हिन्दी और Kruti Dev चुनें। गेम हर शब्द की अगली कुंजी दिखाता है, इसलिए चार्ट रटने की ज़रूरत नहीं पड़ती।']],
  },
  {
    path: '/urdu-typing-game/', lang: 'en', title: 'Urdu Typing Game with Phonetic Keyboard, Free | SkillType',
    description: 'Play a free Urdu typing game online. Type Urdu words on the phonetic keyboard to break the rocks in front of the train. Keyboard chart included, no login to start.',
    h1: 'Urdu typing game', lead: 'Learn the Urdu phonetic keyboard by playing. Type the Urdu word on the rock before the train reaches it.',
    play: { href: EXPRESS + '?lang=ur', label: 'Play in Urdu', image: '/game-word-express.webp', alt: 'Word Express: a train on a track with rocks ahead', note: 'The first station opens without a login.' },
    body: `<p class="ur" lang="ur" dir="rtl">پتھر پر لکھا ہوا لفظ ٹائپ کریں اور ٹرین کا راستہ صاف کریں۔</p>
<h2>How to play</h2><ol><li>Choose Urdu. Keep the keyboard of your computer on English. There is nothing to install.</li><li>Type the word on the rock. The next key is shown on the screen.</li><li>Eight words bring the train to the next station. There are 12 stations, and the words become longer on the way.</li></ol>
<h2>Urdu phonetic keyboard chart</h2><p>On a phonetic keyboard most letters sit on the English key with a similar sound: <b lang="ur">ب</b> is on B and <b lang="ur">م</b> is on M. The white letter needs no Shift, and the yellow letter above it needs Shift. The layout follows the CRULP phonetic keyboard.</p>${keyboard(URDU_KEYS, 'ur', 'Urdu phonetic keyboard')}
<h2>Every letter and its key</h2>${urduTable()}
<h2>Letters that people mix up</h2><ul class="text"><li><b lang="ur">ح</b> is on H without Shift, and <b lang="ur">ھ</b>, as in <span lang="ur">پھل</span>, is on H with Shift.</li><li><b lang="ur">ہ</b> has its own key, O.</li><li><b lang="ur">ی</b> is on I, and <b lang="ur">ے</b> is on Y.</li></ul>`,
    faq: [['Do I need an Urdu keyboard?', 'No. An ordinary English keyboard is enough, because the game turns each key into the Urdu letter.'], ['Can I test my Urdu typing speed?', 'Yes. Choose Urdu in the typing speed test.'], ['Does it work on a phone?', 'Yes. On a phone the game shows its own Urdu keys.']],
  },
  {
    path: '/typing-games-for-kids/', lang: 'en', title: 'Typing Games for Kids: Free and Fun Practice | SkillType',
    description: 'Free typing games for kids and students. Short words, clear pictures and an easy speed to learn the keyboard in English, Hindi or Urdu. Try without login.',
    h1: 'Typing games for kids', lead: 'Short words, bright pictures and a speed that children can follow. A good start for school computer class or ten minutes at home.',
    play: { href: EXPRESS + '?lang=en', label: 'Start with Word Express', image: '/game-word-express.webp', alt: 'Word Express: a train on a track with rocks ahead', note: 'The first station opens without a login. Choose the Easy speed in the settings.' },
    body: `<h2>Which game first?</h2><ul class="games">${CARDS.express}${CARDS.cosmic}${CARDS.fighter}</ul>
<h2>Tips for parents and teachers</h2><ul class="text"><li><b>Begin with two fingers on F and J.</b> Both keys have a small bump, so a child can find them without looking.</li><li><b>Ten minutes is enough.</b> Stop while it is still fun.</li><li><b>Praise accuracy.</b> Speed comes by itself when the right finger finds the key.</li><li><b>Use a real keyboard.</b> Tapping on a phone does not teach where the fingers go.</li><li><b>Mix the languages.</b> Word Express has the same game in English, Hindi and Urdu.</li></ul>
<h2>In a classroom</h2><p>Let the class take the one minute <a href="/typing-speed-test/">typing speed test</a> on the first day and again after four weeks. In Typing Fighter two students can meet in a private room with a five digit room ID and type against each other. That mode needs a login for both players.</p>`,
    faq: [['What do the games show?', 'Cartoon action only: space ships, ghosts, bots and a train that breaks rocks.'], ['Can my child play without an account?', 'Yes, the first part of every game opens without one. An account is needed for the later levels, saved scores and playing against others.'], ['Is there a chat?', 'No. Players cannot write messages to each other.']],
  },
  {
    path: '/games/cosmic-keys/', lang: 'en', title: 'Cosmic Keys: Space Typing Game, Play Free | SkillType',
    description: 'Cosmic Keys is a free space typing game. Type the word on each ship to shoot it down before it lands, survive the waves and raise your WPM. First 3 waves without login.',
    h1: 'Cosmic Keys', lead: 'A space shooter that you play with words. Ships come down the screen, each one carrying a word. Type it and your ship does the shooting.',
    game: { name: 'Cosmic Keys', image: '/game-cosmic-keys.svg', languages: ['en'] },
    play: { href: COSMIC, label: 'Play Cosmic Keys', image: '/game-cosmic-keys.svg', alt: 'Cosmic Keys: a space ship firing at words', note: 'The first 3 waves are free without a login.' },
    body: `<h2>How to play</h2><ol><li>Type the first letter of a word to aim at that ship.</li><li>Type the rest. Every correct letter is a shot.</li><li>Destroy the ships before they reach you. The next wave has more of them, and they are faster.</li></ol>
<h2>What it trains</h2><p>The words come down in different places, so your eyes learn to read the next word while your fingers finish the last one. That is the skill behind a high WPM on real text. Combos reward clean typing: a wrong key ends the combo, so accuracy is worth more than rushing.</p>
<h2>With a free account</h2><ul class="text"><li>Play all the waves and the practice mode.</li><li>Save your score and compare it on the daily and weekly leaderboards.</li><li>The weekly competition runs from Sunday to Saturday, Indian time.</li></ul>`,
  },
  {
    path: '/games/typing-fighter/', lang: 'en', title: 'Typing Fighter: Multiplayer Typing Battle Game | SkillType',
    description: 'Typing Fighter is a free typing battle game. Shoot ghosts, fight 20 bots from 10 to 80 WPM, or challenge a friend online with a room ID. Solo and bot demo without login.',
    h1: 'Typing Fighter', lead: 'Two fighters, one keyboard each. Every word that you finish is a shot, so the faster typist wins.',
    game: { name: 'Typing Fighter', image: '/game-typing-fighter.webp', languages: ['en'] },
    play: { href: FIGHTER, label: 'Play Typing Fighter', image: '/game-typing-fighter.webp', alt: 'Typing Fighter: a fighter shooting ghosts at night', note: 'The first level and the first bot are free without a login.' },
    body: `<h2>Four ways to play</h2><table><thead><tr><th>Mode</th><th>What you do</th></tr></thead><tbody><tr><td>Solo</td><td>Ghosts come closer with every second. 20 levels, from 12 to 70 WPM, and three hits for the whole run.</td></tr><tr><td>Bot</td><td>A duel with one of 20 bots. The first types at 10 WPM and the last at 80 WPM.</td></tr><tr><td>Multiplayer</td><td>Find a player who is online now and fight.</td></tr><tr><td>Private room</td><td>Create a room, send the five digit ID to a friend and play against each other.</td></tr></tbody></table>
<h2>Tips to win</h2><ul class="text"><li>Finish the word that you have started. Changing your mind costs more time than a slow word.</li><li>In solo mode keep the Space key for an emergency: it clears all ghosts, but only three times.</li><li>Move up to the next bot when you win three times in a row.</li></ul>
<h2>On a phone</h2><p>Turn the phone sideways to play on the full screen. If you connect a real keyboard, you can close the on-screen one in the game.</p>`,
  },
  {
    path: '/games/word-express/', lang: 'en', title: 'Word Express: English, Hindi, Urdu Typing Game | SkillType',
    description: 'Word Express is a free typing game in English, Hindi (Kruti Dev, InScript) and Urdu. Type the word to break the rock in front of the train. First station without login.',
    h1: 'Word Express', lead: 'A bullet train, a track full of rocks and a word on each of them. Every letter fires a shot, and the last one blows the rock away.',
    game: { name: 'Word Express', image: '/game-word-express.webp', languages: ['en', 'hi', 'ur'] },
    play: { href: EXPRESS, label: 'Play Word Express', image: '/game-word-express.webp', alt: 'Word Express: a train on a track with rocks ahead', note: 'The first station of every language is free without a login.' },
    body: `<h2>One game, three languages</h2><table><thead><tr><th>Language</th><th>Keyboard</th><th>Learn more</th></tr></thead><tbody><tr><td>English</td><td>QWERTY</td><td><a href="/typing-games/">Typing games</a></td></tr><tr><td>Hindi</td><td>Kruti Dev or InScript</td><td><a href="/hindi-typing-game/">Hindi typing game</a>, <a href="/kruti-dev-keyboard/">Kruti Dev chart</a></td></tr><tr><td>Urdu</td><td>Phonetic</td><td><a href="/urdu-typing-game/">Urdu typing game</a></td></tr></tbody></table>
<h2>How to play</h2><ol><li>Choose a language, a keyboard and a speed.</li><li>Type the word on the next rock. The word is coloured as you type, and the next key is shown.</li><li>Clear eight rocks to reach the station. The train has three lives, and a rock that you miss takes one.</li></ol>
<h2>Nothing to install</h2><p>For Hindi and Urdu you do not need a font or another keyboard setting. The game reads the English keys and writes the Hindi or Urdu letter for you. If your computer is already set to InScript or an Urdu keyboard, that works too.</p>`,
  },
];

const json = (o: unknown) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
/** The tags that WhatsApp, Facebook and X show when somebody shares a link. */
export const shareTags = (path: string, title: string, description: string) => `<link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="website"><meta property="og:site_name" content="SkillType"><meta property="og:url" content="${SITE}${path}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${SITE}/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="SkillType: free typing games in English, Hindi and Urdu">
<meta name="twitter:card" content="summary_large_image">`;

const NAV: [string, string][] = [['/typing-lessons/', 'Lessons'], ['/typing-speed-test/', 'Tests'], ['/typing-games/', 'Games'], ['/progress/', 'Progress']];
const STARS = Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 173 + 31) % 1200}" cy="${(i * 67 + 11) % 190}" r="${i % 4 ? 1.1 : 1.9}"/>`).join('');
const SKY = `<svg class="sky" viewBox="0 0 1200 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="#fff" opacity=".65">${STARS}</g><path d="M0 200V168q120-46 260-18t270 4 260-22 220 18 190-12v62z" fill="#0b2b59"/><circle cx="465" cy="56" r="24" fill="#f6a04a"/><ellipse cx="465" cy="58" rx="42" ry="8" fill="none" stroke="#ffd9a8" stroke-width="3" transform="rotate(-16 465 58)"/></svg>`;
/** The rocket climbs with the level: from the ground to the planet. */
const AVATAR = `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><clipPath id="av"><circle cx="60" cy="60" r="60"/></clipPath></defs><g clip-path="url(#av)"><path fill="#123a73" d="M0 0h120v120H0z"/><path fill="#1d5aa6" d="M0 62h120v58H0z"/><g fill="#fff"><circle cx="24" cy="26" r="1.6"/><circle cx="42" cy="12" r="1.2"/><circle cx="98" cy="50" r="1.5"/><circle cx="18" cy="56" r="1.2"/></g><circle cx="92" cy="22" r="11" fill="#f6a04a"/><path d="M0 104q30-14 62-6t58-4v26H0z" fill="#f28c28"/><g id="h-rocket" transform="translate(0 26)"><path d="M60 78l-7-6h14z" fill="#ffd166"/><path d="M48 66l-9 11 12-3zM72 66l9 11-12-3z" fill="#e4572e"/><path d="M60 24c11 9 14 24 12 48H48c-2-24 1-39 12-48z" fill="#f4f8ff"/><path d="M60 24c5 4 8.6 9 10.5 15h-21C51.4 33 55 28 60 24z" fill="#f28c28"/><circle cx="60" cy="50" r="6" fill="#123a73" stroke="#9cc4f2" stroke-width="2.5"/></g></g></svg>`;
const ICON = {
  speed: '<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M7 31a16 16 0 1 1 30 0" fill="none" stroke="#3b6ba8" stroke-width="5" stroke-linecap="round"/><path d="M7 31a16 16 0 0 1 20-21" fill="none" stroke="#f9a03f" stroke-width="5" stroke-linecap="round"/><path d="M22 27l9-10" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><circle cx="22" cy="27" r="4" fill="#fff"/></svg>',
  accuracy: '<svg viewBox="0 0 44 44" aria-hidden="true"><rect x="5" y="7" width="34" height="30" rx="7" fill="#2c6fbd"/><rect x="5" y="7" width="34" height="25" rx="7" fill="#dcebff"/><path d="M14 19l6 6 11-12" fill="none" stroke="#1f9d61" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  time: '<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M12 5h20M12 39h20" stroke="#f9a03f" stroke-width="4" stroke-linecap="round"/><path d="M14 7h16c0 9-5 11-5 15s5 6 5 15H14c0-9 5-11 5-15s-5-6-5-15z" fill="#dcebff"/><path d="M17 35c1-5 5-6 5-9 0 3 4 4 5 9zM17.5 13h9c-1 3-4.5 4-4.5 7 0-3-3.5-4-4.5-7z" fill="#f28c28"/></svg>',
};
const STRIP = `<section class="strip" aria-label="Your progress"><div class="in"><a class="avatar" href="/progress/#levels" aria-label="Levels">${AVATAR}</a>
<div class="level"><i id="h-bar"></i><strong id="h-level">Trainee (1/5)</strong><span id="h-left">400 XP to go</span></div>
<dl><div>${ICON.speed}<dt>Avg. speed</dt><dd><span id="h-wpm">--</span> <small>WPM</small></dd></div><div>${ICON.accuracy}<dt>Avg. accuracy</dt><dd id="h-acc">--</dd></div><div>${ICON.time}<dt>Typing time</dt><dd id="h-time">--</dd></div></dl>
<div class="goal" id="h-ring"><div><span>Daily goal</span><strong id="h-today">00:00</strong><label><span class="sr">Minutes a day</span><select id="h-goal">${[5, 10, 15, 30, 60].map(m => `<option value="${m}"${m === 15 ? ' selected' : ''}>of ${m} min</option>`).join('')}</select></label></div></div></div></section>`;
const header = (path: string, strip = false) => `<header class="top${strip ? ' tall' : ''}">${SKY}<div class="in"><div class="brand"><a class="logo" href="/"><img src="/skillence-academy-logo.png" alt="" width="54" height="54"><span>Skillence <b>Academy</b></span></a><a class="home" href="/">« SkillType home</a></div>
<div class="bar"><nav aria-label="Main">${NAV.map(([h, n]) => `<a href="${h}"${h === path || (h === '/typing-games/' && path.startsWith('/games/')) ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav><div class="login" id="h-login"><a class="join" href="/?login=guest">Sign up free</a><a href="/?login=home">Log in</a></div></div></div></header>${strip ? STRIP : ''}`;
const FOOTER = `<footer><div class="in"><nav aria-label="Footer"><a href="/">Home</a>${LINKS.map(([h, n]) => `<a href="${h}">${n}</a>`).join('')}</nav><span>SkillType by <a href="https://skillence.in">Skillence Academy</a></span></div></footer>`;
const HEAD = `<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#071429">
<link rel="icon" href="/favicon.ico?v=3" sizes="16x16 32x32 48x48"><link rel="icon" type="image/png" href="/favicon.png?v=3" sizes="512x512"><link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3">`;

/** `scripts` are the addresses of the header script and the page's own script. */
export function renderPage(p: Page, css: string, scripts: string[] = []): string {
  const url = SITE + p.path, hi = p.lang === 'hi';
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'SkillType', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: p.h1, item: url }] };
  const game = p.game && { '@context': 'https://schema.org', '@type': ['VideoGame', 'WebApplication'], name: p.game.name, url, description: p.description, image: SITE + p.game.image, inLanguage: p.game.languages, applicationCategory: 'GameApplication', operatingSystem: 'Any', gamePlatform: 'Web browser', offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' } };
  const top = `<h1>${p.h1}</h1><p class="lead">${p.lead}</p>`;
  return `<!doctype html>
<html lang="${p.lang}"><head>${HEAD}
<title>${esc(p.title)}</title><meta name="description" content="${esc(p.description)}">
${p.hidden ? '<meta name="robots" content="noindex">' : ''}${shareTags(p.path, p.title, p.description)}
${json(crumbs)}${game ? json(game) : ''}
<style>${css}</style></head>
<body>${header(p.path, p.strip)}<main><div class="in">
${p.play ? `<div class="hero"><div>${top}<a class="play" href="${p.play.href}">${p.play.label}</a><p class="note">${p.play.note}</p></div><div class="pic"><img src="${p.play.image}" alt="${esc(p.play.alt)}" width="1280" height="800"></div></div>` : top}
${p.body}
${p.faq ? `<section class="faq"><h2>${hi ? 'सवाल और जवाब' : 'Questions and answers'}</h2>${p.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>` : ''}
</div></main>${FOOTER}${scripts.map(x => `<script type="module" src="${x}"></script>`).join('')}</body></html>
`;
}
export const notFound = (css: string) => `<!doctype html>
<html lang="en"><head>${HEAD}<title>Page not found | SkillType</title><meta name="robots" content="noindex"><style>${css}</style></head>
<body>${header('')}<main><div class="in"><h1>This page does not exist</h1><p class="lead">The address may have a typing mistake. Happens to the best of us.</p><a class="play" href="/">Go to the games</a><ul class="more">${LINKS.map(([h, n]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ul></div></main>${FOOTER}</body></html>
`;
export const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', ...PAGES.filter(p => !p.hidden).map(p => p.path)].map(path => `  <url><loc>${SITE}${path}</loc></url>`).join('\n')}
</urlset>
`;
export const HOME = {
  title: 'SkillType: Free Typing Games in English, Hindi and Urdu',
  description: 'Play free online typing games to improve your typing speed and accuracy in English, Hindi (Kruti Dev, InScript) and Urdu. Try every game without a login.',
  data: json({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'SkillType', url: SITE + '/', inLanguage: ['en', 'hi', 'ur'], publisher: { '@type': 'Organization', name: 'Skillence Academy', url: 'https://skillence.in' } }),
  /** For readers that do not run scripts. */
  plain: `<noscript><h1>Free typing games in English, Hindi and Urdu</h1><p>SkillType has free online typing games: Cosmic Keys, Typing Fighter and Word Express. The games need JavaScript.</p><ul>${LINKS.map(([h, n]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ul></noscript>`,
};

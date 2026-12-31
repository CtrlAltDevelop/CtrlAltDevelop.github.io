// Persian and English. Elements remember their key, so switching language redraws them mid-game.
import xoStrings from './games/xo.strings.js';
import rpsStrings from './games/rps.strings.js';
import drawStrings from './games/draw.strings.js';
import snakeStrings from './games/snake.strings.js';
import fourStrings from './games/four.strings.js';
import fiveStrings from './games/five.strings.js';
import flipStrings from './games/flip.strings.js';
import dotsStrings from './games/dots.strings.js';
import memoryStrings from './games/memory.strings.js';
import sticksStrings from './games/sticks.strings.js';
import mancalaStrings from './games/mancala.strings.js';
import shipsStrings from './games/ships.strings.js';
import diceStrings from './games/dice.strings.js';
import numberStrings from './games/number.strings.js';
import nimStrings from './games/nim.strings.js';
import chompStrings from './games/chomp.strings.js';
import domineeringStrings from './games/domineering.strings.js';
import obstructStrings from './games/obstruct.strings.js';
import clobberStrings from './games/clobber.strings.js';
import breakthroughStrings from './games/breakthrough.strings.js';
import floodStrings from './games/flood.strings.js';
import minesStrings from './games/mines.strings.js';
import isolationStrings from './games/isolation.strings.js';
import mathStrings from './games/math.strings.js';
import chessStrings from './games/chess.strings.js';
import soccerStrings from './games/soccer.strings.js';
import poolStrings from './games/pool.strings.js';
import partyStrings from './games/party.strings.js';
import featureStrings from './features.strings.js';

// key: [Persian, English]
export const STRINGS = {
  pick: ['کدام بازی را می‌خواهی؟', 'Which game do you want?'],
  switch: ['English', 'فارسی'],
  sendLink: ['این لینک را برای دوستت بفرست', 'Send this link to your friend'],
  copy: ['کپی لینک', 'Copy link'],
  copied: ['کپی شد ✓', 'Copied ✓'],
  copyByHand: ['لینک را دستی کپی کن', 'Copy the link by hand'],
  share: ['اشتراک‌گذاری', 'Share'],
  roomCode: ['کد اتاق', 'Room code'],
  codeHint: ['کد اتاق دوستت', "Friend's room code"],
  join: ['ورود', 'Join'],
  badCode: ['این کد اتاق درست نیست', 'That is not a valid room code'],
  reconnecting: ['در حال اتصال دوباره...', 'Reconnecting...'],
  waitingHost: ['منتظر باز شدن اتاق... دوستت باید صفحه را باز نگه دارد', 'Waiting for the room... your friend needs to have the page open'],
  roomFull: ['این اتاق پر است', 'This room is full'],
  where: ['کجا بازی می‌کنید؟', 'Where are you playing?'],
  onlineMode: ['آنلاین', 'Online'],
  against: ['با کی بازی می‌کنی؟', 'Who do you play with?'],
  withFriend: ['👥 با دوست', '👥 A friend'],
  withRobot: ['🤖 با ربات', '🤖 The robot'],
  botLevel: ['ربات چقدر قوی باشد؟', 'How strong is the robot?'],
  botEasy: ['آسان', 'Easy'],
  botNormal: ['معمولی', 'Normal'],
  robotName: ['ربات', 'Robot'],
  localMode: ['همین وای‌فای', 'Same Wi-Fi'],
  localFailed: ['وصل نشد. هر دو روی یک وای‌فای باشید، یا حالت آنلاین را انتخاب کنید', 'Could not connect. Join the same Wi-Fi, or make an online room'],
  qrLabel: ['کد QR لینک دعوت', 'QR code of the invite link'],
  howTo: ['❓ آموزش بازی', '❓ How to play'],
  gotIt: ['فهمیدم، برویم', "Got it, let's play"],
  theme: ['حالت روشن یا تیره', 'Light or dark mode'],
  sound: ['صدا', 'Sound'],
  yourName: ['اسم تو', 'Your name'],
  playingWith: ['بازی با {name}', 'Playing with {name}'],
  changeGame: ['عوض کردن بازی', 'Change game'],
  micAsk: ['برای حرف زدن با دوستت، اجازهٔ میکروفون بده. بعد از وصل شدن صدایت را می‌شنود و هر وقت خواستی می‌توانی بی‌صدا کنی.', 'Allow the microphone to talk with your friend. They hear you once connected, and you can mute at any time.'],
  micAllow: ['🎤 اجازه می‌دهم', '🎤 Allow'],
  micLater: ['فعلاً نه', 'Not now'],
  micBlocked: ['دسترسی مسدود است. از تنظیمات مرورگر (کنار آدرس سایت) میکروفون را روی «مجاز» بگذار و صفحه را دوباره باز کن.', 'The microphone is blocked. Allow it in the browser settings (next to the address), then reload.'],
  micUnsupported: ['این مرورگر میکروفون ندارد. اگر لینک داخل تلگرام یا اینستاگرام باز شده، آن را در Safari یا Chrome باز کن.', 'This browser has no microphone. If the link opened inside Telegram or Instagram, open it in Safari or Chrome.'],
  noRoute: ['اتصال مستقیم برقرار نمی‌شود. VPN را خاموش کنید یا هر دو به یک Wi-Fi وصل شوید.', 'Cannot connect directly. Turn off any VPN, or put both phones on the same Wi-Fi.'],
  you: ['تو', 'You'],
  friendName: ['حریف', 'Opponent'],
  seeBoard: ['دیدن صفحه', 'See the board'],
  reactBravo: ['آفرین!', 'Bravo!'],
  reactLaugh: ['هاها!', 'Haha!'],
  reactWow: ['واو!', 'Wow!'],
  reactSad: ['ای بابا', 'Oh no'],
  reactAngry: ['حرصم گرفت', 'Grr!'],
  reactFire: ['آتیشی!', 'On fire!'],
  reactHurry: ['زود باش!', 'Hurry up!'],
  reactLove: ['دمت گرم', 'Love it'],
  catFamous: ['معروف‌ها', 'Classics'],
  catAction: ['سریع و مهمانی', 'Quick and party'],
  catStrategy: ['فکری', 'Strategy'],
  catPuzzle: ['معما و شانس', 'Puzzle and luck'],
  shipsMine: ['کشتی‌های من', 'My fleet'],
  meterPoints: ['امتیاز', 'Points'],
  meterLeft: ['باقی‌مانده', 'Left'],
  meterRoom: ['جای حرکت', 'Room to move'],
  meterPieces: ['مهره‌های مانده', 'Pieces left'],
  bombInfo: ['💣 تو: {mine} — حریف: {theirs}', '💣 You: {mine} — opponent: {theirs}'],
  versionButton: ['تازه‌ها · نسخهٔ {v}', 'What\'s new · v{v}'],
  whatsNew: ['تازه‌ها', 'What\'s new'],
  changes: ['نسخهٔ ۱٫۴٫۰\n• ۱۴ بازی گروهی با یک گوشی، بدون اتاق و اتصال: پانتومیم، حدس کلمه، جاسوس، مافیا و بیشتر\n\nنسخهٔ ۱٫۳٫۰\n• بازی با ربات در هر ۲۷ بازی، آسان یا معمولی، حتی بدون اینترنت\n• سه بازیِ تازه: شطرنج، فوتبالِ مهره‌ای و بیلیارد\n• برای هر بازی حالت‌ها و قدرت‌های تازه\n• بهترینِ ۵، مدال، آواتار، شرط و رکوردِ دو نفره\n• در نبرد کشتی خودت کشتی‌ها را می‌چینی\n• ری‌اکت‌های تازه و منوی جدید\n\nنسخهٔ ۱٫۲٫۰\n• جدولِ امتیاز، ساعتِ مسابقه و صفحهٔ نتیجه\n• پرسشِ دسترسی به میکروفون هنگامِ باز شدنِ سایت', 'Version 1.4.0\n• 14 group games on one phone, with no room and no connection: charades, word on your forehead, spy, mafia and more\n\nVersion 1.3.0\n• Play against a robot in all 27 games, easy or normal, even with no internet\n• Three new games: chess, disc football and billiards\n• New modes and powers in every game\n• Best of 5, medals, avatars, bets and a head-to-head record\n• Place your own ships in Battleship\n• New reactions and a new menu\n\nVersion 1.2.0\n• Scoreboard, match clock and result window\n• The microphone question when the site opens'],
  back: ['بازگشت به منو', 'Back to menu'],
  again: ['دوباره', 'Play again'],
  connecting: ['در حال اتصال...', 'Connecting...'],
  waiting: ['منتظر حریف...', 'Waiting for your friend...'],
  noLibrary: ['کتابخانه اتصال بارگذاری نشد. اینترنت را بررسی کن.', 'The connection library did not load. Check your internet.'],
  roomGone: ['این اتاق دیگر باز نیست', 'This room is no longer open'],
  peerError: ['خطا در اتصال: {type}', 'Connection error: {type}'],
  left: ['ارتباط با حریف قطع شد', 'Your opponent disconnected'],
  score: ['تو {mine} — حریف {theirs}', 'You {mine} — Opponent {theirs}'],
  teamScore: ['امتیاز تیم: {mine}', 'Team score: {mine}'],
  micOff: ['🎤 روشن کردن میکروفون', '🎤 Turn on microphone'],
  micOn: ['🔊 میکروفون باز است', '🔊 Microphone on'],
  micMuted: ['🔇 بی‌صدا', '🔇 Muted'],
  hear: ['🔈 شنیدن صدای حریف', '🔈 Hear your opponent'],
  micWait: ['چت صوتی بعد از وصل شدن دوستت فعال می‌شود.', 'Voice chat turns on once your friend joins.'],
  callFailed: ['تماس صوتی برقرار نشد', 'The voice call failed'],
  noMic: ['به میکروفون دسترسی نداریم. اجازهٔ مرورگر را بررسی کن.', 'No microphone access. Check the browser permission.'],
  won: ['بردی!', 'You won!'],
  lost: ['باختی', 'You lost'],
  tie: ['مساوی شد', 'Draw'],
  yourTurn: ['نوبت توست', 'Your turn'],
  foeTurn: ['نوبت حریف', "Opponent's turn"],
  yourTurnAs: ['نوبت توست (تو: {mark})', 'Your turn (you: {mark})'],
  foeTurnAs: ['نوبت حریف (تو: {mark})', "Opponent's turn (you: {mark})"],
  cell: ['خانه {n} {v}', 'Cell {n} {v}'],
  options: ['⚙️ تنظیمات بازی', '⚙️ Game options'],
  optNewMatch: ['شروع بازی تازه', 'Start a new match'],
  optHostOnly: ['سازندهٔ اتاق تنظیمات را عوض می‌کند؛ از بازی بعد اعمال می‌شود', 'The room maker changes these; they apply from the next match'],
  optNext: ['از بازی بعد اعمال می‌شود', 'Applies from the next match'],
  offerUndo: ['↩️ برگشت حرکت', '↩️ Take back'],
  offerDraw: ['🤝 پیشنهاد مساوی', '🤝 Offer a draw'],
  resign: ['🏳️ تسلیم', '🏳️ Resign'],
  resignSure: ['برای تسلیم دوباره بزن', 'Tap again to resign'],
  offeredUndo: ['حریف می‌خواهد حرکتش را برگرداند', 'Your opponent asks to take a move back'],
  offeredDraw: ['حریف پیشنهاد مساوی می‌دهد', 'Your opponent offers a draw'],
  offerSent: ['پیشنهاد فرستاده شد', 'Offer sent'],
  accept: ['قبول', 'Accept'],
  decline: ['رد', 'Decline'],
  clockMine: ['تو {time}', 'You {time}'],
  clockFoe: ['حریف {time}', 'Opponent {time}'],
  // Each game owns its own strings.
  ...xoStrings,
  ...rpsStrings,
  ...drawStrings,
  ...snakeStrings,
  ...fourStrings,
  ...fiveStrings,
  ...flipStrings,
  ...dotsStrings,
  ...memoryStrings,
  ...sticksStrings,
  ...mancalaStrings,
  ...shipsStrings,
  ...diceStrings,
  ...numberStrings,
  ...nimStrings,
  ...chompStrings,
  ...domineeringStrings,
  ...obstructStrings,
  ...clobberStrings,
  ...breakthroughStrings,
  ...floodStrings,
  ...minesStrings,
  ...isolationStrings,
  ...mathStrings,
  ...chessStrings,
  ...soccerStrings,
  ...poolStrings,
  ...partyStrings,
  ...featureStrings,
};

let lang = 'fa';
try { if (localStorage.getItem('lang') === 'en') lang = 'en'; } catch { /* private mode or tests */ }

// A parameter written as [key, params] is translated too.
export function t(key, params = {}, use = lang) {
  const text = STRINGS[key]?.[use === 'en' ? 1 : 0] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, name) => {
    const v = params[name];
    return Array.isArray(v) ? t(v[0], v[1], use) : String(v ?? '');
  }).trim();
}

const args = (el) => JSON.parse(el.dataset.args ?? '{}');

function redraw(el) {
  const { i18n, label, hint } = el.dataset;
  if (i18n !== undefined) el.textContent = t(i18n, args(el));
  if (label) el.setAttribute('aria-label', t(label, args(el)));
  if (hint) el.placeholder = t(hint);
}

export function setText(el, key, params = {}) {
  Object.assign(el.dataset, { i18n: key, args: JSON.stringify(params) });
  redraw(el);
}

export function apply(root = document) {
  root.querySelectorAll('[data-i18n],[data-label],[data-hint]').forEach(redraw);
}

export function toggle() {
  lang = lang === 'fa' ? 'en' : 'fa';
  try { localStorage.setItem('lang', lang); } catch { /* the choice lasts for this page only */ }
  show();
}

export function show() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  apply();
}

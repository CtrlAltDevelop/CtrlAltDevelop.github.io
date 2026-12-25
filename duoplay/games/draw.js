// [Persian, English, category, difficulty 1-3]. Add new words at the end.
const LIST = [
  ['خانه', 'house', 'object', 1],
  ['درخت', 'tree', '', 1],
  ['ماهی', 'fish', 'animal', 1],
  ['خورشید', 'sun', '', 1],
  ['ماشین', 'car', 'object', 1],
  ['گربه', 'cat', 'animal', 1],
  ['کتاب', 'book', 'object', 1],
  ['ساعت', 'clock', 'object', 1],
  ['هواپیما', 'plane', 'object', 2],
  ['سیب', 'apple', 'food', 1],
  ['دوچرخه', 'bicycle', 'object', 2],
  ['چتر', 'umbrella', 'object', 1],
  ['فیل', 'elephant', 'animal', 2],
  ['قایق', 'boat', 'object', 1],
  ['عینک', 'glasses', 'object', 2],
  ['گل', 'flower', '', 1],
  ['موز', 'banana', 'food', 1],
  ['توپ', 'ball', 'object', 1],
  ['ابر', 'cloud', '', 1],
  ['ماه', 'moon', '', 1],
  ['ستاره', 'star', '', 1],
  ['کوه', 'mountain', '', 2],
  ['دریا', 'sea', '', 2],
  ['پروانه', 'butterfly', 'animal', 2],
  ['خرگوش', 'rabbit', 'animal', 2],
  ['مار', 'snake', 'animal', 1],
  ['شتر', 'camel', 'animal', 3],
  ['زرافه', 'giraffe', 'animal', 3],
  ['لاک‌پشت', 'turtle', 'animal', 2],
  ['عنکبوت', 'spider', 'animal', 2],
  ['هشت‌پا', 'octopus', 'animal', 3],
  ['پنگوئن', 'penguin', 'animal', 3],
  ['بستنی', 'ice cream', 'food', 2],
  ['پیتزا', 'pizza', 'food', 2],
  ['هندوانه', 'watermelon', 'food', 2],
  ['هویج', 'carrot', 'food', 2],
  ['قارچ', 'mushroom', 'food', 2],
  ['کیک', 'cake', 'food', 1],
  ['کلید', 'key', 'object', 2],
  ['قفل', 'lock', 'object', 2],
  ['قیچی', 'scissors', 'object', 2],
  ['مسواک', 'toothbrush', 'object', 2],
  ['چراغ', 'lamp', 'object', 2],
  ['تلفن', 'phone', 'object', 2],
  ['دوربین', 'camera', 'object', 2],
  ['گیتار', 'guitar', 'object', 3],
  ['طبل', 'drum', 'object', 2],
  ['تاج', 'crown', 'object', 2],
  ['کلاه', 'hat', 'object', 1],
  ['کفش', 'shoe', 'object', 2],
  ['جوراب', 'sock', 'object', 2],
  ['نردبان', 'ladder', 'object', 2],
  ['پل', 'bridge', 'object', 2],
  ['چادر', 'tent', 'object', 2],
  ['آتش', 'fire', '', 2],
  ['رنگین‌کمان', 'rainbow', '', 3],
  ['آدم‌برفی', 'snowman', '', 3],
  ['بادبادک', 'kite', 'object', 2],
  ['موشک', 'rocket', 'object', 2],
  ['ربات', 'robot', 'object', 3],
  ['روح', 'ghost', '', 2],
  ['قلب', 'heart', '', 1],
  ['چشم', 'eye', '', 1],
  ['دست', 'hand', '', 2],
  ['قطار', 'train', 'object', 2],
  ['بالگرد', 'helicopter', 'object', 3],
  ['تخم‌مرغ', 'egg', 'food', 1],
  ['نان', 'bread', 'food', 1],
  ['انگور', 'grapes', 'food', 2],
  ['توت‌فرنگی', 'strawberry', 'food', 2],
  ['آناناس', 'pineapple', 'food', 3],
  ['ساندویچ', 'sandwich', 'food', 3],
  ['پنیر', 'cheese', 'food', 3],
];
export const WORDS = LIST.map(([fa, en]) => [fa, en]);
export const CATEGORY = LIST.map(([, , category]) => category);
export const LEVEL = LIST.map(([, , , level]) => level);

// Forgives Arabic letter forms, spaces and half-spaces.
export const normalize = (text) =>
  text.toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\s‌]/g, '');

// Either language counts, so two players can use different ones.
export const isCorrect = (guess, pair) => pair.some((word) => normalize(guess) === normalize(word));

export const isLine = (l) =>
  Array.isArray(l) && l.length === 4 && l.every((n) => Number.isFinite(n) && n >= 0 && n <= 1);

export const ROUND_SECONDS = 60;
export const INK = 6; // total stroke length, in canvas widths
export const COLORS = ['#111', '#e5484d', '#30a46c', '#3e63dd'];

// A quick guess is worth more: 4 points at once, 1 in the last seconds.
export const points = (left) => 1 + Math.floor(left / 20);

// A word that fits and was not drawn yet; once every fitting one was, those start over.
function freshWord(used, random, category, level) {
  const fits = (i) => (category === 'all' || CATEGORY[i] === category) && (!level || LEVEL[i] === level);
  const all = WORDS.map((_, i) => i).filter(fits);
  const open = all.filter((i) => !used.includes(i));
  const from = open.length ? open : all;
  return [from[Math.floor(random() * from.length)], open.length ? used : used.filter((i) => !fits(i))];
}

// `used` lists the words already drawn, so none repeats, whatever category is picked next.
export function nextWord(used, random = Math.random, category = 'all', level = 0) {
  const [word, kept] = freshWord(used, random, category, level);
  return [word, [...kept, word]];
}

// One easy, one medium and one hard word to choose from. None counts as used until it is taken.
export function offer(used, random = Math.random, category = 'all') {
  let kept = used;
  const choices = [1, 2, 3].map((level) => {
    const [word, rest] = freshWord(kept, random, category, level);
    kept = rest;
    return word;
  });
  return [choices, kept];
}

export const WORD_MAX = 20;

// A player's own word, cleaned up, or null when it cannot be used.
export function ownWord(text) {
  if (typeof text !== 'string') return null;
  const word = text.trim().replace(/\s+/g, ' ').slice(0, WORD_MAX);
  return normalize(word).length >= 2 ? word : null;
}

// One letter added, missing or different.
const oneEdit = (a, b) => {
  const [short, long] = a.length <= b.length ? [[...a], [...b]] : [[...b], [...a]];
  if (long.length - short.length > 1) return false;
  const at = long.findIndex((c, i) => c !== short[i]);
  if (at < 0) return false;
  return short.slice(short.length === long.length ? at + 1 : at).join('') === long.slice(at + 1).join('');
};

export const isClose = (guess, pair) => pair.some((word) => oneEdit(normalize(guess), normalize(word)));

// In the one-line challenge every stroke must start where the last one ended.
export const joins = (previous, l) => !previous || (previous[2] === l[0] && previous[3] === l[1]);

// Blanks for each letter, with the first one shown once `reveal` is set. Words keep their gaps.
export const hint = (word, reveal = false) => [...word].map((c, i) => (c === ' ' || c === '\u200c' ? ' ' : reveal && i === 0 ? c : '_')).join(' ');

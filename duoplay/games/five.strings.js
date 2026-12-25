// key: [Persian, English]
export default {
  five: ['پنج‌تایی', 'Gomoku'],
  fiveHelp: ['نوبتی روی یک خانهٔ خالی مهره بگذارید.\nاولین کسی که پنج مهره را در یک خط (افقی، عمودی یا مورب) بچیند برنده است.\nهر نوبت ۳۰ ثانیه است؛ اگر تمام شود یک حرکتِ تصادفی زده می‌شود.\nهر نفر یک بمب دارد: روی یک مهرهٔ حریف بزن تا برداشته شود (به‌جای حرکتت).\n\nتنظیماتِ سازندهٔ اتاق:\nگرفتنِ جفت: دو مهرهٔ کنارِ همِ حریف را بینِ دو مهرهٔ خودت بگیر تا برداشته شوند؛ پنج جفت هم برنده می‌کند.\nخانه‌های سنگی: هشت خانهٔ تصادفی بسته است.\nزمینِ رشدکننده: از ۸×۸ شروع می‌شود و هر ۱۰ حرکت بزرگ‌تر می‌شود (تا ۱۴×۱۴).\nدو مهره در هر نوبت: نوبتِ اول یک مهره، بعد دو مهره؛ برای برد شش‌تا پشت‌سرهم لازم است (کانکت۶).\n\nتنظیمِ شخصی، هشدارِ چهارتایی: جایی که خطِ چهارتاییِ حریف کامل می‌شود علامت می‌خورد.', 'Take turns placing a disc on any empty cell.\nThe first to line up five (across, down or diagonal) wins.\nEach turn lasts 30 seconds; after that a random move is played.\nEach player has one bomb: tap an opponent disc to remove it, instead of placing.\n\nOptions of the room maker:\nPair capture: trap two neighbouring opponent discs between two of yours to remove them; five pairs also win.\nStone cells: eight random cells are blocked.\nGrowing board: it starts at 8×8 and grows every 10 moves (up to 14×14).\nTwo discs a turn: one disc on the first turn, then two; you need six in a row (Connect6).\n\nYour own setting, four-in-a-row warning: marks where an opponent line of four can be completed.'],
  fiveCapture: ['گرفتنِ جفت', 'Pair capture'],
  fiveRocks: ['خانه‌های سنگی', 'Stone cells'],
  fiveGrow: ['زمینِ رشدکننده', 'Growing board'],
  fiveTwo: ['دو مهره در هر نوبت', 'Two discs a turn'],
  fiveWarnOption: ['هشدارِ چهارتایی (آموزشی)', 'Four warning (learning)'],
  fiveOff: ['خاموش', 'Off'],
  fiveOn: ['روشن', 'On'],
  fiveRock: ['سنگ، خانهٔ {n}', 'Stone, cell {n}'],
  fivePairs: ['جفت‌های گرفته‌شده', 'Captured pairs'],
  fiveLeft: ['مهره‌های این نوبت: {n}', 'Discs left this turn: {n}'],
  fiveGrowIn: ['زمین {n} حرکتِ دیگر بزرگ می‌شود', 'The board grows in {n} moves'],
  fiveWarn: ['⚠️ حریف چهارتایی دارد!', '⚠️ Your opponent has four!'],
  fiveThreat: ['خانهٔ خطرناک {n}', 'Threatened cell {n}'],
};

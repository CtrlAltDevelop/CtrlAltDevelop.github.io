// Everything the group games ask, act or draw. Each text is [Persian, English].
import { WORDS as DRAWN, CATEGORY } from './draw.js';

const MORE = {
  animal: [
    ['شیر جنگل', 'lion'], ['میمون', 'monkey'], ['خرس', 'bear'], ['کانگورو', 'kangaroo'], ['تمساح', 'crocodile'],
    ['مرغ', 'chicken'], ['اسب', 'horse'], ['گاو', 'cow'], ['جغد', 'owl'], ['زنبور', 'bee'],
    ['کوسه', 'shark'], ['قورباغه', 'frog'], ['طاووس', 'peacock'], ['خرچنگ', 'crab'], ['مورچه', 'ant'],
  ],
  food: [
    ['کباب', 'kebab'], ['ماکارونی', 'spaghetti'], ['سوپ', 'soup'], ['چای', 'tea'], ['قهوه', 'coffee'],
    ['انار', 'pomegranate'], ['پیاز', 'onion'], ['لیمو', 'lemon'], ['ذرت بوداده', 'popcorn'], ['آدامس', 'chewing gum'],
    ['شکلات', 'chocolate'], ['عسل', 'honey'], ['فلفل', 'pepper'], ['ماست', 'yogurt'],
  ],
  object: [
    ['یخچال', 'fridge'], ['جاروبرقی', 'vacuum cleaner'], ['آینه', 'mirror'], ['بالش', 'pillow'], ['آسانسور', 'elevator'],
    ['کنترل تلویزیون', 'remote control'], ['سشوار', 'hair dryer'], ['چمدان', 'suitcase'], ['ماشین لباسشویی', 'washing machine'], ['چکش', 'hammer'],
    ['کمربند', 'belt'], ['پیانو', 'piano'], ['ذره‌بین', 'magnifying glass'], ['تاب', 'swing'], ['سوزن', 'needle'],
  ],
  job: [
    ['دندان‌پزشک', 'dentist'], ['آتش‌نشان', 'firefighter'], ['آشپز', 'cook'], ['معلم', 'teacher'], ['خلبان', 'pilot'],
    ['آرایشگر', 'hairdresser'], ['پلیس', 'police officer'], ['نجار', 'carpenter'], ['عکاس', 'photographer'], ['داور فوتبال', 'football referee'],
    ['فضانورد', 'astronaut'], ['جراح', 'surgeon'], ['راننده تاکسی', 'taxi driver'], ['شعبده‌باز', 'magician'], ['خیاط', 'tailor'],
    ['نانوا', 'baker'], ['کشاورز', 'farmer'], ['غواص', 'diver'], ['پستچی', 'mail carrier'], ['رهبر ارکستر', 'conductor'],
  ],
  action: [
    ['مسواک زدن', 'brushing teeth'], ['ماهیگیری', 'fishing'], ['رانندگی', 'driving'], ['خواب دیدن', 'dreaming'], ['سلفی گرفتن', 'taking a selfie'],
    ['پارو زدن', 'rowing'], ['عطسه کردن', 'sneezing'], ['دوش گرفتن', 'taking a shower'], ['اتو کردن', 'ironing'], ['طناب زدن', 'skipping rope'],
    ['کوهنوردی', 'mountain climbing'], ['اسکی', 'skiing'], ['دنبال اتوبوس دویدن', 'running for the bus'], ['پوشک عوض کردن', 'changing a diaper'], ['ظرف شستن', 'washing dishes'],
    ['گم کردن کلید', 'losing your keys'], ['بستن بند کفش', 'tying shoelaces'], ['راه رفتن روی یخ', 'walking on ice'], ['خواستگاری', 'proposing marriage'], ['جر زدن در بازی', 'cheating at a game'],
    ['یواشکی خوراکی خوردن', 'sneaking a snack'], ['شنا کردن', 'swimming'], ['وزنه زدن', 'lifting weights'], ['بادکنک باد کردن', 'blowing up a balloon'],
  ],
  place: [
    ['سینما', 'cinema'], ['فرودگاه', 'airport'], ['استخر', 'swimming pool'], ['کتابخانه', 'library'], ['باغ‌وحش', 'zoo'],
    ['بیمارستان', 'hospital'], ['مدرسه', 'school'], ['شهربازی', 'amusement park'], ['کویر', 'desert'], ['جنگل', 'forest'],
    ['زندان', 'prison'], ['موزه', 'museum'], ['پمپ بنزین', 'petrol station'], ['غار', 'cave'], ['جزیره', 'island'],
  ],
  film: [
    ['تایتانیک', 'Titanic'], ['مرد عنکبوتی', 'Spider-Man'], ['شیرشاه', 'The Lion King'], ['هری پاتر', 'Harry Potter'], ['تنها در خانه', 'Home Alone'],
    ['پدرخوانده', 'The Godfather'], ['ماتریکس', 'The Matrix'], ['در جستجوی نمو', 'Finding Nemo'], ['پارک ژوراسیک', 'Jurassic Park'], ['سیندرلا', 'Cinderella'],
    ['پینوکیو', 'Pinocchio'], ['کینگ کونگ', 'King Kong'], ['تام و جری', 'Tom and Jerry'], ['شرلوک هولمز', 'Sherlock Holmes'], ['دزدان دریایی کارائیب', 'Pirates of the Caribbean'],
    ['جدایی نادر از سیمین', 'A Separation'], ['بچه‌های آسمان', 'Children of Heaven'], ['راکی', 'Rocky'], ['زورو', 'Zorro'], ['یخ‌زده', 'Frozen'],
  ],
  saying: [
    ['با یک تیر دو نشان زدن', 'kill two birds with one stone'], ['آب از سرش گذشته', 'in over his head'], ['دیوار موش دارد، موش گوش دارد', 'the walls have ears'],
    ['شب دراز است و قلندر بیدار', 'the night is still young'], ['نابرده رنج گنج میسر نمی‌شود', 'no pain, no gain'], ['کوه به کوه نمی‌رسد، آدم به آدم می‌رسد', 'it is a small world'],
    ['جوجه را آخر پاییز می‌شمارند', "don't count your chickens before they hatch"], ['هر گردی گردو نیست', 'all that glitters is not gold'], ['خواستن توانستن است', 'where there is a will, there is a way'],
    ['یک دست صدا ندارد', 'it takes two to tango'], ['از کاه کوه ساختن', 'make a mountain out of a molehill'], ['دندان اسب پیشکشی را نمی‌شمارند', "don't look a gift horse in the mouth"],
    ['زیر آب زدن', 'stab someone in the back'], ['سنگ مفت، گنجشک مفت', 'nothing to lose'], ['دو پادشاه در یک اقلیم نگنجند', 'too many cooks spoil the broth'],
  ],
};
const LIST = [
  ...DRAWN.map((pair, i) => ({ pair, category: CATEGORY[i] || 'nature' })),
  ...Object.entries(MORE).flatMap(([category, pairs]) => pairs.map((pair) => ({ pair, category }))),
];
export const PARTY_WORDS = LIST.map((w) => w.pair);
export const PARTY_CATEGORY = LIST.map((w) => w.category);

// [word, words that may not be said]
export const TABOO = [
  [['عروسی', 'wedding'], ['عروس · داماد · ازدواج · جشن', 'bride · groom · marry · party']],
  [['زمستان', 'winter'], ['برف · سرد · فصل · پاییز', 'snow · cold · season · autumn']],
  [['فوتبال', 'football'], ['توپ · گل · بازی · تیم', 'ball · goal · game · team']],
  [['پیتزا', 'pizza'], ['پنیر · ایتالیا · فست‌فود · خمیر', 'cheese · Italy · slice · dough']],
  [['دندان‌پزشک', 'dentist'], ['دندان · دکتر · درد · دهان', 'tooth · doctor · pain · mouth']],
  [['تلفن همراه', 'mobile phone'], ['زنگ · پیام · دست · شارژ', 'call · message · hand · charge']],
  [['دریا', 'sea'], ['آب · موج · شنا · ساحل', 'water · wave · swim · beach']],
  [['مدرسه', 'school'], ['معلم · درس · دانش‌آموز · کلاس', 'teacher · lesson · student · class']],
  [['آتش‌نشان', 'firefighter'], ['آتش · آب · ماشین قرمز · شیلنگ', 'fire · water · red truck · hose']],
  [['خواب', 'sleep'], ['شب · تخت · بالش · بیدار', 'night · bed · pillow · awake']],
  [['تولد', 'birthday'], ['کیک · شمع · هدیه · سن', 'cake · candle · gift · age']],
  [['قهوه', 'coffee'], ['تلخ · فنجان · کافه · بیدار', 'bitter · cup · café · awake']],
  [['گربه', 'cat'], ['حیوان · میو · سگ · موش', 'animal · meow · dog · mouse']],
  [['هواپیما', 'plane'], ['پرواز · آسمان · خلبان · فرودگاه', 'fly · sky · pilot · airport']],
  [['نوروز', 'New Year'], ['عید · بهار · هفت‌سین · سال', 'holiday · January · midnight · year']],
  [['آینه', 'mirror'], ['دیدن · صورت · شیشه · خود', 'see · face · glass · yourself']],
  [['بستنی', 'ice cream'], ['سرد · قیفی · تابستان · شیرین', 'cold · cone · summer · sweet']],
  [['کتابخانه', 'library'], ['کتاب · ساکت · خواندن · قفسه', 'book · quiet · read · shelf']],
  [['ساعت', 'clock'], ['زمان · عقربه · دقیقه · مچ', 'time · hands · minute · wrist']],
  [['باران', 'rain'], ['آب · چتر · ابر · خیس', 'water · umbrella · cloud · wet']],
  [['پلیس', 'police'], ['دزد · قانون · زندان · آژیر', 'thief · law · prison · siren']],
  [['ماه', 'moon'], ['شب · آسمان · ستاره · زمین', 'night · sky · star · Earth']],
  [['اینترنت', 'internet'], ['وای‌فای · سایت · کامپیوتر · وصل', 'Wi-Fi · website · computer · connect']],
  [['شطرنج', 'chess'], ['شاه · مهره · مات · سیاه و سفید', 'king · piece · checkmate · black and white']],
  [['عینک', 'glasses'], ['چشم · دیدن · شیشه · آفتابی', 'eye · see · lens · sun']],
  [['نان', 'bread'], ['سنگک · نانوا · آرد · صبحانه', 'slice · baker · flour · breakfast']],
  [['آسانسور', 'elevator'], ['طبقه · بالا · پله · دکمه', 'floor · up · stairs · button']],
  [['سفر', 'travel'], ['چمدان · رفتن · هتل · تعطیلات', 'suitcase · go · hotel · holiday']],
  [['پول', 'money'], ['بانک · خرید · ثروتمند · سکه', 'bank · buy · rich · coin']],
  [['خنده', 'laugh'], ['شوخی · گریه · دهان · خوشحال', 'joke · cry · mouth · happy']],
  [['بیمارستان', 'hospital'], ['دکتر · مریض · پرستار · آمبولانس', 'doctor · sick · nurse · ambulance']],
  [['زرافه', 'giraffe'], ['گردن · بلند · حیوان · خال', 'neck · tall · animal · spots']],
  [['سینما', 'cinema'], ['فیلم · پاپ‌کورن · پرده · بلیت', 'film · popcorn · screen · ticket']],
  [['جاروبرقی', 'vacuum cleaner'], ['تمیز · خاک · فرش · برق', 'clean · dust · carpet · electric']],
  [['خورشید', 'sun'], ['گرم · نور · آسمان · زرد', 'hot · light · sky · yellow']],
  [['مادربزرگ', 'grandmother'], ['پیر · پدربزرگ · مادر · نوه', 'old · grandfather · mother · grandchild']],
  [['موسیقی', 'music'], ['آهنگ · گوش · ساز · خواننده', 'song · listen · instrument · singer']],
  [['ترافیک', 'traffic'], ['ماشین · خیابان · شلوغ · چراغ', 'car · street · busy · light']],
  [['کویر', 'desert'], ['شن · گرم · شتر · خشک', 'sand · hot · camel · dry']],
  [['روح', 'ghost'], ['ترس · مرده · سفید · شب', 'scary · dead · white · night']],
  [['آشپزخانه', 'kitchen'], ['غذا · گاز · یخچال · خانه', 'food · stove · fridge · house']],
  [['هندوانه', 'watermelon'], ['قرمز · سبز · میوه · یلدا', 'red · green · fruit · seeds']],
];

export const PLACES = [
  ['سینما', 'Cinema'], ['فرودگاه', 'Airport'], ['بیمارستان', 'Hospital'], ['مدرسه', 'School'], ['ساحل', 'Beach'],
  ['رستوران', 'Restaurant'], ['بانک', 'Bank'], ['باغ‌وحش', 'Zoo'], ['زیردریایی', 'Submarine'], ['ایستگاه فضایی', 'Space station'],
  ['سیرک', 'Circus'], ['آرایشگاه', 'Hair salon'], ['پمپ بنزین', 'Petrol station'], ['موزه', 'Museum'], ['عروسی', 'Wedding'],
  ['کتابخانه', 'Library'], ['استخر', 'Swimming pool'], ['ورزشگاه', 'Stadium'], ['قطار', 'Train'], ['هتل', 'Hotel'],
  ['سوپرمارکت', 'Supermarket'], ['کلانتری', 'Police station'], ['شهربازی', 'Amusement park'], ['پیست اسکی', 'Ski slope'], ['مزرعه', 'Farm'],
  ['کشتی دزدان دریایی', 'Pirate ship'], ['باشگاه ورزشی', 'Gym'], ['دندان‌پزشکی', "Dentist's office"], ['تئاتر', 'Theatre'], ['اردوگاه', 'Campsite'],
];

// Two close words: everyone gets one of them, except the player who gets the other.
export const ODD = [
  [['چای', 'Tea'], ['قهوه', 'Coffee']], [['دریا', 'Sea'], ['استخر', 'Swimming pool']], [['سیب', 'Apple'], ['گلابی', 'Pear']],
  [['گربه', 'Cat'], ['ببر', 'Tiger']], [['گیتار', 'Guitar'], ['ویولن', 'Violin']], [['پیتزا', 'Pizza'], ['ساندویچ', 'Sandwich']],
  [['ماه', 'Moon'], ['خورشید', 'Sun']], [['سینما', 'Cinema'], ['تئاتر', 'Theatre']], [['کفش', 'Shoes'], ['جوراب', 'Socks']],
  [['هواپیما', 'Plane'], ['بالگرد', 'Helicopter']], [['مبل', 'Sofa'], ['تخت', 'Bed']], [['بستنی', 'Ice cream'], ['ماست', 'Yogurt']],
  [['فوتبال', 'Football'], ['بسکتبال', 'Basketball']], [['معلم', 'Teacher'], ['پزشک', 'Doctor']], [['اتوبوس', 'Bus'], ['قطار', 'Train']],
  [['زنبور', 'Bee'], ['پشه', 'Mosquito']], [['نامه', 'Letter'], ['ایمیل', 'Email']], [['عینک', 'Glasses'], ['لنز', 'Contact lenses']],
  [['برف', 'Snow'], ['باران', 'Rain']], [['موتور', 'Motorbike'], ['دوچرخه', 'Bicycle']], [['عروسی', 'Wedding'], ['تولد', 'Birthday']],
  [['لیمو', 'Lemon'], ['پرتقال', 'Orange']], [['دلفین', 'Dolphin'], ['کوسه', 'Shark']], [['شمع', 'Candle'], ['لامپ', 'Light bulb']],
  [['کلاه', 'Hat'], ['چتر', 'Umbrella']], [['مدرسه', 'School'], ['دانشگاه', 'University']], [['ساعت مچی', 'Wristwatch'], ['دستبند', 'Bracelet']],
  [['سوپ', 'Soup'], ['خورش', 'Stew']], [['خرگوش', 'Rabbit'], ['سنجاب', 'Squirrel']], [['کتاب', 'Book'], ['مجله', 'Magazine']],
  [['حوله', 'Towel'], ['پتو', 'Blanket']], [['مسواک', 'Toothbrush'], ['شانه', 'Comb']], [['هتل', 'Hotel'], ['بیمارستان', 'Hospital']],
  [['روح', 'Ghost'], ['خون‌آشام', 'Vampire']], [['شکلات', 'Chocolate'], ['آدامس', 'Chewing gum']], [['پل', 'Bridge'], ['تونل', 'Tunnel']],
];

export const TRUTHS = [
  ['خجالت‌آورترین خاطره‌ات چیست؟', 'What is your most embarrassing memory?'],
  ['آخرین دروغی که گفتی چه بود؟', 'What was the last lie you told?'],
  ['بچه بودی از چه چیزی می‌ترسیدی؟', 'What scared you as a child?'],
  ['کدام عادتت را دوست داری ترک کنی؟', 'Which habit would you like to drop?'],
  ['بدترین هدیه‌ای که گرفتی چه بود؟', 'What is the worst gift you ever got?'],
  ['آخرین بار کی گریه کردی؟', 'When did you last cry?'],
  ['در این جمع به کی بیشتر حسودی‌ات می‌شود و چرا؟', 'Who here do you envy most, and why?'],
  ['عجیب‌ترین خوابی که دیدی چه بود؟', 'What is the strangest dream you have had?'],
  ['چه چیزی را از پدر و مادرت پنهان کرده‌ای؟', 'What have you hidden from your parents?'],
  ['بدترین غذایی که پختی چه بود؟', 'What is the worst thing you ever cooked?'],
  ['آخرین چیزی که در گوشی‌ات جستجو کردی چیست؟', 'What was the last thing you searched on your phone?'],
  ['اگر نامرئی بودی اولین کاری که می‌کردی چه بود؟', 'What would you do first if you were invisible?'],
  ['کدام آهنگ را یواشکی دوست داری؟', 'Which song do you secretly love?'],
  ['بزرگ‌ترین پشیمانی خریدت چیست؟', 'What purchase do you regret most?'],
  ['اولین برداشتت از نفر سمت راستت چه بود؟', 'What was your first impression of the person on your right?'],
  ['لقب بچگی‌ات چه بود؟', 'What was your childhood nickname?'],
  ['اگر یک روز جای یکی از این جمع بودی، کی را انتخاب می‌کردی؟', 'If you could be someone here for a day, who would it be?'],
  ['چه استعداد به‌دردنخوری داری؟', 'What useless talent do you have?'],
  ['آخرین باری که از کسی معذرت خواستی برای چه بود؟', 'What did you last apologise for?'],
  ['طولانی‌ترین زمانی که حمام نرفتی چقدر بود؟', 'What is the longest you have gone without a shower?'],
  ['کدام تعریف را هیچ‌وقت فراموش نکردی؟', 'Which compliment have you never forgotten?'],
  ['از کدام قانون خانه‌تان بدت می‌آید؟', 'Which rule at home do you dislike?'],
  ['بیشترین پولی که گم کردی چقدر بود؟', 'What is the most money you ever lost?'],
  ['آخرین بار که وانمود کردی مریضی کی بود؟', 'When did you last pretend to be ill?'],
  ['چه چیزی را همه دوست دارند ولی تو نه؟', 'What does everyone love except you?'],
];
export const DARES = [
  ['یک دقیقه مثل ربات حرف بزن', 'Talk like a robot for one minute'],
  ['با صدای بلند یک آهنگ کودکانه بخوان', "Sing a children's song out loud"],
  ['ادای یکی از افراد جمع را دربیاور تا بقیه حدس بزنند', 'Imitate someone here until the others guess who'],
  ['۱۰ تا بشین‌وپاشو برو', 'Do 10 squats'],
  ['بدون خندیدن ۳۰ ثانیه به نفر روبه‌رویت نگاه کن', 'Look at the person opposite for 30 seconds without laughing'],
  ['تا نوبت بعدی‌ات با لهجه حرف بزن', 'Speak with an accent until your next turn'],
  ['۲۰ ثانیه بدون آهنگ برقص', 'Dance for 20 seconds without music'],
  ['از هر نفر یک تعریف واقعی بکن', 'Give everyone here an honest compliment'],
  ['الفبا را برعکس بگو، تا جایی که می‌توانی', 'Say the alphabet backwards, as far as you can'],
  ['مثل گوینده‌ی اخبار اتفاقات امروزت را تعریف کن', 'Tell your day like a news reader'],
  ['بگذار نفر سمت چپت موهایت را مدل بدهد', 'Let the person on your left style your hair'],
  ['صدای سه حیوان را دربیاور', 'Make the sounds of three animals'],
  ['با چشم بسته صورت خودت را نقاشی کن', 'Draw your own face with your eyes closed'],
  ['یک جوک تعریف کن؛ اگر کسی نخندید یکی دیگر بگو', 'Tell a joke; if nobody laughs, tell another'],
  ['تا نوبت بعدی‌ات نگو «نه»', 'Do not say “no” until your next turn'],
  ['مثل مدل‌ها تا آن سر اتاق راه برو و برگرد', 'Walk across the room and back like a model'],
  ['یک لیوان آب را بدون استفاده از دست بنوش', 'Drink a glass of water without using your hands'],
  ['یک تبلیغ برای نزدیک‌ترین وسیله اجرا کن', 'Perform an advert for the nearest object'],
  ['۳۰ ثانیه روی یک پا بایست و شعر بخوان', 'Stand on one leg for 30 seconds and recite a poem'],
  ['پنج دقیقه فقط با حرکات دست حرف بزن', 'Speak only with gestures for five minutes'],
  ['مثل بچهٔ دوساله یک خواهش بکن', 'Ask for something like a two-year-old'],
  ['زبانت را به نوک دماغت برسان، یا دست‌کم تلاش کن', 'Touch your nose with your tongue, or at least try'],
  ['با اسم سه نفر از جمع یک شعر کوتاه بساز', 'Make a short poem with the names of three people here'],
  ['یک راز بی‌خطر را در گوش نفر سمت راستت بگو', 'Whisper a harmless secret to the person on your right'],
  ['صحنهٔ غم‌انگیز یک فیلم را بازی کن', 'Act out a sad film scene'],
];
export const DARE_CARDS = [...TRUTHS, ...DARES];

export const MOST = [
  ['دیرتر از همه می‌رسد', 'arrive last'], ['گوشی‌اش را گم می‌کند', 'lose their phone'], ['معروف می‌شود', 'become famous'],
  ['در جزیرهٔ متروک زنده می‌ماند', 'survive on a desert island'], ['وسط فیلم خوابش می‌برد', 'fall asleep during a film'], ['پولدار می‌شود', 'become rich'],
  ['با حیوانات حرف می‌زند', 'talk to animals'], ['راز را لو می‌دهد', 'spill a secret'], ['سر چیز کوچک گریه می‌کند', 'cry over something small'],
  ['دور دنیا سفر می‌کند', 'travel around the world'], ['غذا را می‌سوزاند', 'burn dinner'], ['در جای نامناسب می‌خندد', 'laugh at the wrong moment'],
  ['رئیس‌جمهور می‌شود', 'become president'], ['آخرین تکهٔ پیتزا را برمی‌دارد', 'take the last slice of pizza'], ['از سوسک فرار می‌کند', 'run away from a cockroach'],
  ['راه را گم می‌کند', 'get lost'], ['یک هفته بدون گوشی دوام می‌آورد', 'last a week without a phone'], ['همه را می‌خنداند', 'make everyone laugh'],
  ['پیام را می‌بیند و جواب نمی‌دهد', 'read a message and not reply'], ['بی‌دلیل خرید می‌کند', 'buy things for no reason'], ['با غریبه‌ها دوست می‌شود', 'befriend strangers'],
  ['تا ظهر می‌خوابد', 'sleep until noon'], ['در مسابقهٔ خوانندگی شرکت می‌کند', 'enter a singing contest'], ['تولد دیگران را فراموش می‌کند', "forget people's birthdays"],
  ['کتاب می‌نویسد', 'write a book'], ['چتربازی می‌کند', 'go skydiving'], ['ده تا گربه نگه می‌دارد', 'own ten cats'],
  ['سر بازی جر می‌زند', 'cheat at a game'], ['همیشه گرسنه است', 'always be hungry'], ['نصیحت خوب می‌کند', 'give good advice'],
  ['به فضا می‌رود', 'go to space'], ['وسط حرف دیگران می‌پرد', 'interrupt people'], ['لباسش را برعکس می‌پوشد', 'wear a shirt inside out'],
  ['از فیلم ترسناک می‌ترسد', 'be scared by a horror film'], ['مهمانی را راه می‌اندازد', 'start the party'], ['یک کسب‌وکار راه می‌اندازد', 'start a business'],
];

export const EITHER = [
  [['پرواز کنی', 'Be able to fly'], ['نامرئی شوی', 'Be invisible']], [['همیشه تابستان', 'Always summer'], ['همیشه زمستان', 'Always winter']],
  [['بدون موسیقی', 'No music'], ['بدون فیلم', 'No films']], [['سفر به گذشته', 'Travel to the past'], ['سفر به آینده', 'Travel to the future']],
  [['کوه', 'Mountains'], ['دریا', 'Sea']], [['سگ', 'Dog'], ['گربه', 'Cat']],
  [['فقط شیرینی بخوری', 'Eat only sweets'], ['فقط شوری بخوری', 'Eat only salty food']], [['ذهن‌خوانی', 'Read minds'], ['دیدن آینده', 'See the future']],
  [['صبح زود بیدار شدن', 'Wake up early'], ['شب دیر خوابیدن', 'Stay up late']], [['یک سال بدون گوشی', 'A year without a phone'], ['یک سال بدون شیرینی', 'A year without sweets']],
  [['چای', 'Tea'], ['قهوه', 'Coffee']], [['پولدار و گمنام', 'Rich and unknown'], ['معروف و بی‌پول', 'Famous and broke']],
  [['زندگی در شهر', 'Live in a city'], ['زندگی در روستا', 'Live in a village']], [['همیشه بخندی', 'Laugh at everything'], ['هیچ‌وقت گریه نکنی', 'Never cry again']],
  [['حرف زدن با حیوانات', 'Talk to animals'], ['بلد بودن همهٔ زبان‌ها', 'Speak every language']], [['کتاب', 'Book'], ['فیلم', 'Film']],
  [['همیشه ده دقیقه دیر', 'Always 10 minutes late'], ['همیشه یک ساعت زود', 'Always an hour early']], [['پیتزا', 'Pizza'], ['همبرگر', 'Burger']],
  [['پیام دادن', 'Text'], ['زنگ زدن', 'Call']], [['حمام آب سرد', 'Cold showers'], ['غذای سرد', 'Cold meals']],
  [['سفر تنها', 'Travel alone'], ['سفر گروهی', 'Travel in a group']], [['خانهٔ روی درخت', 'A tree house'], ['خانهٔ زیر آب', 'An underwater house']],
  [['قد خیلی بلند', 'Very tall'], ['قد خیلی کوتاه', 'Very short']], [['بدون بالش', 'No pillow'], ['بدون پتو', 'No blanket']],
  [['رئیس بودن', 'Be the boss'], ['کارمند بودن', 'Be an employee']], [['فیلم ترسناک', 'Horror film'], ['فیلم کمدی', 'Comedy']],
  [['همه حقیقت را بگویند', 'Everyone tells the truth'], ['همه مؤدب باشند', 'Everyone is polite']], [['دایناسور خانگی', 'A pet dinosaur'], ['اژدهای خانگی', 'A pet dragon']],
  [['یک دوست صمیمی', 'One close friend'], ['صد آشنا', 'A hundred acquaintances']], [['ظرف شستن', 'Wash the dishes'], ['جارو کردن', 'Vacuum the floor']],
];

// Topics where words are easy to find, for the ticking bomb.
export const TOPICS = [
  ['حیوان', 'Animals'], ['میوه', 'Fruit'], ['شهر', 'Cities'], ['کشور', 'Countries'], ['شغل', 'Jobs'], ['رنگ', 'Colours'],
  ['وسیلهٔ آشپزخانه', 'Things in a kitchen'], ['اسم دخترانه', "Girls' names"], ['اسم پسرانه', "Boys' names"], ['ورزش', 'Sports'], ['غذا', 'Dishes'],
  ['چیزهای گرد', 'Round things'], ['چیزهای سرد', 'Cold things'], ['چیزهای قرمز', 'Red things'], ['فیلم', 'Films'], ['خواننده', 'Singers'],
  ['اعضای بدن', 'Parts of the body'], ['لباس', 'Clothes'], ['وسیلهٔ نقلیه', 'Vehicles'], ['ساز موسیقی', 'Musical instruments'], ['چیزهای توی کیف', 'Things in a bag'],
  ['چیزهای چوبی', 'Wooden things'], ['پرنده', 'Birds'], ['سبزی و صیفی', 'Vegetables'], ['چیزهای توی مدرسه', 'Things in a school'], ['برند', 'Brands'],
  ['چیزهایی که پرواز می‌کنند', 'Things that fly'], ['چیزهای توی حمام', 'Things in a bathroom'], ['نوشیدنی', 'Drinks'], ['شخصیت کارتونی', 'Cartoon characters'],
];

export const FIVES = [
  ['سه میوهٔ قرمز', 'three red fruits'], ['سه کشور آسیایی', 'three Asian countries'], ['سه چیز که در یخچال است', 'three things in a fridge'],
  ['سه حیوان با حرف «م»', 'three animals starting with C'], ['سه بازیکن فوتبال', 'three football players'], ['سه چیز که صدا می‌دهد', 'three things that make noise'],
  ['سه بهانه برای دیر رسیدن', 'three excuses for being late'], ['سه وسیلهٔ برقی', 'three electric devices'], ['سه رنگ رنگین‌کمان', 'three colours of the rainbow'],
  ['سه چیز نرم', 'three soft things'], ['سه شغل با لباس مخصوص', 'three jobs with a uniform'], ['سه رودخانه', 'three rivers'],
  ['سه چیز که گم می‌شود', 'three things people lose'], ['سه ورزش با توپ', 'three ball sports'], ['سه چیز بدبو', 'three smelly things'],
  ['سه فیلم کودکانه', "three children's films"], ['سه چیز که سوار می‌شوی', 'three things you ride'], ['سه حشره', 'three insects'],
  ['سه چیز که هدیه می‌دهند', 'three things people give as gifts'], ['سه کار قبل از خواب', 'three things you do before bed'], ['سه غذای صبحانه', 'three breakfast foods'],
  ['سه چیز که در ساحل می‌بینی', 'three things you see at the beach'], ['سه پایتخت', 'three capital cities'], ['سه چیز شیرین', 'three sweet things'],
  ['سه چیز که دندان دارد', 'three things with teeth'], ['سه شخصیت افسانه‌ای', 'three fairy-tale characters'], ['سه چیز که می‌شکند', 'three things that break'],
  ['سه برنامهٔ گوشی', 'three phone apps'], ['سه گل', 'three flowers'], ['سه چیز که در جیب جا می‌شود', 'three things that fit in a pocket'],
  ['سه سیاره', 'three planets'], ['سه چیز ترسناک', 'three scary things'], ['سه رقص یا سبک موسیقی', 'three dances or music styles'],
  ['سه چیز که با قاشق می‌خوری', 'three things you eat with a spoon'], ['سه چیز سبز', 'three green things'], ['سه وسیلهٔ مدرسه', 'three school supplies'],
  ['سه چیز که در آسمان است', 'three things in the sky'], ['سه حیوان خانگی', 'three pets'], ['سه چیز گران', 'three expensive things'],
  ['سه چیز که بوی خوب می‌دهد', 'three things that smell good'],
];

// Common first letters; each language has its own, so they are not translations.
export const LETTERS = [
  ['ا', 'A'], ['ب', 'B'], ['پ', 'C'], ['ت', 'D'], ['ج', 'E'], ['چ', 'F'], ['خ', 'G'], ['د', 'H'], ['ر', 'K'], ['ز', 'L'],
  ['س', 'M'], ['ش', 'N'], ['ف', 'O'], ['ق', 'P'], ['ک', 'R'], ['گ', 'S'], ['ل', 'T'], ['م', 'J'], ['ن', 'I'], ['ه', 'W'],
];

const keyed = (prefix, pairs) => Object.fromEntries(pairs.map((pair, i) => [`${prefix}${i}`, pair]));
// The strings of every card, by the keys the games use.
export const CARD_STRINGS = {
  ...keyed('partyWord', PARTY_WORDS),
  ...keyed('partyTaboo', TABOO.map(([word]) => word)),
  ...keyed('partyForbidden', TABOO.map(([, forbidden]) => forbidden)),
  ...keyed('partyPlace', PLACES),
  ...keyed('partyOddA', ODD.map(([a]) => a)),
  ...keyed('partyOddB', ODD.map(([, b]) => b)),
  ...keyed('partyDare', DARE_CARDS),
  ...keyed('partyMost', MOST),
  ...keyed('partyEitherA', EITHER.map(([a]) => a)),
  ...keyed('partyEitherB', EITHER.map(([, b]) => b)),
  ...keyed('partyTopic', TOPICS),
  ...keyed('partyFive', FIVES),
  ...keyed('partyLetter', LETTERS),
};

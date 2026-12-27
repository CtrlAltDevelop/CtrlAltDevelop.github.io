/* ============ SVG icons (Lucide-style, stroke=currentColor) ============ */
const ICONS = {
  logo:'<path d="M4 7l8-4 8 4v10l-8 4-8-4V7z"/><path d="M12 3v18M4 7l8 4 8-4"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  arrow:'<path d="M5 12h13M12 5l7 7-7 7"/>',
  play:'<circle cx="12" cy="12" r="9"/><path d="M10 9l5 3-5 3V9z" fill="currentColor" stroke="none"/>',
  check:'<path d="M20 6L9 17l-5-5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  database:'<ellipse cx="12" cy="5" rx="7" ry="3"/><path d="M5 5v6c0 1.7 3.1 3 7 3s7-1.3 7-3V5"/><path d="M5 11v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  userx:'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.6 2.7-6 6-6 1.4 0 2.7.4 3.7 1.1"/><path d="M16 14l5 5M21 14l-5 5"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="M15.6 8.4l-2.1 5.1-5.1 2.1 2.1-5.1 5.1-2.1z"/>',
  users:'<circle cx="9" cy="8" r="3.2"/><path d="M2.5 20c0-3.4 2.9-6 6.5-6s6.5 2.6 6.5 6"/><path d="M16 5.3a3.2 3.2 0 0 1 0 6.1M18.5 20c0-2.3-.9-4.1-2.2-5.2"/>',
  trendingup:'<path d="M3 17l6-6 4 4 8-8"/><path d="M17 7h4v4"/>',
  sparkles:'<path d="M12 3l1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7L12 3z"/><path d="M19 14l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8L19 14z"/>',
  message:'<path d="M20 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10z"/>',
  pen:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>',
  radar:'<path d="M19.1 4.9A10 10 0 1 0 22 12"/><path d="M12 12l7-4"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 1 0 1.6 3"/>',
  cpu:'<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v3M14 3v3M10 18v3M14 18v3M3 10h3M3 14h3M18 10h3M18 14h3"/>',
  zap:'<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
  shield:'<path d="M12 3l7 3v5c0 4.6-3.1 8.1-7 10-3.9-1.9-7-5.4-7-10V6l7-3z"/>',
  gift:'<path d="M20 12v9H4v-9"/><rect x="2.5" y="7.5" width="19" height="4.5" rx="1"/><path d="M12 7.5V21"/><path d="M12 7.5C11 4.5 9.5 3.5 8 4c-1.6.5-1.3 3 .5 3.5H12zM12 7.5c1-3 2.5-4 4-3.5 1.6.5 1.3 3-.5 3.5H12z"/>',
  lock:'<rect x="4.5" y="10.5" width="15" height="9.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
  headset:'<path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="13" width="4" height="6.5" rx="1.5"/><rect x="17" y="13" width="4" height="6.5" rx="1.5"/><path d="M20 19.5a4 4 0 0 1-4 3h-2"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4 7.5l8 5.5 8-5.5"/>',
  phone:'<path d="M5 3.5h3.2l1.7 4.3-2.1 1.4a11 11 0 0 0 4.9 4.9l1.4-2.1 4.3 1.7V17a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 3 5.7 2 2 0 0 1 5 3.5z"/>',
  pin:'<path d="M12 21s7-6.4 7-11.5A7 7 0 0 0 5 9.5C5 14.6 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.6"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  store:'<path d="M4 9l1-4h14l1 4"/><path d="M4 9v11h16V9"/><path d="M4 9a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0"/><path d="M9 20v-5h6v5"/>',
  rocket:'<path d="M5 15c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.8-.9.7-2.3-.2-3.1-.9-.9-2.2-.9-2.8.1z"/><path d="M9 13l-2-2c2-5.5 5-8 12-8 0 7-2.5 10-8 12l-2-2z"/><circle cx="14.5" cy="8.5" r="1.5"/>',
  layers:'<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  alert:'<path d="M12 3l9 16H3L12 3z"/><path d="M12 10v4M12 17.5v.5"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17v.5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  loader:'<path d="M12 3a9 9 0 1 0 9 9" stroke-linecap="round"/>',
  wallet:'<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><circle cx="16.5" cy="14" r="1.3" fill="currentColor" stroke="none"/>',
  bell:'<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6z"/><path d="M10.5 19a1.8 1.8 0 0 0 3 0"/>'
};
function paintIcons(root){
  (root||document).querySelectorAll('.ic[data-ic]').forEach(el=>{
    if(el.dataset.painted) return;
    const name = el.getAttribute('data-ic');
    if(ICONS[name]){
      el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[name]+'</svg>';
      el.dataset.painted = '1';
    }
  });
}
paintIcons();

/* ============ i18n ============ */
const I18N = {
  fa: {
    nav_features:"قابلیت‌ها", nav_how:"چطور کار می‌کند", nav_pricing:"پلن‌ها", nav_faq:"سوالات", nav_cta:"شروع رایگان",
    hero_badge:"پلتفرم هوشمند مدیریت کسب‌وکار",
    hero_title:"هوش مصنوعی به اندازه<br>یک <em>تیم کامل</em>",
    hero_sub:"CRM هوشمند، تحلیل مالی و مشاور AI که کسب‌وکارت را می‌شناسد، به خاطر می‌سپارد و برایت تصمیم می‌گیرد — همه‌ی کاری که یک تیم ۱۰ تا ۲۰ نفره انجام می‌دهد، به قیمت یک نفر.",
    hero_cta1:"رایگان شروع کن", hero_cta2:"ببین چطور کار می‌کند",
    hero_trust1:"بدون کارت بانکی", hero_trust2:"راه‌اندازی زیر ۱۰ دقیقه", hero_trust3:"فارسی و انگلیسی",
    hero_stat1_n:"۳۰,۰۰۰+", hero_stat1_l:"کافی‌شاپ در ایران",
    hero_stat2_n:"۲۰۰,۰۰۰+", hero_stat2_l:"فروشگاه خوراکی",
    hero_stat3_n:"۹۰٪", hero_stat3_l:"بدون نرم‌افزار مدیریت",
    mock_s1:"سود خالص ماه", mock_s1v:"۱۸.۴ م", mock_s1u:"۱۲٪",
    mock_s2:"مشتری فعال", mock_s2v:"۳۴۲", mock_s2u:"۸٪",
    mock_s3:"سفارش امروز", mock_s3v:"۲۷", mock_s3u:"۵٪",
    prob_eyebrow:"مشکل",
    prob_title:"صاحب یک کسب‌وکار کوچک بودن، <br>یعنی همه‌کاره بودنِ یک‌نفره",
    prob_sub:"مدیریت یک کافی‌شاپ یا فروشگاه بدون تیم و ابزار، تقریباً غیرممکن شده. این‌ها روزمرّه‌ی هر صاحب‌کاری است:",
    prob1_t:"وقت کم است", prob1_d:"از ۸ صبح تا نیمه‌شب درگیر کاری. فرصت تحلیل و برنامه‌ریزی نداری.",
    prob2_t:"داده‌ای نیست", prob2_d:"دقیق نمی‌دانی سودت چقدر است. حساب‌ها با نوک‌انگشت و حافظه.",
    prob3_t:"مشتری گم می‌شود", prob3_d:"مشتری می‌آید و می‌رود. کسی ثبت نمی‌کند چه کسی چه خریده.",
    prob4_t:"بازاریابی کورکورانه", prob4_d:"محتوا بدون استراتژی منتشر می‌شود. نمی‌دانی کدام تبلیغ جواب داده.",
    prob5_t:"تنهایی تصمیم‌گیری", prob5_d:"کسی نیست بگوید «این کار را نکن» یا «الان وقتش است».",
    prob6_t:"وابستگی به افراد", prob6_d:"اگر باریستا برود، فروش می‌افتد. سیستمی نداری که بماند.",
    feat_eyebrow:"راه‌حل",
    feat_title:"همه‌ی ابزارهای یک تیم حرفه‌ای، <br>در یک پلتفرم هوشمند",
    feat_sub:"Business OS جای یک تیم ۱۰ تا ۲۰ نفره را می‌گیرد: مشاور، مدیر فروش، بازاریاب، تحلیلگر مالی و دستیار اجرایی — همه در یک‌جا.",
    f1_t:"CRM هوشمند", f1_d:"مدیریت مشتریان با پیگیری خودکار تعاملات، تاریخچه‌ی خرید و تشخیص هوشمند مشتری VIP و در معرض ریزش.",
    f2_t:"تحلیل مالی", f2_d:"سود و زیان، نقطه‌ی سر‌به‌سر، جریان نقدی و پیش‌بینی فروش — بدون نیاز به حسابدار.",
    f3_t:"چت هوشمند AI", f3_d:"دستیاری که کسب‌وکارت را می‌شناسد، همه‌چیز را به خاطر می‌سپارد و جای مشاور و تحلیلگر را می‌گیرد.",
    f4_t:"اتصال واتساپ و تلگرام", f4_d:"مدیریت مشتری از دل پیام‌رسان‌ها، ارسال خودکار پیام، پیگیری و نوتیفیکیشن دوطرفه.",
    f5_t:"تولید محتوا", f5_d:"تولید خودکار پست، ریلز، استوری و پیامک اینستاگرام با هوش مصنوعی و لحن برند خودت.",
    f6_t:"تحلیل رقبا", f6_d:"اسکن خودکار سایت و شبکه‌های اجتماعی رقبا و هشدار وقتی حرکتی می‌زنند که روی تو اثر می‌گذارد.",
    show_eyebrow:"هوش مصنوعی واقعی",
    show_title:"یک مشاور که هیچ‌وقت خسته نمی‌شود",
    show_sub:"فقط یک چت‌بات نیست. Business OS داده‌های واقعی کسب‌وکارت را می‌بیند، تحلیل می‌کند و اقدام پیشنهاد می‌دهد — درست مثل یک شریک باتجربه.",
    show_c1:"به سوال‌هایت با تکیه بر داده‌های خودت پاسخ می‌دهد، نه حرف کلی.",
    show_c2:"هر رویداد کسب‌وکار را برای همیشه به خاطر می‌سپارد.",
    show_c3:"قبل از افت فروش یا ریزش مشتری، هشدار می‌دهد.",
    show_c4:"کارها را برایت انجام می‌دهد: پیام، پست، فاکتور و پیگیری.",
    chat_title:"گفتگوی امروز", chat_q:"چرا فروش این هفته افتاده؟", chat_a_tag:"تحلیل Business OS",
    chat_a:"فروش نسبت به هفته‌ی قبل ۱۵٪ کم شده. رقیب تازه در همسایگی‌ات ۳۰٪ تخفیف گذاشته. دو پیشنهاد دارم: ۱) کمپین «یک قهوه بخر، یکی هدیه بگیر» روی اسپرسو که حاشیه‌ی سود بالایی دارد. ۲) ریلز از پشت‌صحنه‌ی تهیه‌ی قهوه. پیش‌بینی بازگشت فروش: ۲ هفته.",
    chat_q2:"کمپین اول را اجرا کن.",
    ap_name:"اتوپایلوت Business OS", ap_status:"فعال",
    ap_1:"گزارش فروش هفتگی آماده شد",
    ap_2:"۳ فاکتور معوق شناسایی؛ یادآوری ارسال شد",
    ap_3:"کمپین اینستاگرام این هفته پیشنهاد شد",
    ap_run:"در حال بررسی قیمت رقبا",
    cap_fin_eyebrow:"۰۱ — مالی",
    cap_fin_title:"پول‌ت را <span class=\"g\">خودش</span> <br>می‌بیند.",
    cap_fin_lead:"جریان نقدی، سود و فاکتورها را لحظه‌ای رصد می‌کند، الگوها را می‌فهمد و پیش از این‌که مشکلی پیش بیاید هشدار می‌دهد — بدون نیاز به حسابدار.",
    cap_fin_cv_h:"وضعیت مالی — این ماه", cap_fin_cv_up:"۲۴٪",
    cap_fin_s1:"درآمد ماه", cap_fin_s1v:"۱۲۴.۸ م", cap_fin_s2:"سود خالص", cap_fin_s2v:"۳۸.۲ م", cap_fin_s3:"فاکتور باز", cap_fin_s3v:"۹",
    cap_crm_eyebrow:"۰۲ — CRM",
    cap_crm_title:"مشتری‌ها را <span class=\"g\">دسته‌بندی</span> <br>می‌کند.",
    cap_crm_lead:"هر مشتری را بر اساس رفتار خریدش امتیاز می‌دهد، VIP و در معرض ریزش را جدا می‌کند و می‌گوید نفر بعدی که باید با او تماس بگیری کیست.",
    cap_crm_cv_h:"اولویت تماس امروز", cap_crm_cv_c:"۲ مورد",
    cap_crm_l1n:"سارا محمدی", cap_crm_l1s:"آماده‌ی خرید · ۳ بازدید این هفته", cap_crm_l1t:"داغ",
    cap_crm_l2n:"رضا کریمی", cap_crm_l2s:"۱۸ روز بی‌خرید · نیاز به پیگیری", cap_crm_l2t:"ولرم",
    cap_crm_score:"امتیاز خرید سارا", cap_crm_score_v:"۹۲", cap_crm_score_max:" / ۱۰۰",
    how_eyebrow:"چطور کار می‌کند", how_title:"تنها ۳ قدم تا مدیریت هوشمند",
    how_sub:"بدون نیاز به تیم فنی، بدون سرمایه‌ی کلان و بدون آموزش پیچیده.",
    how1_n:"۱", how2_n:"۲", how3_n:"۳",
    how1_t:"ثبت‌نام رایگان", how1_d:"با ایمیل ثبت‌نام کن، بدون نیاز به کارت بانکی. فقط ۳۰ ثانیه وقت می‌برد.",
    how2_t:"کسب‌وکارت را معرفی کن", how2_d:"محصولات و مشتریان را وارد کن. هوش مصنوعی همه‌چیز را خودکار مرتب می‌کند.",
    how3_t:"مدیریت هوشمند", how3_d:"از گزارش‌های لحظه‌ای، تحلیل AI و پیشنهادهای هوشمند لذت ببر — انگار یک تیم داری.",
    price_eyebrow:"پلن‌ها", price_title:"پلنی برای هر اندازه کسب‌وکار",
    price_sub:"رایگان شروع کن، هر وقت رشد کردی ارتقا بده. بدون قرارداد اجباری.",
    pl1_n:"رایگان", pl1_d:"برای شروع و آشنایی",
    pl1_f1:"CRM پایه تا ۵۰ مشتری", pl1_f2:"۱ کاربر", pl1_f3:"گزارش هفتگی",
    pl2_n:"استارتر", pl2_d:"برای کسب‌وکار در حال رشد",
    pl2_f1:"CRM کامل و نامحدود", pl2_f2:"تحلیل مالی", pl2_f3:"۱ اتصال (واتساپ/تلگرام)", pl2_f4:"۳ کاربر",
    pl3_n:"پرو", pl3_d:"همه‌چیز به‌علاوه‌ی مشاور AI",
    pl3_f1:"هر آنچه در استارتر هست", pl3_f2:"چت هوشمند AI", pl3_f3:"۵ اتصال", pl3_f4:"۱۰ کاربر",
    pl4_n:"اینترپرایز", pl4_d:"برای زنجیره‌ها و تیم‌های بزرگ",
    pl4_f1:"Agentهای تخصصی AI", pl4_f2:"اجرای خودکار و Auto-Pilot", pl4_f3:"۲۰+ کاربر", pl4_f4:"پشتیبانی اولویت‌دار",
    pl_start:"شروع کن", pl_choose:"انتخاب پرو", pl_contact:"تماس با ما", plan_badge:"پرطرفدار",
    price_note:"برای دریافت قیمت دقیق و مشاوره‌ی رایگان، از بخش «ارتباط با ما» به ما پیام بده.",
    found_eyebrow:"دعوت ویژه", found_title:"یکی از ۱۰۰ کسب‌وکار بنیان‌گذار باش",
    found_sub:"ما تازه شروع کرده‌ایم و دنبال اولین کسب‌وکارهایی هستیم که با ما رشد کنند. به‌عنوان عضو بنیان‌گذار، از مزایای همیشگی بهره‌مند می‌شوی و مستقیم روی ساخت محصول اثر می‌گذاری.",
    found_p1:"۳ ماه پلن پرو رایگان", found_p2:"مزایای بنیان‌گذاری، برای همیشه ثابت", found_p3:"راه‌اندازی اختصاصی و پشتیبانی مستقیم",
    faq_eyebrow:"سوالات متداول", faq_title:"هر چه باید بدانی",
    faq1_q:"آیا برای استفاده باید دانش فنی داشته باشم؟",
    faq1_a:"نه. Business OS برای صاحب کافی‌شاپ و فروشگاه طراحی شده، نه برنامه‌نویس. اگر با موبایل و اینستاگرام کار می‌کنی، می‌توانی از آن استفاده کنی. راه‌اندازی زیر ۱۰ دقیقه است.",
    faq2_q:"داده‌های من امن است؟",
    faq2_a:"بله. داده‌ی هر کسب‌وکار کاملاً از بقیه جدا نگه داشته می‌شود، اطلاعات حساس رمزنگاری می‌شود و هیچ کلیدی به‌صورت متن ساده ذخیره نمی‌شود. داده‌ی تو متعلق به خودت است.",
    faq3_q:"آیا فارسی و انگلیسی هر دو پشتیبانی می‌شود؟",
    faq3_a:"بله. کل پلتفرم به فارسی و انگلیسی در دسترس است؛ شامل اعداد، تاریخ و ارز. همین صفحه را هم می‌توانی با دکمه‌ی بالا بین دو زبان جابه‌جا کنی.",
    faq4_q:"پرداخت چطور انجام می‌شود؟",
    faq4_a:"با درگاه‌های پرداخت ایرانی و به تومان. پلن رایگان همیشه رایگان می‌ماند و برای پلن‌های پولی هیچ قرارداد اجباری بلندمدتی وجود ندارد — هر ماه می‌توانی لغو کنی.",
    faq5_q:"اگر به تیم بزرگ‌تر یا نیاز خاص داشته باشم؟",
    faq5_a:"پلن اینترپرایز برای زنجیره‌ها و تیم‌های بزرگ طراحی شده؛ با Agentهای تخصصی، اجرای خودکار و پشتیبانی اولویت‌دار. کافی است از طریق فرم تماس بگیری تا برایت شخصی‌سازی کنیم.",
    contact_eyebrow:"شروع کن", contact_title:"همین امروز اولین قدم را بردار",
    contact_sub:"فرم را پر کن تا تیم ما برای راه‌اندازی رایگان با تو تماس بگیرد. سوالی هم داری، همین‌جا بپرس.",
    ph_name:"نام و نام خانوادگی", ph_shop:"نام فروشگاه", ph_email:"ایمیل", ph_phone:"شماره تماس", ph_msg:"پیام شما (اختیاری)",
    contact_btn:"ارسال درخواست", contact_info_t:"راه‌های ارتباط", contact_addr:"تهران، ایران", contact_phone:"۰۲۱-۱۲۳۴۵۶۷۸",
    val1_t:"سادگی", val1_d:"رابط ساده و روان", val2_t:"هوشمندی", val2_d:"AI در خدمت تو", val3_t:"اعتماد", val3_d:"امنیت داده‌ها",
    contact_ok:"درخواست شما با موفقیت ثبت شد. به‌زودی با شما تماس می‌گیریم.",
    contact_err:"خطا در ارسال. لطفاً دوباره تلاش کنید.", contact_sending:"در حال ارسال...",
    footer_about:"سیستم‌عامل هوشمند کسب‌وکار برای خرده‌فروشی‌های ایران و خاورمیانه. هوش مصنوعی به اندازه یک تیم کامل، به قیمت یک نفر.",
    footer_product:"محصول", footer_company:"شرکت", footer_start:"شروع",
    footer_about_l:"درباره ما", footer_contact:"تماس", footer_demo:"درخواست دمو",
    footer_copy:"© ۲۰۲۶ Business OS — تمامی حقوق محفوظ است.", footer_made:"ساخته‌شده برای کسب‌وکارهای ایران ♥",
    // SEO — swapped into <title>/<meta> when the language changes
    meta_title:"Business OS | هوش مصنوعی به اندازه یک تیم کامل",
    meta_desc:"یک سیستم‌عامل هوشمند برای کسب‌وکار شما: CRM هوشمند، تحلیل مالی و مشاور AI که کسب‌وکارتان را می‌شناسد و برایتان تصمیم می‌گیرد.",
    meta_og_title:"Business OS — هوش مصنوعی به اندازه یک تیم کامل",
    meta_og_desc:"CRM هوشمند + تحلیل مالی + مشاور AI برای کسب‌وکار شما، به قیمت یک نفر."
  },
  en: {
    nav_features:"Features", nav_how:"How it works", nav_pricing:"Plans", nav_faq:"FAQ", nav_cta:"Start free",
    hero_badge:"AI-powered business operating system",
    hero_title:"An entire <em>team</em>,<br>powered by AI",
    hero_sub:"A smart CRM, financial analytics and an AI advisor that knows your business, remembers everything and makes decisions for you — the work of a 10–20 person team, at the price of one.",
    hero_cta1:"Start for free", hero_cta2:"See how it works",
    hero_trust1:"No credit card", hero_trust2:"Set up in under 10 min", hero_trust3:"English & Persian",
    hero_stat1_n:"30,000+", hero_stat1_l:"Coffee shops in Iran",
    hero_stat2_n:"200,000+", hero_stat2_l:"Food & retail stores",
    hero_stat3_n:"90%", hero_stat3_l:"Run with no software",
    mock_s1:"Net profit (month)", mock_s1v:"$4.2K", mock_s1u:"12%",
    mock_s2:"Active customers", mock_s2v:"342", mock_s2u:"8%",
    mock_s3:"Orders today", mock_s3v:"27", mock_s3u:"5%",
    prob_eyebrow:"The problem",
    prob_title:"Running a small business means <br>being a whole team of one",
    prob_sub:"Managing a coffee shop or store without a team or tools has become nearly impossible. This is every owner's daily reality:",
    prob1_t:"No time", prob1_d:"On the floor from 8am to midnight. No room to analyze or plan ahead.",
    prob2_t:"No data", prob2_d:"You don't really know your profit. The books live in your head.",
    prob3_t:"Customers slip away", prob3_d:"They come and go. No one records who bought what.",
    prob4_t:"Blind marketing", prob4_d:"Content goes out with no strategy. You don't know which ad worked.",
    prob5_t:"Deciding alone", prob5_d:"No one to say “don't do that” or “now is the moment.”",
    prob6_t:"Reliance on people", prob6_d:"If a barista leaves, sales drop. There's no system that stays.",
    feat_eyebrow:"The solution",
    feat_title:"Every tool a pro team gives you, <br>in one intelligent platform",
    feat_sub:"Business OS replaces a 10–20 person team: advisor, sales manager, marketer, financial analyst and executive assistant — all in one place.",
    f1_t:"Smart CRM", f1_d:"Manage customers with automatic interaction tracking, purchase history and smart detection of VIPs and churn risk.",
    f2_t:"Financial analytics", f2_d:"Profit & loss, break-even, cash flow and sales forecasting — no accountant required.",
    f3_t:"AI chat assistant", f3_d:"An assistant that knows your business, remembers everything, and stands in for your advisor and analyst.",
    f4_t:"WhatsApp & Telegram", f4_d:"Manage customers straight from messaging apps, with automatic messages, follow-ups and two-way notifications.",
    f5_t:"Content generation", f5_d:"Auto-generate Instagram posts, reels, stories and SMS with AI — in your own brand voice.",
    f6_t:"Competitor tracking", f6_d:"Automatically scan competitors' sites and socials, and get alerted when they make a move that affects you.",
    show_eyebrow:"Real intelligence",
    show_title:"An advisor that never gets tired",
    show_sub:"Not just a chatbot. Business OS sees your real business data, analyzes it and suggests action — like an experienced partner.",
    show_c1:"Answers your questions from your own data, not generic advice.",
    show_c2:"Remembers every business event, forever.",
    show_c3:"Warns you before sales drop or a customer churns.",
    show_c4:"Gets things done for you: messages, posts, invoices and follow-ups.",
    chat_title:"Today's conversation", chat_q:"Why did sales drop this week?", chat_a_tag:"Business OS analysis",
    chat_a:"Sales are down 15% vs last week. A new competitor nearby launched a 30% discount. Two ideas: 1) A “buy one coffee, get one free” campaign on espresso, which has a high margin. 2) A behind-the-scenes reel of your coffee prep. Expected recovery: 2 weeks.",
    chat_q2:"Run the first campaign.",
    ap_name:"Business OS Autopilot", ap_status:"Active",
    ap_1:"Weekly sales report ready",
    ap_2:"3 overdue invoices found; reminders sent",
    ap_3:"This week's Instagram campaign drafted",
    ap_run:"Scanning competitor prices",
    cap_fin_eyebrow:"01 — Finance",
    cap_fin_title:"It watches your <br><span class=\"g\">money</span> for you.",
    cap_fin_lead:"Tracks cash flow, profit and invoices in real time, learns the patterns and warns you before anything goes wrong — no accountant required.",
    cap_fin_cv_h:"Financials — this month", cap_fin_cv_up:"24%",
    cap_fin_s1:"Revenue", cap_fin_s1v:"$12.4K", cap_fin_s2:"Net profit", cap_fin_s2v:"$3.8K", cap_fin_s3:"Open invoices", cap_fin_s3v:"9",
    cap_crm_eyebrow:"02 — CRM",
    cap_crm_title:"It sorts your <br><span class=\"g\">customers</span>.",
    cap_crm_lead:"Scores every customer by their buying behavior, separates VIPs from churn risks, and tells you exactly who to call next.",
    cap_crm_cv_h:"Today's call priority", cap_crm_cv_c:"2 leads",
    cap_crm_l1n:"Sara Mohammadi", cap_crm_l1s:"Ready to buy · 3 visits this week", cap_crm_l1t:"Hot",
    cap_crm_l2n:"Reza Karimi", cap_crm_l2s:"18 days no purchase · needs follow-up", cap_crm_l2t:"Warm",
    cap_crm_score:"Sara's buy score", cap_crm_score_v:"92", cap_crm_score_max:" / 100",
    how_eyebrow:"How it works", how_title:"Just 3 steps to smart management",
    how_sub:"No technical team, no big investment, no complicated training.",
    how1_n:"1", how2_n:"2", how3_n:"3",
    how1_t:"Sign up free", how1_d:"Register with your email, no credit card needed. It takes just 30 seconds.",
    how2_t:"Introduce your business", how2_d:"Add your products and customers. The AI organizes everything automatically.",
    how3_t:"Manage intelligently", how3_d:"Enjoy real-time reports, AI analysis and smart suggestions — like having a full team.",
    price_eyebrow:"Plans", price_title:"A plan for every size of business",
    price_sub:"Start free, upgrade as you grow. No mandatory contracts.",
    pl1_n:"Free", pl1_d:"To start and explore",
    pl1_f1:"Basic CRM up to 50 customers", pl1_f2:"1 user", pl1_f3:"Weekly report",
    pl2_n:"Starter", pl2_d:"For a growing business",
    pl2_f1:"Full, unlimited CRM", pl2_f2:"Financial analytics", pl2_f3:"1 integration (WhatsApp/Telegram)", pl2_f4:"3 users",
    pl3_n:"Pro", pl3_d:"Everything, plus the AI advisor",
    pl3_f1:"Everything in Starter", pl3_f2:"AI chat assistant", pl3_f3:"5 integrations", pl3_f4:"10 users",
    pl4_n:"Enterprise", pl4_d:"For chains and large teams",
    pl4_f1:"Specialized AI agents", pl4_f2:"Automation & Auto-Pilot", pl4_f3:"20+ users", pl4_f4:"Priority support",
    pl_start:"Get started", pl_choose:"Choose Pro", pl_contact:"Contact us", plan_badge:"Most popular",
    price_note:"For exact pricing and a free consultation, reach out via the “Contact” section below.",
    found_eyebrow:"Special invite", found_title:"Be one of our 100 founding businesses",
    found_sub:"We're just getting started and looking for the first businesses to grow with us. As a founding member you lock in lifetime perks and directly shape the product.",
    found_p1:"3 months of Pro, free", found_p2:"Founding perks, locked forever", found_p3:"Personal onboarding & direct support",
    faq_eyebrow:"FAQ", faq_title:"Everything you need to know",
    faq1_q:"Do I need any technical knowledge?",
    faq1_a:"No. Business OS is built for shop and café owners, not developers. If you can use a phone and Instagram, you can use it. Setup takes under 10 minutes.",
    faq2_q:"Is my data safe?",
    faq2_a:"Yes. Each business's data is fully isolated from others, sensitive information is encrypted, and no keys are ever stored in plain text. Your data belongs to you.",
    faq3_q:"Are both English and Persian supported?",
    faq3_a:"Yes. The whole platform is available in English and Persian — including numbers, dates and currency. You can even switch this page's language with the button at the top.",
    faq4_q:"How does payment work?",
    faq4_a:"Through local Iranian gateways in Toman. The free plan stays free forever, and paid plans have no long-term lock-in — you can cancel any month.",
    faq5_q:"What if I have a larger team or special needs?",
    faq5_a:"The Enterprise plan is built for chains and large teams, with specialized AI agents, automation and priority support. Just reach out via the form and we'll tailor it for you.",
    contact_eyebrow:"Get started", contact_title:"Take the first step today",
    contact_sub:"Fill in the form and our team will contact you for a free onboarding. Have a question? Ask right here.",
    ph_name:"Full name", ph_shop:"Business name", ph_email:"Email", ph_phone:"Phone number", ph_msg:"Your message (optional)",
    contact_btn:"Send request", contact_info_t:"Get in touch", contact_addr:"Tehran, Iran", contact_phone:"+98 21 1234 5678",
    val1_t:"Simplicity", val1_d:"A clean, smooth UI", val2_t:"Intelligence", val2_d:"AI on your side", val3_t:"Trust", val3_d:"Data security",
    contact_ok:"Your request was submitted. We'll be in touch soon.",
    contact_err:"Something went wrong. Please try again.", contact_sending:"Sending...",
    footer_about:"The intelligent business operating system for retail across Iran and the Middle East. A full team's worth of AI, at the price of one person.",
    footer_product:"Product", footer_company:"Company", footer_start:"Get started",
    footer_about_l:"About us", footer_contact:"Contact", footer_demo:"Request a demo",
    footer_copy:"© 2026 Business OS — All rights reserved.", footer_made:"Built for the businesses of Iran ♥",
    // SEO — swapped into <title>/<meta> when the language changes
    meta_title:"Business OS | An entire team, powered by AI",
    meta_desc:"A smart operating system for your business: an AI-powered CRM, financial analytics and an advisor that knows your business and decides for you.",
    meta_og_title:"Business OS — An entire team, powered by AI",
    meta_og_desc:"Smart CRM + financial analytics + an AI advisor for your business, at the price of one hire."
  }
};

const htmlEl = document.documentElement;
const langEl = document.getElementById('lang');
const langThumb = document.getElementById('langThumb');
const langOpts = [...langEl.querySelectorAll('.lang-opt')];

function placeThumb(){
  const active = langEl.querySelector('.lang-opt.active') || langOpts[0];
  langThumb.style.width = active.offsetWidth + 'px';
  langThumb.style.left = active.offsetLeft + 'px';
}
/* ---------- SEO: canonical URL + ?lang= parameter ----------
   The site is one document whose language is swapped client-side, so each
   language needs its own crawlable URL. `?lang=en` is that URL; the default
   Persian version stays at the bare origin. Everything else in the query
   string (utm_*, gclid, fbclid, …) is tracking noise that would otherwise
   fork this page into unlimited duplicate URLs, so it is stripped from the
   address bar and never reflected in the canonical.                        */
const SITE_ORIGIN = 'https://ctrlaltdev.me/business-os';
const SEO_PARAM = 'lang';
const OG_LOCALE = { fa:'fa_IR', en:'en_US' };

/** The one canonical URL for a language. Never contains tracking params. */
function canonicalFor(lang){
  return lang === 'en' ? SITE_ORIGIN + '/?' + SEO_PARAM + '=en' : SITE_ORIGIN + '/';
}

/** Keeps <title>, the meta description, OG/Twitter tags, the canonical link
 *  and the hreflang set in sync with the language actually being displayed. */
function applySeoMeta(lang, dict){
  const url = canonicalFor(lang);
  const set = (id, attr, val)=>{ const el = document.getElementById(id); if(el && val!=null) el.setAttribute(attr, val); };

  if(dict.meta_title) document.title = dict.meta_title;
  set('metaDesc',      'content', dict.meta_desc);
  set('ogTitle',       'content', dict.meta_og_title);
  set('ogDesc',        'content', dict.meta_og_desc);
  set('twTitle',       'content', dict.meta_og_title);
  set('twDesc',        'content', dict.meta_og_desc);
  set('ogUrl',         'content', url);
  set('ogLocale',      'content', OG_LOCALE[lang]);
  set('canonicalLink', 'href',    url);

  // og:locale:alternate must name the *other* locale.
  const alt = document.querySelector('meta[property="og:locale:alternate"]');
  if(alt) alt.setAttribute('content', OG_LOCALE[lang === 'en' ? 'fa' : 'en']);
}

/** Reflects the active language in the address bar without reloading, and
 *  drops tracking parameters so users copy/paste the canonical URL. */
function syncUrl(lang){
  if(!window.history || !history.replaceState) return;
  const url = new URL(window.location.href);
  url.search = lang === 'en' ? '?' + SEO_PARAM + '=en' : '';
  try{ history.replaceState(null, '', url.pathname + url.search + url.hash); }catch(e){}
}

function applyLang(lang, opts){
  const dict = I18N[lang]; if(!dict) return;
  htmlEl.setAttribute('lang', lang);
  htmlEl.setAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');
  document.querySelectorAll('[data-i18n]').forEach(el=>{ const k=el.getAttribute('data-i18n'); if(dict[k]!=null) el.textContent=dict[k]; });
  document.querySelectorAll('[data-i18n-html]').forEach(el=>{ const k=el.getAttribute('data-i18n-html'); if(dict[k]!=null) el.innerHTML=dict[k]; });
  document.querySelectorAll('[data-i18n-ph]').forEach(el=>{ const k=el.getAttribute('data-i18n-ph'); if(dict[k]!=null) el.setAttribute('placeholder',dict[k]); });
  const pop = document.querySelector('.plan.pop'); if(pop) pop.setAttribute('data-badge', dict.plan_badge);
  langOpts.forEach(o=> o.classList.toggle('active', o.dataset.lang===lang));
  placeThumb();
  requestAnimationFrame(placeThumb);
  applySeoMeta(lang, dict);
  if(!opts || opts.url !== false) syncUrl(lang);
  try{ localStorage.setItem('bos_lang', lang); }catch(e){}
}

/* Initial language. An explicit ?lang= wins over the stored preference so a
   shared or crawled link always renders the language it promises. */
const initialLang = (()=>{
  let param = null;
  try{ param = new URL(window.location.href).searchParams.get(SEO_PARAM); }catch(e){}
  if(param) param = param.toLowerCase().split('-')[0];
  if(I18N[param]) return param;
  let saved = null;
  try{ saved = localStorage.getItem('bos_lang'); }catch(e){}
  return saved === 'en' ? 'en' : 'fa';
})();
applyLang(initialLang);
function switchLang(lang){
  if(!I18N[lang] || lang === htmlEl.getAttribute('lang')) return;
  if(window.trackEvent) trackEvent('language_switch', { language: lang });
  // cancel any in-flight count-up so it can't overwrite the new language's numbers
  document.querySelectorAll('.hero-stat-num, .mstat .val').forEach(el=>{ if(el._countToken!=null) el._countToken++; });
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(reduce){ applyLang(lang); return; }
  // Modern path: native View Transitions — a smooth GPU dissolve, no blackout.
  if(document.startViewTransition){
    document.startViewTransition(()=> applyLang(lang));
    return;
  }
  // Fallback: a soft, brief opacity/blur dip while the text is swapped mid-way.
  document.body.classList.add('lang-anim');
  setTimeout(()=>{
    applyLang(lang);
    // fade back in on the next tick (setTimeout, not rAF — rAF is paused on hidden tabs)
    setTimeout(()=> document.body.classList.remove('lang-anim'), 20);
  }, 180);
}
langOpts.forEach(o=> o.addEventListener('click', ()=> switchLang(o.dataset.lang)));
window.addEventListener('resize', placeThumb);
if(document.fonts && document.fonts.ready){ document.fonts.ready.then(placeThumb); }

/* ============ nav + mobile ============ */
const nav = document.getElementById('nav');
const menuBtn = document.getElementById('menuBtn');
const mobileMenu = document.getElementById('mobileMenu');
const onScroll = ()=> nav.classList.toggle('scrolled', window.scrollY > 20 || mobileMenu.classList.contains('open'));
onScroll(); window.addEventListener('scroll', onScroll, {passive:true});
const setMenu = open=>{ mobileMenu.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); onScroll(); };
menuBtn.addEventListener('click', ()=> setMenu(!mobileMenu.classList.contains('open')));
mobileMenu.querySelectorAll('a').forEach(a=> a.addEventListener('click', ()=> setMenu(false)));

/* ============ reveal ============ */
const io = new IntersectionObserver((es)=>{ es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold:.12, rootMargin:'0px 0px -40px 0px' });
document.querySelectorAll('.reveal:not(.in)').forEach(el=> io.observe(el));

/* ============ extra JS-driven animations (all sections) ============ */
const REDUCE = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* 1) scroll progress bar */
const scrollProg = document.getElementById('scrollProg');
function updateProg(){
  const h = document.documentElement;
  const max = h.scrollHeight - h.clientHeight;
  const pct = max>0 ? (h.scrollTop || document.body.scrollTop) / max * 100 : 0;
  scrollProg.style.width = pct.toFixed(2) + '%';
}
updateProg();
window.addEventListener('scroll', updateProg, {passive:true});
window.addEventListener('resize', updateProg, {passive:true});

/* 2) 3D tilt on hover — applied across every card-like block in all sections */
function addTilt(el, max){
  let raf = 0;
  el.classList.add('tilt');
  el.addEventListener('pointermove', (e)=>{
    if(e.pointerType==='touch') return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left)/r.width - .5;
    const py = (e.clientY - r.top)/r.height - .5;
    if(raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(()=>{
      el.classList.add('tilting');
      el.style.transform = `perspective(820px) rotateX(${(-py*max).toFixed(2)}deg) rotateY(${(px*max).toFixed(2)}deg) translateY(-6px)`;
    });
  });
  el.addEventListener('pointerleave', ()=>{
    if(raf) cancelAnimationFrame(raf);
    el.classList.remove('tilting');
    el.style.transform = '';
  });
}
if(!REDUCE){
  document.querySelectorAll('.card, .step, .plan, .info-card, .panel, .band-perk, .info-val').forEach(el=> addTilt(el, 7));
}

/* 3) count-up numbers (hero stats + product mock) — animates on first view,
      final frame is set to the exact i18n text so formatting stays correct */
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const toLatinNum = s => s.replace(/[۰-۹]/g, d=> String(FA_DIGITS.indexOf(d)));
const toFaNum = s => s.replace(/[0-9]/g, d=> FA_DIGITS[+d]);
function groupThousands(intStr){ return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function animateCount(el){
  if(el.dataset.counted) return;
  const finalText = el.textContent;
  const m = finalText.match(/^(\D*?)([\d۰-۹][\d۰-۹.,]*)(\D*)$/);
  if(!m){ el.dataset.counted='1'; return; }
  const [, prefix, rawNum, suffix] = m;
  const persian = /[۰-۹]/.test(rawNum);
  const hasComma = rawNum.includes(',');
  const latin = toLatinNum(rawNum).replace(/,/g,'');
  const decimals = (latin.split('.')[1] || '').length;
  const target = parseFloat(latin);
  if(!isFinite(target)){ el.dataset.counted='1'; return; }
  el.dataset.counted='1';
  if(REDUCE) return; // leave final text as-is
  const token = (el._countToken = (el._countToken||0) + 1);
  const dur = 1200, t0 = performance.now();
  function frame(now){
    if(el._countToken !== token) return; // superseded (e.g. language switched)
    const p = Math.min((now - t0)/dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    if(p < 1){
      let val = (target * eased).toFixed(decimals);
      if(hasComma){ const [i,d] = val.split('.'); val = groupThousands(i) + (d?'.'+d:''); }
      if(persian) val = toFaNum(val);
      el.textContent = prefix + val + suffix;
      requestAnimationFrame(frame);
    } else {
      el.textContent = finalText; // exact i18n value
    }
  }
  requestAnimationFrame(frame);
}
const countIO = new IntersectionObserver((es)=>{
  es.forEach(e=>{ if(e.isIntersecting){ animateCount(e.target); countIO.unobserve(e.target); } });
}, { threshold:.6 });
document.querySelectorAll('.hero-stat-num, .mstat .val').forEach(el=> countIO.observe(el));

/* 3b) autopilot live feed — reveal actions in sequence on first view, then loop gently */
(function(){
  const ap = document.getElementById('autopilot');
  if(!ap) return;
  const rows = [...ap.querySelectorAll('.ap-row')];
  if(!rows.length) return;
  if(REDUCE){ rows.forEach(r=> r.classList.add('on')); return; }
  let timers = [];
  const clear = ()=>{ timers.forEach(clearTimeout); timers = []; };
  function play(){
    clear();
    rows.forEach(r=> r.classList.remove('on'));
    rows.forEach((r,i)=> timers.push(setTimeout(()=> r.classList.add('on'), 450 + i*750)));
    timers.push(setTimeout(play, 450 + rows.length*750 + 3800));
  }
  let started = false;
  const apIO = new IntersectionObserver((es)=>{
    es.forEach(e=>{
      if(e.isIntersecting && !started){ started = true; play(); }
      else if(!e.isIntersecting && started){ started = false; clear(); rows.forEach(r=> r.classList.remove('on')); }
    });
  }, { threshold:.35 });
  apIO.observe(ap);
})();

/* 4) magnetic primary buttons — gently pull toward the cursor */
if(!REDUCE){
  document.querySelectorAll('.btn-primary').forEach(btn=>{
    btn.addEventListener('pointermove', (e)=>{
      const r = btn.getBoundingClientRect();
      const mx = (e.clientX - r.left - r.width/2) * .18;
      const my = (e.clientY - r.top - r.height/2) * .3;
      btn.style.transform = `translate(${mx.toFixed(1)}px, ${(my-2).toFixed(1)}px)`;
    });
    btn.addEventListener('pointerleave', ()=>{ btn.style.transform=''; });
  });
}

/* ============ WebGL animated hero (three.js-style shader, no deps) ============ */
(function initGL(){
  const canvas = document.getElementById('gl');
  if(!canvas) return;
  let gl;
  try{ gl = canvas.getContext('webgl',{antialias:true,alpha:false,premultipliedAlpha:false}) || canvas.getContext('experimental-webgl'); }catch(e){}
  if(!gl){ canvas.style.display='none'; return; }
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';
  const fs = [
    // use highp where the GPU supports it, fall back to mediump on mobile
    // GPUs that lack it (prevents the banding/artifacts seen on some phones)
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'uniform vec2 u_res; uniform float u_time; uniform vec2 u_mouse;',
    'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);float a=hash(i),b=hash(i+vec2(1.,0.)),c=hash(i+vec2(0.,1.)),d=hash(i+vec2(1.,1.));vec2 u=f*f*(3.-2.*f);return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.02;a*=.5;}return v;}',
    'void main(){',
    ' vec2 uv=gl_FragCoord.xy/u_res.xy;',
    ' float asp=u_res.x/u_res.y;',
    ' vec2 p=vec2(uv.x*asp,uv.y)*2.3;',
    ' float t=u_time*0.05;',
    ' vec2 m=(u_mouse-0.5)*0.5;',
    ' vec2 q=vec2(fbm(p+t+m),fbm(p+vec2(3.1,1.7)-t));',
    ' float f=fbm(p+q*1.9+t*1.2);',
    ' vec3 base=vec3(0.02,0.10,0.08);',
    ' vec3 emer=vec3(0.06,0.66,0.46);',
    ' vec3 mint=vec3(0.33,0.98,0.80);',
    ' vec3 viol=vec3(0.45,0.36,0.95);',
    ' vec3 col=mix(base,emer,smoothstep(0.10,0.80,f));',
    ' col=mix(col,mint,smoothstep(0.50,1.0,q.x)*0.85);',
    ' col=mix(col,viol,smoothstep(0.60,1.0,q.y)*0.45);',
    ' float g=smoothstep(0.65,0.0,length(vec2((uv.x-0.72)*asp,uv.y-0.32)));',
    ' col+=mint*g*0.22;',
    ' col*=smoothstep(1.5,0.12,length(uv-vec2(0.5,0.45)));',
    ' col*=mix(0.82,1.05,smoothstep(0.0,0.55,uv.y));',
    ' col=col/(col+0.6)*1.5;',
    ' gl_FragColor=vec4(col,1.0);',
    '}'
  ].join('\n');
  function mk(type,src){ const s=gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s); return s; }
  const prog = gl.createProgram();
  gl.attachShader(prog, mk(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog, gl.LINK_STATUS)){ canvas.style.display='none'; return; }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog,'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const uRes = gl.getUniformLocation(prog,'u_res');
  const uTime = gl.getUniformLocation(prog,'u_time');
  const uMouse = gl.getUniformLocation(prog,'u_mouse');
  let mouse = [0.5,0.5], tMouse = [0.5,0.5];
  function resize(){
    const dpr = Math.min(window.devicePixelRatio||1, 1.6);
    const w = Math.round(canvas.clientWidth*dpr), h = Math.round(canvas.clientHeight*dpr);
    if(canvas.width!==w || canvas.height!==h){ canvas.width=w; canvas.height=h; gl.viewport(0,0,w,h); }
  }
  // resizing clears the canvas; with reduced motion there is no loop to repaint it
  window.addEventListener('resize', ()=>{ resize(); if(reduce) requestAnimationFrame(frame); }, {passive:true});
  window.addEventListener('pointermove', (e)=>{ tMouse=[e.clientX/window.innerWidth, 1-e.clientY/window.innerHeight]; }, {passive:true});
  resize();
  let startT = null;
  function frame(now){
    if(startT===null) startT=now;
    resize();
    mouse[0]+=(tMouse[0]-mouse[0])*0.05; mouse[1]+=(tMouse[1]-mouse[1])*0.05;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, (now-startT)/1000);
    gl.uniform2f(uMouse, mouse[0], mouse[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if(!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

/* ============ link rel hygiene ============
   Every in-page anchor already carries a static rel in the markup. This is the
   safety net for links added later: anything pointing off-site gets
   noopener/noreferrer (window.opener hijacking + referrer leakage) and is
   marked external so no ranking signal is passed to a third party. */
document.querySelectorAll('a[href]').forEach(a=>{
  const href = a.getAttribute('href') || '';
  if(!/^https?:\/\//i.test(href)) return;                 // internal / hash / mailto / tel
  if(href.indexOf(SITE_ORIGIN) === 0) return;             // our own absolute URL
  const rel = new Set((a.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
  rel.add('external'); rel.add('noopener'); rel.add('noreferrer');
  a.setAttribute('rel', [...rel].join(' '));
  if(!a.hasAttribute('target')) a.setAttribute('target', '_blank');
});

/* ============ CTA tracking ============
   One delegated listener instead of a handler per button. The plan name is
   read from the card the link sits in, so pricing interest is attributable. */
document.addEventListener('click', (e)=>{
  const a = e.target.closest('a.btn'); if(!a || !window.trackEvent) return;
  const plan = a.closest('.plan');
  trackEvent('select_content', {
    content_type: plan ? 'pricing_plan' : 'cta',
    item_id: plan ? (plan.querySelector('.plan-name')?.textContent.trim() || 'plan')
                  : (a.getAttribute('href') || '').replace('#','') || 'unknown',
    language: htmlEl.getAttribute('lang'),
  });
});

/* ============ contact form ============ */
const form = document.getElementById('contactForm');
const submitBtn = document.getElementById('cf_submit');
const submitLabel = submitBtn.querySelector('[data-i18n="contact_btn"]');
const result = document.getElementById('cf_result');
const formShownAt = Date.now();
form.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const dict = I18N[htmlEl.getAttribute('lang')];
  const name=cf_name.value.trim(), shop=cf_shop.value.trim(), email=cf_email.value.trim(), phone=cf_phone.value.trim(), message=cf_msg.value.trim();
  if(!name||!email||!phone||!shop) return;
  submitBtn.disabled=true;
  const prev = submitLabel.textContent;
  submitLabel.textContent = dict.contact_sending;
  result.className='form-msg';
  try{
    const res = await fetch('/api/v1/landing/contact',{ method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({name,email,phone,shop_name:shop,message,company:document.getElementById('cf_company').value,elapsed:Date.now()-formShownAt}) });
    if(res.status===200||res.status===201){
      result.className='form-msg ok'; result.textContent=dict.contact_ok; form.reset();
      // The conversion that matters. No personal data is sent to analytics —
      // only the fact that a lead was submitted, and in which language.
      if(window.trackEvent) trackEvent('generate_lead', {
        form_name:'contact', language: htmlEl.getAttribute('lang'),
      });
    }
    else throw new Error();
  }catch(err){ result.className='form-msg err'; result.textContent=dict.contact_err; }
  finally{ submitBtn.disabled=false; submitLabel.textContent=prev; }
});

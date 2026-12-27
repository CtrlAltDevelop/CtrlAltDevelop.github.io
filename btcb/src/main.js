// Page behaviour: builds the screenshot gallery and reveals sections on
// scroll. The gallery is data-driven so adding a capture means adding one
// line here, not editing markup.
const SHOTS = [
  { file: 'home.png', caption: 'Home — balance, movers and watchlist' },
  { file: 'market.png', caption: 'Market — 32 assets, live prices' },
  { file: 'spot.png', caption: 'Spot — order book and order ticket' },
  { file: 'chart.png', caption: 'Chart — native candlesticks' },
  { file: 'futures.png', caption: 'Futures — leverage, positions, PnL' },
  { file: 'wallet.png', caption: 'Wallet — funding, spot and futures' },
  { file: 'deposits.png', caption: 'Deposits — per asset, per network' },
  { file: 'convert.png', caption: 'OTC — instant quick convert' },
  { file: 'history.png', caption: 'History — orders and transfers' },
  { file: 'profile.png', caption: 'Profile — security and sessions' },
];

const gallery = document.getElementById('shots');

if (gallery) {
  for (const shot of SHOTS) {
    const figure = document.createElement('figure');
    figure.className = 'shot';

    const frame = document.createElement('div');
    frame.className = 'phone';

    const img = document.createElement('img');
    img.src = `screenshots/${shot.file}`;
    img.alt = shot.caption;
    img.loading = 'lazy';
    // A capture that has not been taken yet must not leave a broken frame.
    img.addEventListener('error', () => figure.remove());

    const caption = document.createElement('figcaption');
    caption.textContent = shot.caption;

    frame.append(img);
    figure.append(frame, caption);
    gallery.append(figure);
  }
}

const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'none';
      observer.unobserve(entry.target);
    }
  },
  { threshold: 0.12 },
);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

for (const section of reduceMotion.matches ? [] : document.querySelectorAll('.panel')) {
  section.style.opacity = '0';
  section.style.transform = 'translateY(24px)';
  section.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
  observer.observe(section);
}

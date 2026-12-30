/* The years behind the room and the street, for time.js. Data only: every fact is one that index.html already shows; `source` says where.
   date: as exact as it is known, 'YYYY', 'YYYY-MM' or 'YYYY-MM-DD'; null is today. org: a job of the career log that begins here.
   The words are the English keys of t(), and time.js passes them through it. tests/timeline.mjs compares all of it with index.html. */
export const TIMELINE = [
  { id: 'university', date: '2014', title: 'Biomedical engineering', text: 'I started a degree in biomedical engineering at Khavaran Institute of Higher Education. The first line of code was still three years away.', source: '#research' },
  { id: 'first-code', date: '2017', title: 'The first line of code', text: 'I started programming to analyze biomedical signals with neural networks. I was also head of the robotics and biomedical engineering laboratory, and three papers were out.', source: '#about-me, #research' },
  { id: 'alzheimer', date: '2018-03', title: 'A paper on Alzheimer’s disease', text: 'It looks for early signs in two places: CT images, and the brain’s response to a stimulus. It got its place on the wall beside the other papers.', source: '#research' },
  { id: 'katana', date: '2018-09', org: 'Katana', title: 'The first software job', text: 'I joined Katana as a backend developer. I automated trading strategies in MQL and Python, and built an application that tracked profit, loss and capital.', source: '#experience' },
  { id: 'cansat', date: '2019', title: 'A small satellite and a degree', text: 'Third place in the 6th CanSat small-satellite building competition. In the same year I finished my degree in biomedical engineering.', source: '#research' },
  { id: 'bull-x-bear', date: '2020-03', org: 'Bull-x-Bear', title: 'Accounting tools in Istanbul', text: 'I joined Bull-x-Bear as an application and backend developer. I built accounting tools for finance teams, a Flutter app for investors and reports for managers.', source: '#experience' },
  { id: 'freelance', date: '2023-07', org: 'Freelance', title: 'On my own', text: 'I built a copy-trading platform with an assistant that examines each trader’s own history. I also built Vu1, an event app with live interactions for guests.', source: '#experience' },
  { id: 'alpha-niro', date: '2024-11', org: 'Alpha Niro', title: 'From seven days to two hours', text: 'I joined Alpha Niro as a senior backend developer. I rebuilt the batch processing, and an analytics job that took seven days finished in two hours.', source: '#experience' },
  { id: 'btcb', date: '2025-08', org: 'BTCB', title: 'A trading app in nine languages', text: 'I joined BTCB as a senior Flutter developer. Over the next months I built trading screens for spot, futures and over-the-counter markets, for an app that is now on Google Play.', source: '#experience' },
  { id: 'deltafx', date: '2026-04', org: 'DeltaFX', title: 'A portal for traders', text: 'I joined DeltaFX as a senior full-stack developer. I built the Flutter client portal and the Django backend for its social feed.', source: '#experience' },
  { id: 'first-packages', date: '2026-08', title: 'The first packages', text: 'My first packages came out on pub.dev, and the first one on PyPI followed in the same month. The shelf got its first folders, and the street its first floors.', source: '#open-source' },
  { id: 'september', date: '2026-09', title: 'A matching engine', text: 'A matching engine and two outbox packages came out on PyPI. The checks and release steps that my repositories share went on the shelf too.', source: '#open-source' },
  { id: 'november', date: '2026-11', title: 'Work without a connection', text: 'One more package came out on pub.dev, offline_mutations. It keeps changes in a queue while there is no connection.', source: '#open-source' },
  { id: 'today', date: null, title: 'Today', text: 'This is the room as it is now, with {n} projects on the shelf. Each of them is also a floor in the street.', source: '#open-source' }
];

/* the papers under Education, by data-id. A span such as 2016–17 counts from the end of its last year, so a paper never hangs too early */
export const PAPERS_SINCE = { epilepsy: '2017', parkinson: '2017', 'truth-in-speech': '2017', 'android-health': '2018', alzheimer: '2018-03' };
export const CANSAT_SINCE = '2019';

/* the day a project card stands at, by data-slug. Public code: its first release on pub.dev or PyPI, or the first tag. Private code: UPDATED */
const UPDATED = {      // the last update of the repository on GitHub. When one was first released is not told here
  'ledger-service': '2026-12-29', 'uptime-monitor': '2026-12-29', summa: '2026-12-29', 'secure-letter-signing': '2026-12-29', power_cut: '2026-12-29', phonedock: '2026-12-29',
  'oauth-dpop-server': '2026-12-30', app_bugsink: '2026-12-30', taskforge: '2026-12-30', btcb: '2026-12-30', 'oauth2-identity-platform': '2026-12-30',
  'business-os': '2026-12-30', 'ai-platform-api': '2026-12-30', duoplay: '2026-12-30', cheshmak: '2026-12-30', 'storefront-demo': '2026-12-30'
};
export const SINCE = {
  toast_overlay: '2026-08-12', openapi_enum_patch: '2026-08-12', figma_tokens_gen: '2026-08-12',
  sliding_segmented_control: '2026-08-16', verdict: '2026-08-16', verdict_bloc: '2026-08-16',
  capsule_nav_bar: '2026-08-18', queued_toast: '2026-08-18', ohlcv_chart: '2026-08-18',
  dpop_client: '2026-08-23', safe_json_cast: '2026-08-23', indicator_tab_bar: '2026-08-23',
  diamond_percent_slider: '2026-08-25', anchored_popover: '2026-08-25', socket_hub: '2026-08-25', ruler_scrubber: '2026-08-25', 'django-ninja-starter': '2026-08-26',
  'ci-workflows': '2026-09-08', 'django-reliable-outbox': '2026-09-29', 'matching-engine': '2026-09-29', 'mdp-outbox': '2026-09-29',
  offline_mutations: '2026-11-30', sse_connect: '2026-12-28', ...UPDATED
};

/* the last day of a year, of a month, or the day itself: a stop shows everything there was by its end */
export const lastDay = (date) => (date.length === 4 ? `${date}-12-31` : date.length === 7 ? new Date(Date.UTC(+date.slice(0, 4), +date.slice(5), 0)).toISOString().slice(0, 10) : date);
/* what there was by a stop: how many jobs had begun, which papers were out, which projects were released */
export function asOf({ date }) {
  const day = lastDay(date), by = (d) => !!d && lastDay(d) <= day;
  return { day, jobs: TIMELINE.filter((s) => s.org && by(s.date)).length, papers: Object.keys(PAPERS_SINCE).filter((id) => by(PAPERS_SINCE[id])), cansat: by(CANSAT_SINCE), released: (slug) => by(SINCE[slug]) };
}

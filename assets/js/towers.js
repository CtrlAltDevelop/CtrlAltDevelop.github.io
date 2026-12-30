import { t } from './i18n.js?v=1';

/* The buildings of the street: one per kind of work, one floor per project. This is the only place that knows them.
   folders: the folders of the shelf that live in it, from the ground up. look: the facade (city-build.js), the inside (inside.js)
   and the frames on the wall (home.css, data-look). A new project card is a new floor, and the building grows. */
export const TOWERS = [
  { id: 'projects', name: t('Projects'), folders: ['project', 'product'], tint: 'coral', look: 'racks', w: 4.8, desc: t('Servers, apps and products. The products are on the top floors.') },
  { id: 'flutter', name: t('Dart & Flutter'), folders: ['flutter'], tint: 'cyan', look: 'glass', w: 4.3, desc: t('Packages published on pub.dev.') },
  { id: 'python', name: t('Python'), folders: ['python'], tint: 'lav', look: 'works', w: 4.4, desc: t('Packages published on PyPI.') },
  { id: 'personal', name: t('Personal'), folders: ['personal'], tint: 'peach', look: 'house', w: 3.9, desc: t('Things I made for myself and for fun.') }
];
/* the phone box at the end of the street: no lift and no floors, only the box itself (cabins.js) */
export const BOOTH = { id: 'phone', name: t('Phone box'), tint: 'coral', look: 'booth', floors: [] };
/* the exchange, between the first two buildings so that it is found early: no lift either, one hall (city-exchange.js) */
export const HALL = { id: 'exchange', name: t('Exchange'), tint: 'yellow', look: 'exchange', w: 5.2, floors: [], desc: t('A small market with play money. A real matching engine runs it, in your browser.') };
/* the buildings with their floors: floors[0] is the first one */
export const towersOf = (items) => TOWERS.map((q) => ({ ...q, floors: q.folders.flatMap((f) => items.filter((it) => it.folder === f)) })).filter((q) => q.floors.length);
/* the same buildings on a day in the past ('YYYY-MM-DD'). since: when each project was published, by its slug; a project without a day is
   left out, because nobody can say that it was there. A building may have no floors then: it is an empty lot */
export const asOf = (towers, date, since) => (date ? towers.map((q) => ({ ...q, floors: q.floors.filter((f) => since[f.slug] <= date) })) : towers);
/* what stands between home and the phone box, from left to right */
export const rowOf = (towers) => [...towers.slice(0, 1), HALL, ...towers.slice(1)];
/* where an address of the city is: { tower, floor }, floor -1 for a lift, the hall or the phone box; null for the street.
   today: the buildings with all their floors. A floor that is not built yet leads to its lift, and an empty lot to the street in front of it (lot).
   soon: the name of that floor */
export function findPlace(id, towers, today = towers) {
  const special = [BOOTH, HALL].find((q) => q.id === id); if (special) return { tower: special, floor: -1 };
  const at = today.findIndex((q) => q.id === id || q.floors.some((f) => f.slug === id)); if (at < 0) return null;
  const tower = towers[at], floor = tower.floors.findIndex((f) => f.slug === id), soon = floor < 0 && today[at].floors.find((f) => f.slug === id); return { tower, floor, lot: !tower.floors.length, soon: soon ? soon.name : '' };
}

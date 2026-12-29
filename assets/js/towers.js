/* The buildings of the street: one per kind of work, one floor per project. This is the only place that knows them.
   folders: the folders of the shelf that live in it, from the ground up. look: the facade (city-build.js), the inside (inside.js)
   and the frames on the wall (home.css, data-look). A new project card is a new floor, and the building grows. */
export const TOWERS = [
  { id: 'projects', name: 'Projects', folders: ['project', 'product'], tint: 'coral', look: 'racks', w: 4.8, desc: 'Servers, apps and products. The products are on the top floors.' },
  { id: 'flutter', name: 'Dart & Flutter', folders: ['flutter'], tint: 'cyan', look: 'glass', w: 4.3, desc: 'Packages published on pub.dev.' },
  { id: 'python', name: 'Python', folders: ['python'], tint: 'lav', look: 'works', w: 4.4, desc: 'Packages published on PyPI.' },
  { id: 'personal', name: 'Personal', folders: ['personal'], tint: 'peach', look: 'house', w: 3.9, desc: 'Things I made for myself and for fun.' }
];
/* the phone box at the end of the street: no lift and no floors, only the box itself (cabins.js) */
export const BOOTH = { id: 'phone', name: 'Phone box', tint: 'coral', look: 'booth', floors: [] };
/* the buildings with their floors: floors[0] is the first one */
export const towersOf = (items) => TOWERS.map((t) => ({ ...t, floors: t.folders.flatMap((f) => items.filter((it) => it.folder === f)) })).filter((t) => t.floors.length);

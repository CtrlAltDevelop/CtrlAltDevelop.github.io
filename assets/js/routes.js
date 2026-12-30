/* Where the camera goes, and where the owner stands, for every address of the site. This is the only place that knows it.
   A new place in the room is one new line here; room.js has no code for any single place.

   at     the point to look at, in metres: x to the right, y up, z towards the visitor.
          ROOM below is its size; the side walls are at half its width.
   yaw    which wall the camera faces: 0 the back one, -90 the left one, 90 the right one, 180 the one with the door. Always square to a wall:
          one view is one wall, and the things of the other walls fade away while the camera turns.
   pitch  how far it looks down, in degrees.
   see    width and height that must fit in the part of the window the text leaves free. The distance follows from it.
   phone  replaces any of these on an upright screen.
   me     where the owner stands: [x, z], what he does (the poses are in me.js) and, if furniture is in the way, a point to walk through.
   pin    where the dot of this address sits on its wall. The dots are the .spot links in index.html.
          pinYaw is the wall of the dot, when it is not the one the camera turns to.
   glass  the point is the desk's screen, and the project's own site is laid over it.

   An address is looked up as written (work/python), then as its group (work/*), then as its view (work). */
/* the curved screen of the desk: along the glass, up, half its width seen from the front, and how far its sides come forward */
export const GLASS = { w: 1.2, h: 0.52, half: 0.571, bow: 0.16 };
export const ROOM = { w: 4.6, h: 2.35, back: -2.1, front: 2.1 };

const L = -2.3, R = 2.3, B = -2.1, F = 2.1;      // the four walls
const by = (pose) => ({ at: [0.68, -1.5], pose, via: [0.68, -1] });      // between the desk and the shelf
const story = (pose) => ({ at: [-1.75, -0.6], pose });                    // between the résumé and the career log
const sofa = (pose) => ({ at: [1.5, 0.72], pose, via: [1.42, -0.6] });

const board = { at: [L, 1.35, -1.1], yaw: -90, pitch: 1, see: [2, 1.6], me: story('right') };
const papers = { at: [L, 1.45, 1.1], yaw: -90, pitch: 1, see: [2.25, 1.6], phone: { at: [L, 1.5, 1.27], see: [1.75, 1.5] }, me: { at: [-1.75, 0.06], pose: 'left' } };
/* one paper: x along the wall, y; he stands on its right */
const paper = (x, y, w = 1) => ({ at: [L, y - 0.03, -x - 0.12 * w], yaw: -90, pitch: 1, see: [1.05 * w, 0.74], phone: { at: [L, y - 0.03, -x], see: [0.72 * w, 0.62] }, me: { at: [-1.75, -x - 0.74 * w], pose: 'left' } });
const shelf = { at: [1.35, 0.9, -1.94], yaw: 0, pitch: 3, see: [2.1, 1.85], me: by('right') };
const folder = (i) => ({ at: [1.1 + i * 0.25, 1.13, -1.9], yaw: 0, pitch: 3, see: [1, 0.8], me: by('fold') });

const years = (phone) => ({ at: [L, 1.2, 0], yaw: -90, pitch: 2, see: [4.3, 2.1], phone, me: story('fold') });

export const ROUTES = {
  // the four walls
  welcome: { at: [0.35, 0.95, -1.7], yaw: 0, pitch: 2, see: [2, 1.6], me: by('wave') },
  home: { at: [0, 1.02, B], yaw: 0, pitch: 2, see: [4.7, 2.25], phone: { at: [0.55, 1.1, B], see: [3.4, 2.1] }, me: by('wave') },
  'home/left': { at: [L, 1.05, 0], yaw: -90, pitch: 2, see: [4.3, 2.2], phone: { at: [L, 1.1, -0.5], see: [3.1, 2.1] }, me: story('wave') },
  'home/right': { at: [R, 1.02, 0], yaw: 90, pitch: 2, see: [4.3, 2.3], phone: { at: [R, 1.1, -0.35], see: [3.4, 2.1] }, me: sofa('sofa') },

  'home/door': { at: [0, 1.05, F], yaw: 180, pitch: 2, see: [4.4, 2.3], phone: { at: [-0.62, 1.1, F], see: [2.9, 2.1] }, me: { at: [-1.66, 1.3], pose: 'wave' } },

  // out: the question at the door, then through it; from there city.js takes over. The window is another way to the door
  door: { at: [0, 1.1, F], yaw: 180, pitch: 1, see: [2.6, 2.1], me: { at: [0.62, 1.4], pose: 'left' }, pin: [0.34, 1.2, 2.02] },
  city: { at: [0, 1.15, F], yaw: 180, pitch: 0, see: [0.7, 0.8], me: { at: [0, 1.75], pose: 'fold' }, pin: [-1.58, 1.42, -2.02], pinYaw: 0 },

  // the room as it was, a stop of the timeline at a time (time.js). For three of them what is new hangs on the left wall
  time: { at: [0, 1.02, B], yaw: 0, pitch: 2, see: [4.7, 2.25], phone: { at: [0.4, 1.1, B], see: [3.4, 2] }, me: by('fold'), pin: [0.62, 1.84, -2.02] },
  'time/alzheimer': years({ at: [L, 1.45, 1.27], see: [1.75, 1.5] }),
  'time/katana': years({ at: [L, 1.35, -1], see: [2, 1.6] }),
  'time/cansat': years({ at: [L, 1.05, -1.05], see: [1.9, 1.7] }),

  // left wall
  hiring: { at: [L, 1.4, -0.3], yaw: -90, pitch: 1, see: [1.75, 1.5], me: story('left') },
  manager: board,
  experience: { ...board, pin: [L, 2.0, -1.35] },
  academic: papers,
  research: papers,
  papers: { ...papers, pin: [L, 1.86, 1.27] },
  'papers/alzheimer': paper(-1.85, 1.9),
  'papers/epilepsy': paper(-0.7, 1.9),
  'papers/android-health': paper(-1.85, 1.24),
  'papers/parkinson': paper(-0.7, 1.24),
  'papers/truth-in-speech': paper(-1.27, 1.09, 1.12),
  about: { at: [L, 1.1, -0.45], yaw: -90, pitch: 2, see: [2.1, 1.8], me: story('fold'), pin: [L, 1.5, 0] },

  // back wall
  approach: { at: [-0.55, 0.95, -1.7], yaw: 0, pitch: 4, see: [2.1, 1.5], me: { at: [-0.55, -1.28], pose: 'type', via: [-0.55, -0.9] } },
  collaborations: { at: [0, 1.05, -1.9], yaw: 0, pitch: 3, see: [2.3, 1.8], me: by('fold') },
  client: { at: [0, 1, -1.9], yaw: 0, pitch: 3, see: [2.2, 1.6], me: by('mug') },
  contact: { at: [0.5, 0.95, -1.6], yaw: 0, pitch: 3, see: [1.5, 1.3], me: by('phone'), pin: [-0.07, 0.72, -1.5] },
  developer: shelf,
  stack: shelf,
  work: { ...shelf, pin: [1.6, 1.4, -1.75] },
  'work/flutter': folder(0),
  'work/python': folder(1),
  'work/project': folder(2),
  'work/product': folder(3),
  'work/personal': folder(4),
  'work/*': { at: [-0.63, 1.07, -1.863], yaw: 0, pitch: 0, see: [1.34, 0.66], phone: { see: [0.86, 0.56] }, glass: true, me: by('mug') },
  books: { at: [1.05, 0.95, -1.9], yaw: 0, pitch: 3, see: [2.1, 1.75], me: by('book'), pin: [1.17, 0.66, -1.75] },

  // right wall
  guitars: { at: [R, 1.2, -1.35], yaw: 90, pitch: 2, see: [1.7, 2.05], me: { at: [1.6, -1.05], pose: 'left' }, pin: [R, 1.5, -1.6] },
  'guitars/*': { at: [1.6, 0.9, -1.15], yaw: 90, pitch: 2, see: [1.5, 1.4], me: { at: [1.6, -1.05], pose: 'hold' } },
  music: { at: [1.9, 0.9, -0.95], yaw: 90, pitch: 3, see: [1.9, 1.85], me: { at: [1.6, -1.12], pose: 'fold' }, pin: [1.95, 0.72, -0.72] },
  films: { at: [R, 1.12, 0.5], yaw: 90, pitch: 2, see: [2.1, 2.15], me: sofa('sofa'), pin: [R, 1.75, 0.5] },
  games: { at: [1.9, 1.08, 0.16], yaw: 90, pitch: 3, see: [2.5, 1.95], phone: { at: [1.9, 1.15, 0.16], see: [2.15, 1.75] }, me: sofa('pad'), pin: [2.25, 1.62, -0.71] }
};

/* a dot that opens no address: pressing it does something in the room */
export const SPOTS = { coffee: { pin: [0.25, 1.02, -1.55], yaw: 0, me: by('brew'), then: by('mug') } };

export const find = (key) => ROUTES[key] || ROUTES[key.split('/')[0] + '/*'] || ROUTES[key.split('/')[0]] || ROUTES.home;

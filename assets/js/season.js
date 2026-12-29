/* The four seasons. The date picks one (the astronomical seasons of the north, where the owner lives), and the visitor may pick another.
   This is the only place that knows what falls from the sky, what he takes along outside (take: drawn in me.js and room-season.js), its colours and the words of a season; room.js, city-build.js, cabins.js and
   rain.js ask season() while they build, so a change of season builds them again, like a change of theme. */
export const SEASONS = {
  spring: { name: 'Spring', rain: 0.45, falls: 'petals', tints: ['#F7B6CF', '#FBD9E4', '#F493B6'], bulbs: 4, sound: 'rain', hear: 'Rain sound', mat: 'mind the petals', note: ['It is', 'spring.', 'Go out →'], pillow: 'cactus',
    take: 'flowers', key: 'Flowers', ask: 'Spring is here. Take some flowers along?', yes: 'Take them', no: 'Leave them', sky: { light: ['#A9C4E8', '#DCD9EE', '#FBE3E6'], dark: ['#100D26', '#241E4C', '#4A3468'] }, air: { light: '#DDD7EA', dark: '#28224C' } },
  summer: { name: 'Summer', rain: 0, falls: 'motes', tints: ['#F2EDB4', '#FFE08A', '#FFFFFF'], bulbs: 0, sound: 'crickets', hear: 'Crickets', mat: 'mind the sun', note: ['It is', 'warm.', 'Go out →'], pillow: 'cyan',
    take: 'icecream', key: 'Ice cream', ask: 'It is hot outside. Take an ice cream?', yes: 'Yes, please', no: 'No, thanks', sky: { light: ['#79B7E6', '#BFE0F0', '#FCEFCB'], dark: ['#0B1030', '#1E2558', '#4B3B72'] }, air: { light: '#CFE1EA', dark: '#22285A' } },
  autumn: { name: 'Autumn', rain: 1, falls: 'leaves', tints: ['#E58A3C', '#C9553D', '#EDC35A'], bulbs: 3, sound: 'rain', hear: 'Rain sound', mat: 'mind the rain', note: ['It rains.', 'Go out', 'anyway →'], pillow: 'honey',
    take: 'umbrella', key: 'Umbrella', ask: 'It is raining. Take the umbrella?', yes: 'Take it', no: 'I like the rain', sky: { light: ['#B0B0D0', '#E2CFCB', '#F8DDB8'], dark: ['#120C1E', '#2A1C40', '#5C3450'] }, air: { light: '#E0D1D2', dark: '#2C2042' } },
  winter: { name: 'Winter', rain: 0, falls: 'snow', tints: ['#FFFFFF', '#EEF1FC', '#DCE3F7'], bulbs: 1, sound: 'wind', hear: 'Wind sound', mat: 'mind the snow', note: ['It snows.', 'Take a', 'scarf →'], pillow: 'lav',
    take: 'flask', key: 'Hot tea', ask: 'It is snowing. Take a flask of hot tea?', yes: 'Take it', no: 'I am warm', sky: { light: ['#B9C9E2', '#DDE4F0', '#F4F2F6'], dark: ['#0C1026', '#1C2448', '#3C4672'] }, air: { light: '#DEE4F0', dark: '#232A50' } }
};
const root = document.documentElement, KEY = 'season', STARTS = [[320, 'spring'], [621, 'summer'], [922, 'autumn'], [1221, 'winter']];      // month and day
export const byDate = (d = new Date()) => { const day = (d.getMonth() + 1) * 100 + d.getDate(); return STARTS.reduce((s, [from, id]) => (day >= from ? id : s), 'winter'); };
/* what the visitor picked, or '' while the date decides */
export const picked = () => { try { const s = localStorage.getItem(KEY); return SEASONS[s] ? s : ''; } catch (e) { return ''; } };
export function pick(id) { try { if (id) localStorage.setItem(KEY, id); else localStorage.removeItem(KEY); } catch (e) { /* private mode */ } root.dataset.season = id || byDate(); }
export const season = () => ({ id: root.dataset.season, ...SEASONS[root.dataset.season] });
root.dataset.season = picked() || byDate();

/* a still picture of the weather over a view that is painted on a canvas: windows, the open door */
export function drawFall(g, w, h, light, many = 70) {
  const s = season(), u = Math.min(w, h), at = (i) => [i * 0.7548776 % 1 * w, i * 0.5698403 % 1 * h];
  if (s.rain) { g.strokeStyle = light ? 'rgba(255,255,255,.75)' : 'rgba(201,196,240,.4)'; g.lineWidth = Math.max(1.5, u * 0.0045); g.beginPath(); for (let i = 0; i < many * s.rain; i++) { const [x, y] = at(i); g.moveTo(x, y); g.lineTo(x - u * 0.013, y + u * 0.06); } g.stroke(); }
  for (let i = 0; i < many * (s.id === 'winter' ? 1.3 : 0.32); i++) { const [x, y] = at(i + 31), k = u * (0.007 + i % 4 * 0.002); if (s.id === 'summer' && y < h * 0.45) continue; g.fillStyle = s.tints[i % 3]; g.beginPath(); if (s.falls === 'leaves' || s.falls === 'petals') g.ellipse(x, y, k * 2, k * 1.05, i * 1.3, 0, 7); else g.arc(x, y, k, 0, 7); g.fill(); }
  if (s.id === 'winter') { g.fillStyle = light ? '#FFFFFF' : '#C9CDEB'; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 8; i++) g.lineTo(i * w / 8, h * (0.965 - (i * 5 % 3) * 0.008)); g.lineTo(w, h); g.fill(); }
}

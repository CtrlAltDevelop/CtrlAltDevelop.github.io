/* A riff of our own and famous tunes for each of the four guitars, on strings that are computed here (Karplus-Strong), so there is no recording.
   The tunes are old enough to belong to everybody (composers who died before 1920, or traditional) and the settings for guitar are our
   own. Keep it so: a riff of a modern song is protected however short it is.
   A tune is written as notes, 'E4' or 'E4+B4', each one step long or 'E4:2' steps; '-' is a rest. */
const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, OPEN = [40, 45, 50, 55, 59, 64];
const midi = (n) => { const [, a, s, o] = /^([A-G])([#b]?)(\d)$/.exec(n); return NAMES[a] + (s === '#' ? 1 : s === 'b' ? -1 : 0) + 12 * (+o + 1); };
const line = (text, vel = 0.85, from = 0, step = 1) => { let t = from; return text.trim().split(/\s+/).filter((q) => q !== '|').flatMap((q) => { const [what, long] = q.split(':'), at = t; t += (long ? +long : 1) * step; return what === '-' ? [] : what.split('+').map((n) => [at, midi(n), vel]); }); };
/* a bass note, then the chord, for tunes in three */
const waltz = (bars, from, v) => bars.trim().split(/\s+/).flatMap((q, i) => { const [bass, chord] = q.split('/'), at = from + i * 3; return [[at, midi(bass), v], ...[1, 2].flatMap((b) => chord.split('+').map((n, k) => [at + b + k * 0.03, midi(n), v * 0.55]))]; });

const VOICE = {
  strat: { bright: 0.8, sustain: 0.9978, pick: 0.13, drive: 14, cab: 0.42, reverb: 0.16, level: 0.42, tone: [[110, 3], [750, 3], [2400, 4]] },      // through a loud amplifier
  semi: { bright: 0.4, sustain: 0.9962, pick: 0.22, drive: 1.6, cab: 0.55, reverb: 0.24, level: 0.6, tone: [[220, 4], [900, 2]] },                  // warm and nearly clean
  acoustic: { bright: 0.88, sustain: 0.9974, pick: 0.1, drive: 0, reverb: 0.18, level: 0.6, tone: [[110, 4], [240, 3], [5200, 3]] },                // steel strings
  classical: { bright: 0.32, sustain: 0.996, pick: 0.28, drive: 0, reverb: 0.3, level: 0.62, tone: [[105, 4], [330, 3]] }                            // nylon
};
const KING = 'B2 C#3 D3 E3 F#3 D3 F#3:2 | F3 C#3 F3:2 E3 C3 E3:2 | B2 C#3 D3 E3 F#3 D3 F#3 B3 | A3 F#3 D3 F#3 A3:4';
const up = (text, by) => text.replace(/([A-G]#?)(\d)/g, (_, n, o) => n + (+o + by));
const TUNES = {
  /* our own riffs, written for this site and taken from no song: one in the voice of each guitar */
  heavy: { pos: 2, step: 0.105, tail: 2, notes: () => { const gallop = 'E2:2 E2 E2 E2:2 E2 E2'; return line(`${gallop} C3+G3:3 B2+F#3:3 E2:2 | ${gallop} F2+C3:3 A2+E3:3 F#2+C#3:2 | ${gallop} C3+G3:3 B2+F#3:3 E2:2 | G2+D3:4 F#2+C#3:4 F2+C3:4 D3+A3:4 | E2+B2+E3:8`, 0.95); } },
  groove: { pos: 5, step: 0.15, tail: 1.8, notes: () => line('A2:2 - A2 C3:2 D3 D#3 E3:3 G3:2 E3 D3 C3 | A2:2 - A2 C3:2 D3 C3 A2:3 G2:2 A2+E3+A3:3 | A2:2 - A2 C3:2 D3 D#3 E3:3 G3:2 E3 D3 C3 | E4:2 D4 C4 A3:2 G3 E3 A2+E3+A3:8', 0.95) },
  storm: { pos: 2, step: 0.19, tail: 2.2, notes: () => line('A2 E3 A3 C4 E4 C4 A3 E3 | F2 C3 A3 C4 E4 C4 A3 C3 | D3 A3 D4 F4 E4 D4 A3 D3 | E2 B2 G#3 B3 D4 B3 G#3 B2 | A2+E3+A3+C4+E4:6', 0.95) },
  ember: { pos: 2, step: 0.17, tail: 2.2, notes: () => line('E2 B3 E4 F4 E4 B3 G#3 E3 | F2 C4 F4 G4 F4 C4 A3 F3 | G2 B3 D4 G4 F4 D4 B3 G3 | F2 A3 C4 F4 E4 C4 A3 F3 | E2+B2+E3+G#3+B3+E4:6', 0.95) },
  /* Grieg, In the Hall of the Mountain King (1875): low and muted, then an octave higher with the low strings under it */
  king: { pos: 4, step: 0.196, tail: 1.6, notes: () => [...line(KING, 0.8), ...line(up(KING, 1), 0.95, 32), ...line('B2:4 B2:4 F3:4 E3:4 B2:4 B2:4 A2:4 A2:4', 0.6, 32), ...line('B2+F#3+B3:4', 1, 64)] },
  /* Beethoven, Symphony No. 5 (1808) */
  fifth: { pos: 3, step: 0.19, tail: 1.8, notes: () => [...line('- G3+G2 G3+G2 G3+G2 Eb3+Eb4:7 - F3+F2 F3+F2 F3+F2 D3+D4:8', 1), ...line('- G3 G3 G3 Eb3 Ab3 Ab3 Ab3 G3 Eb4 Eb4 Eb4 C4:4 - G3 G3 G3 D3 Ab3 Ab3 Ab3 G3 F4 F4 F4 D4:4 - G4 G4 F4 Eb4:2', 0.9, 21), ...line('G2+G3 G2+G3 G2+G3 C3+G3+C4:6', 1, 58)] },
  /* Joplin, The Entertainer (1902) */
  entertainer: { pos: 5, step: 0.19, tail: 1.8, notes: () => [...line('D4 D#4 E4 C5:2 E4 C5:2 E4 C5:6 C5 D5 D#5 E5 C5 D5 E5:2 B4 D5:2 C5:6', 0.95), ...line('C3:2 E3+G3:2 Bb2:2 E3+G3:2 F2:2 F3+A3:2 C3:2 E3+G3:2 G2:2 E3+G3:2 G2:2 F3+G3:2 C3:2 G2:2 C3+E3+G3:2', 0.5, 2)] },
  /* When the Saints Go Marching In, traditional */
  saints: { pos: 3, step: 0.27, tail: 1.8, notes: () => [...line('- C4 E4 F4 G4:5 C4 E4 F4 G4:5 C4 E4 F4 G4:2 E4:2 C4:2 E4:2 D4:4 - - E4 F4 G4:2 E4:2 C4:2 D4:2 C4:4', 0.95), ...line('C3 E3 G3 E3 C3 E3 G3 E3 C3 E3 G3 E3 C3 E3 G3 E3 C3:2 G2:2 A2:2 C3:2 G2 B2 D3 B2 C3 B2 A2 G2 C3:2 G2:2 A2:2 G2:2 C3+E3+G3:4', 0.5, 4)] },
  /* Greensleeves, traditional, 16th century: its second half, which comes home */
  greensleeves: { pos: 2, step: 0.4, tail: 2.2, notes: () => [...line('E4 | G4:2 A4 | B4:1.5 C5:0.5 B4 | A4:2 F#4 | D4:1.5 E4:0.5 F#4 | G4:1.5 F#4:0.5 E4 | D#4:1.5 C#4:0.5 D#4 | E4:3 | E4:3', 1), ...waltz('E2/G3+B3 E2/G3+B3 D3/F#3+A3 D3/F#3+A3 E2/G3+B3 B2/F#3+A3 E2/G3+B3', 1, 0.7), ...line('E2+B2+E3+G3+B3', 0.6, 22)] },
  /* Amazing Grace, to the tune New Britain (1829) */
  grace: { pos: 2, step: 0.52, tail: 2.4, notes: () => [...line('D4 | G4:2 B4:0.5 G4:0.5 | B4:2 A4 | G4:2 E4 | D4:2 D4 | G4:2 B4:0.5 G4:0.5 | B4:2 A4 | G4:3', 1), ...waltz('G2/D3+B3 G2/D3+B3 C3/G3+C4 G2/D3+B3 G2/D3+B3 D3/A3+C4', 1, 0.65), ...line('G2+D3+B3', 0.7, 19)] },
  /* Beethoven, Für Elise (1810) */
  elise: { pos: 7, step: 0.2, tail: 2, notes: () => [...line('E5 D#5 E5 D#5 E5 B4 D5 C5 A4:3 C4 E4 A4 B4:3 E4 G#4 B4 C5:3 E4 E5 D#5 E5 D#5 E5 B4 D5 C5 A4:3 C4 E4 A4 B4:3 E4 C5 B4 A4:4', 0.95), ...line('A2 E3 A3:4 E2 E3 G#3:4 A2 E3 A3:4 -:6 A2 E3 A3:4 E2 E3 G#3:4 A2 E3 A3:2', 0.6, 8)] },
  /* Romance, anonymous, 19th century */
  romance: { pos: 5, step: 0.185, tail: 2.2, notes: () => { const top = 'B4 B4 B4 B4 A4 G4 G4 F#4 E4 E4 G4 B4 E5 E5 E5 E5 D5 C5 C5 B4 A4 A4 B4 C5 B4 A4 G4 F#4 G4 F#4', n = line(top, 1, 0, 3); for (let i = 0; i < 30; i++) { const bar = Math.floor(i / 3), am = bar === 6 || bar === 7, b7 = bar === 9; n.push([i * 3 + 1, midi(am ? 'C4' : 'B3'), 0.42], [i * 3 + 2, midi(am || b7 ? 'A3' : 'G3'), 0.4]); if (i % 3 === 0) n.push([i * 3, midi(am ? 'A2' : b7 ? 'B2' : 'E2'), 0.75]); } return [...n, ...line('E2+G3+B3+E4', 0.8, 90)]; } }
};
/* where each note is played: a free string, and the fret nearest to the hand */
function frets(notes, pos) {
  const out = []; for (let i = 0, j; i < notes.length; i = j) {
    j = i; while (j < notes.length && notes[j][0] - notes[i][0] < 0.01) j++;
    const used = new Set(); for (const [t, m, v] of notes.slice(i, j).sort((a, b) => b[1] - a[1])) { let best = 0, cost = 1e9; OPEN.forEach((o, s) => { const f = m - o, k = f < 0 || f > 17 ? 1e6 : (f ? Math.abs(f - pos) : 1.5) + (used.has(s) ? 1e3 : 0); if (k < cost) { cost = k; best = s; } }); used.add(best); out.push([t, best, m, v]); }
  } return out;
}
function pluck(out, rate, at, freq, vel, secs, t) {
  const period = rate / freq - 0.5, n = Math.floor(period), frac = period - n, line = new Float32Array(n + 1), a = (1 - frac) / (1 + frac);
  let lp = 0; for (let i = 0; i < n; i++) { lp += t.bright * ((Math.random() * 2 - 1) - lp); line[i] = lp; }
  const gap = Math.max(1, Math.round(n * t.pick)), src = line.slice(); let mean = 0; for (let i = 0; i < n; i++) { line[i] = src[i] - 0.85 * src[(i - gap + n) % n]; mean += line[i] / n; } let pk = 0; for (let i = 0; i < n; i++) { line[i] -= mean; pk = Math.max(pk, Math.abs(line[i])); }
  const start = Math.round(at * rate), end = Math.min(out.length, start + Math.round(secs * rate)), g = vel / (pk || 1), rel = Math.round(0.03 * rate), keep = t.sustain ** Math.max(0.35, Math.min(1.6, 220 / freq)); let p = 0, x1 = 0, y1 = 0, prev = 0;
  for (let i = start; i < end; i++) { const v = line[p], avg = (v + prev) * 0.5 * keep; prev = v; const y = a * (avg - y1) + x1; x1 = avg; y1 = y; line[p] = y; p = p + 1 === n ? 0 : p + 1; out[i] += v * g * Math.min(1, (end - i) / rel); }
}
/* Samples, plus the moment, the string and the fret of every note. */
export function render(guitar, tune, rate) {
  const v = VOICE[guitar], t = TUNES[tune], notes = frets(t.notes().sort((a, b) => a[0] - b[0]), t.pos), last = notes[notes.length - 1][0] * t.step, end = last + t.tail, out = new Float32Array(Math.ceil(end * rate)), next = {};
  for (const [b, s, m, vel] of [...notes].reverse()) { const at = b * t.step + 0.03, until = next[s] ?? end; next[s] = at; pluck(out, rate, at, 440 * 2 ** ((m - 69) / 12), vel, Math.min(3.4, until - at + 0.03), v); }
  if (v.drive) for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * v.drive) / v.drive ** 0.6;
  if (v.cab) { let a = 0, b = 0; for (let i = 0; i < out.length; i++) { a += v.cab * (out[i] - a); b += v.cab * (a - b); out[i] = b; } }      // the loudspeaker takes the fizz away
  let pk = 0; for (const x of out) pk = Math.max(pk, Math.abs(x)); const fade = 0.5 * rate; for (let i = 0; i < out.length; i++) out[i] *= 0.7 / pk * Math.min(1, (out.length - i) / fade);
  return { samples: out, hits: notes.map(([b, s, m]) => [b * t.step + 0.03, s, m - OPEN[s]]), seconds: end };
}
let ctx = null, now = null; const cache = {};
export function stop() { if (now) { const n = now; now = null; n.out.gain.setTargetAtTime(0, ctx.currentTime, 0.05); n.src.stop(ctx.currentTime + 0.3); } }
export function play(guitar, tune, onEnd) {
  if (!VOICE[guitar] || !TUNES[tune]) return null;
  ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); stop();
  const v = VOICE[guitar], c = cache[guitar + tune] ||= render(guitar, tune, ctx.sampleRate), buf = ctx.createBuffer(1, c.samples.length, ctx.sampleRate); buf.copyToChannel(c.samples, 0);
  const src = ctx.createBufferSource(); src.buffer = buf; let node = src; for (const [f, g] of v.tone) { const b = ctx.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.Q.value = 1; b.gain.value = g; node.connect(b); node = b; }
  const out = ctx.createGain(), wet = ctx.createGain(), rev = ctx.createConvolver(), L = Math.round(ctx.sampleRate * 1.5), ir = ctx.createBuffer(2, L, ctx.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 3; }
  rev.buffer = ir; wet.gain.value = v.reverb; out.gain.value = v.level; node.connect(out); node.connect(rev); rev.connect(wet); wet.connect(out); out.connect(ctx.destination);
  const start = ctx.currentTime + 0.05; src.start(start); const me = now = { src, out }; src.onended = () => { if (now === me) { now = null; onEnd && onEnd(); } }; return { ctx, start, hits: c.hits };
}

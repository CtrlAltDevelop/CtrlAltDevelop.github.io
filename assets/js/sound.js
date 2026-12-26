/* Four short original melodies, played on plucked strings that are computed here
   (Karplus-Strong), so there is no recording and nobody's copyright involved.
   A note is [beat, string, midi, velocity]; string 0 is the lowest. */
const TUNES = {
  // a clean blues figure in E minor
  strat: { bpm: 100, bright: 0.72, sustain: 0.9965, pick: 0.13, drive: 2.2, reverb: 0.2, tone: [[95, 2], [2600, 5]], notes: [
    [0, 0, 40, 0.8], [0, 1, 47, 0.6], [0.5, 3, 62, 0.8], [1, 3, 64, 0.9], [1.5, 4, 67, 0.9], [2, 4, 69, 1], [2.33, 4, 70, 0.7], [2.67, 4, 71, 1], [3.5, 5, 74, 0.8],
    [4, 1, 45, 0.8], [4, 5, 76, 1], [5, 5, 74, 0.7], [5.5, 4, 71, 0.9], [6, 4, 69, 0.8], [6.5, 4, 67, 0.8], [7, 3, 64, 0.9], [7.5, 3, 62, 0.6],
    [8, 0, 43, 0.8], [8, 3, 59, 0.7], [8.5, 3, 62, 0.8], [9, 4, 67, 0.9], [9.5, 4, 71, 0.9], [10, 1, 45, 0.7], [10, 4, 69, 1], [10.67, 4, 67, 0.7], [11.33, 3, 64, 0.8],
    [12, 0, 40, 0.9], [12.03, 1, 47, 0.7], [12.06, 2, 52, 0.7], [12.09, 3, 55, 0.7], [12.12, 4, 62, 0.7], [12.15, 5, 67, 0.8]] },
  // two-five-one with a walking answer
  semi: { bpm: 112, bright: 0.34, sustain: 0.9958, pick: 0.22, drive: 1.1, reverb: 0.26, tone: [[220, 4], [900, 2]], notes: [
    [0, 1, 50, 0.7], [0, 2, 53, 0.55], [0, 3, 60, 0.55], [0, 4, 64, 0.6], [1.67, 4, 65, 0.6], [2, 4, 69, 0.8], [2.67, 5, 72, 0.7], [3, 5, 71, 0.8], [3.67, 4, 69, 0.6],
    [4, 0, 43, 0.7], [4, 2, 53, 0.5], [4, 3, 59, 0.5], [4, 4, 64, 0.6], [5.67, 4, 67, 0.6], [6, 4, 65, 0.8], [6.67, 4, 64, 0.6], [7, 3, 62, 0.8], [7.67, 3, 59, 0.6],
    [8, 1, 48, 0.75], [8, 2, 52, 0.55], [8, 3, 59, 0.55], [8, 4, 62, 0.6], [9, 4, 64, 0.8], [9.67, 4, 67, 0.7], [10, 5, 71, 0.8], [10.67, 5, 74, 0.6], [11, 5, 71, 0.6], [11.67, 4, 67, 0.6],
    [12, 1, 45, 0.7], [12.05, 2, 55, 0.6], [12.1, 3, 60, 0.6], [12.15, 4, 64, 0.65], [12.2, 5, 71, 0.6]] },
  // strummed chords with a tune on top
  acoustic: { bpm: 104, bright: 0.86, sustain: 0.9972, pick: 0.1, drive: 0, reverb: 0.16, tone: [[110, 4], [240, 3], [5200, 3]], strum: [
    [0, [43, 47, 50, 55, 62, 67], 1], [1.5, [null, null, 50, 55, 62, 67], 0.6], [2, [43, 47, 50, 55, 62, 67], 0.75], [2.5, [null, null, 50, 55, 62, 69], 0.55], [3.5, [null, null, 50, 55, 62, 71], 0.6],
    [4, [null, 48, 52, 55, 62, 67], 1], [5.5, [null, null, 52, 55, 62, 67], 0.6], [6, [null, 48, 52, 55, 62, 67], 0.75], [6.5, [null, null, 52, 55, 62, 69], 0.55], [7.5, [null, null, 52, 55, 62, 67], 0.6],
    [8, [40, 47, 52, 55, 62, 67], 1], [9.5, [null, null, 52, 55, 62, 67], 0.6], [10, [null, null, 50, 57, 62, 66], 0.9], [11, [null, null, 50, 57, 62, 67], 0.6], [11.5, [null, null, 50, 57, 62, 66], 0.6],
    [12, [43, 47, 50, 55, 62, 67], 0.95]] },
  // a broken-chord study in A minor
  classical: { bpm: 84, bright: 0.3, sustain: 0.9952, pick: 0.28, drive: 0, reverb: 0.3, tone: [[105, 4], [330, 3]], notes: [] }
};
[[45, 57, 60, 64, 72], [41, 57, 60, 65, 69], [43, 55, 59, 62, 71], [40, 56, 59, 64, 68]].forEach(([b, a, c, d, top], bar) => [[0, b < 43 ? 0 : 1, b, 0.85], [0, 5, top, 0.8], [0.5, 2, a, 0.5], [1, 3, c, 0.55], [1.5, 4, d, 0.6], [2, 3, c, 0.5], [2.5, 2, a, 0.45], [2.5, 5, top - (bar % 2 ? 1 : 0), 0.5]].forEach(([t, s, m, v]) => TUNES.classical.notes.push([bar * 3 + t, s, m, v])));
[[12, 1, 45, 0.8], [12.08, 2, 57, 0.6], [12.16, 3, 60, 0.6], [12.24, 4, 64, 0.65], [12.32, 5, 69, 0.75]].forEach((n) => TUNES.classical.notes.push(n));
TUNES.acoustic.notes = TUNES.acoustic.strum.flatMap(([t, c, v]) => c.map((m, s) => m && [t + (v < 0.7 ? 5 - s : s) * 0.028, s, m, v * (0.72 + 0.28 * (s > 2))]).filter(Boolean)).sort((a, b) => a[0] - b[0]);

function pluck(out, rate, at, freq, vel, secs, t) {
  const period = rate / freq - 0.5, n = Math.floor(period), frac = period - n, line = new Float32Array(n + 1), a = (1 - frac) / (1 + frac);
  let lp = 0; for (let i = 0; i < n; i++) { lp += t.bright * ((Math.random() * 2 - 1) - lp); line[i] = lp; }
  const gap = Math.max(1, Math.round(n * t.pick)), src = line.slice(); let mean = 0; for (let i = 0; i < n; i++) { line[i] = src[i] - 0.85 * src[(i - gap + n) % n]; mean += line[i] / n; } let pk = 0; for (let i = 0; i < n; i++) { line[i] -= mean; pk = Math.max(pk, Math.abs(line[i])); }
  const start = Math.round(at * rate), end = Math.min(out.length, start + Math.round(secs * rate)), g = vel / (pk || 1), rel = Math.round(0.06 * rate), keep = t.sustain ** Math.max(0.35, Math.min(1.6, 220 / freq)); let p = 0, x1 = 0, y1 = 0, prev = 0;
  for (let i = start; i < end; i++) { const v = line[p], avg = (v + prev) * 0.5 * keep; prev = v; const y = a * (avg - y1) + x1; x1 = avg; y1 = y; line[p] = y; p = p + 1 === n ? 0 : p + 1; out[i] += v * g * Math.min(1, (end - i) / rel); }
}
/* Samples plus the moment each string is struck. */
export function render(id, rate) {
  const t = TUNES[id], beat = 60 / t.bpm, end = t.notes[t.notes.length - 1][0] * beat + 3.2, out = new Float32Array(Math.ceil(end * rate)), next = {};
  for (const [b, s, m, v] of [...t.notes].reverse()) { const at = b * beat + 0.03, until = next[s] ?? end; next[s] = at; pluck(out, rate, at, 440 * 2 ** ((m - 69) / 12), v, Math.min(3.4, until - at + 0.05), t); }
  if (t.drive) for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * t.drive) / t.drive ** 0.6;
  let pk = 0; for (const v of out) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i < out.length; i++) out[i] *= 0.7 / pk;
  return { samples: out, hits: t.notes.map(([b, s]) => [b * beat + 0.03, s]).sort((a, b) => a[0] - b[0]), seconds: end };
}
let ctx = null, now = null; const cache = {};
export function stop() { if (now) { const n = now; now = null; n.out.gain.setTargetAtTime(0, ctx.currentTime, 0.05); n.src.stop(ctx.currentTime + 0.3); } }
export function play(id, onEnd) {
  if (!TUNES[id]) return null;
  ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); stop();
  const c = cache[id] ||= render(id, ctx.sampleRate), t = TUNES[id], buf = ctx.createBuffer(1, c.samples.length, ctx.sampleRate); buf.copyToChannel(c.samples, 0);
  const src = ctx.createBufferSource(); src.buffer = buf; let node = src; for (const [f, g] of t.tone) { const b = ctx.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.Q.value = 1; b.gain.value = g; node.connect(b); node = b; }
  const out = ctx.createGain(), wet = ctx.createGain(), rev = ctx.createConvolver(), L = Math.round(ctx.sampleRate * 1.5), ir = ctx.createBuffer(2, L, ctx.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 3; }
  rev.buffer = ir; wet.gain.value = t.reverb; out.gain.value = 0.55; node.connect(out); node.connect(rev); rev.connect(wet); wet.connect(out); out.connect(ctx.destination);
  const start = ctx.currentTime + 0.05; src.start(start); const me = now = { src, out }; src.onended = () => { if (now === me) { now = null; onEnd && onEnd(); } }; return { ctx, start, hits: c.hits };
}

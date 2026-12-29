/* The sound of the street, made here from noise and simple tones: rain with single drops near the ear, wind in winter, crickets in summer. */
let ctx = null, out = null, timer = 0, kind = ''; const mixes = {};
const LOUD = 0.32, TICK_MS = 90;
function noise(seconds) { const b = ctx.createBuffer(2, ctx.sampleRate * seconds, ctx.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return b; }
function layer(to, buffer, type, frequency, gain, q = 0.4) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buffer; s.loop = true; f.type = type; f.frequency.value = frequency; f.Q.value = q; g.gain.value = gain; s.connect(f).connect(g).connect(to); s.start(); return { f, g }; }
function slow(param, hertz, depth) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hertz; g.gain.value = depth; o.connect(g).connect(param); o.start(); }
function blip(to, f, end, loud, secs) { const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(), t = ctx.currentTime; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(end, t + secs * 0.7); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + secs); p.pan.value = Math.random() * 1.6 - 0.8; o.connect(g).connect(p).connect(to); o.start(t); o.stop(t + secs + 0.01); }
const KINDS = {
  rain: { build(to) { const n = noise(4); layer(to, n, 'bandpass', 5200, 0.5); layer(to, n, 'lowpass', 420, 0.8); layer(to, n, 'bandpass', 1500, 0.22); }, tick(to) { if (Math.random() < 0.6) { const f = 900 + Math.random() * 1700; blip(to, f, f * 0.55, 0.02 + Math.random() * 0.05, 0.07); } } },
  wind: { build(to) { const n = noise(5), a = layer(to, n, 'bandpass', 420, 1.1, 1.6), b = layer(to, n, 'bandpass', 900, 0.3, 4); slow(a.f.frequency, 0.09, 180); slow(a.g.gain, 0.13, 0.55); slow(b.f.frequency, 0.07, 320); slow(b.g.gain, 0.11, 0.24); }, tick() {} },
  crickets: { build(to) { layer(to, noise(4), 'lowpass', 300, 0.25); }, tick(to) { const t = Math.floor(performance.now() / TICK_MS); if (t % 11 < 4) blip(to, 4300, 4250, 0.05, 0.06); if (t % 17 < 5) blip(to, 4900, 4850, 0.025, 0.05); } }
};
export function start(what = 'rain') {
  if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination); }
  kind = what; if (!mixes[kind]) { mixes[kind] = ctx.createGain(); mixes[kind].connect(out); KINDS[kind].build(mixes[kind]); } for (const k in mixes) mixes[k].gain.value = k === kind ? 1 : 0;
  ctx.resume(); out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(LOUD, ctx.currentTime, 0.6); clearInterval(timer); timer = setInterval(() => KINDS[kind].tick(mixes[kind]), TICK_MS);
}
export function stop() { if (!ctx) return; clearInterval(timer); out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, 0.25); setTimeout(() => { if (out.gain.value < 0.01) ctx.suspend(); }, 1500); }

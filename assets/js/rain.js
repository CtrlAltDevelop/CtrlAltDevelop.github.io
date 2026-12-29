/* The sound of the rain, made here from noise: a soft hiss, a low rumble on the roofs, and single drops near the ear. */
let ctx = null, out = null, timer = 0;
const LOUD = 0.32, DROP_MS = 90;
function noise(seconds) { const b = ctx.createBuffer(2, ctx.sampleRate * seconds, ctx.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return b; }
function layer(buffer, type, frequency, gain) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buffer; s.loop = true; f.type = type; f.frequency.value = frequency; f.Q.value = 0.4; g.gain.value = gain; s.connect(f).connect(g).connect(out); s.start(); }
function drop() {
  const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(), t = ctx.currentTime, f = 900 + Math.random() * 1700; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.05); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.02 + Math.random() * 0.05, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07); p.pan.value = Math.random() * 1.6 - 0.8; o.connect(g).connect(p).connect(out); o.start(t); o.stop(t + 0.08);
}
export function start() {
  if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination); const n = noise(4); layer(n, 'bandpass', 5200, 0.5); layer(n, 'lowpass', 420, 0.8); layer(n, 'bandpass', 1500, 0.22); }
  ctx.resume(); out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(LOUD, ctx.currentTime, 0.6); clearInterval(timer); timer = setInterval(() => { if (Math.random() < 0.6) drop(); }, DROP_MS);
}
export function stop() { if (!ctx) return; clearInterval(timer); out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, 0.25); setTimeout(() => { if (out.gain.value < 0.01) ctx.suspend(); }, 1500); }

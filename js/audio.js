// All sound is made here with Web Audio, no files: night crickets, the ball rolling, tiny feet, and a kalimba tune that grows as you get further.
import { store } from './input.js';
let A, out, mus, roll, rf, night, hum, noise, next = 0, step = 0, on = store.get('sound', true), playing = false, level = 0, lastStep = 0;
const hz = n => 220 * 2 ** (n / 12), CH = [[0, 7, 12, 16], [-3, 4, 9, 12], [-7, 5, 9, 12], [-5, 2, 7, 14]], TUNE = [12, 0, 16, 0, 19, 0, 16, 14, 12, 0, 9, 0, 12, 0, 0, 7], TUNE2 = [19, 0, 21, 19, 16, 0, 14, 0, 12, 0, 14, 16, 0, 12, 9, 0], VOL = 1.0;
export function start() {
  if (A) { A.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); const c = A.createDynamicsCompressor(); c.connect(A.destination); out = A.createGain(); out.gain.value = on ? VOL : 0; out.connect(c); mus = A.createGain(); mus.gain.value = .3; mus.connect(out);
  const dl = A.createDelay(1), fb = A.createGain(), lp = A.createBiquadFilter(); dl.delayTime.value = .33; fb.gain.value = .32; lp.frequency.value = 1800; mus.connect(dl); dl.connect(lp).connect(fb).connect(dl); lp.connect(out); // a little night air behind the tune
  noise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = (type, f, q) => { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(0, Math.random()); return [g, b]; };
  [roll, rf] = loop('lowpass', 240, 1.2); [night] = loop('bandpass', 5200, 9); night.gain.value = .05; const m = A.createOscillator(), mg = A.createGain(); m.frequency.value = 6.3; mg.gain.value = .035; m.connect(mg).connect(night.gain); m.start();
  hum = A.createGain(); hum.gain.value = 0; for (const f of [100, 200, 301]) { const o = A.createOscillator(), g = A.createGain(); o.type = 'sawtooth'; o.frequency.value = f; g.gain.value = .12 * 100 / f; o.connect(g).connect(hum); o.start(); } hum.connect(out); next = A.currentTime + .1;
}
export const isOn = () => on; export function toggle() { on = !on; store.set('sound', on); if (A) out.gain.setTargetAtTime(on ? VOL : 0, A.currentTime, .05); return on; }
export const quiet = q => { if (!A) return; if (q) A.suspend(); else A.resume(); };
function env(g, t, a, v, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function tone(f, t, v, d, type = 'sine', to = out, f2 = f, a = .006) { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, a, v, d); o.connect(g).connect(to); o.start(t); o.stop(t + a + d + .05); return o; }
function hiss(t, v, d, f, f2, q = .8, type = 'bandpass', to = out, a = .01) { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, a, v, d); s.connect(b).connect(g).connect(to); s.start(t, Math.random()); s.stop(t + a + d + .05); }
const kal = (f, t, v, d = .9) => { tone(f, t, v, d, 'sine', mus); tone(f * 2.01, t, v * .22, d * .5, 'sine', mus); tone(f * 5.42, t, v * .16, .09, 'sine', mus); }; // a plucked metal tongue
const run = fn => (...a) => { if (A && A.state === 'running') fn(A.currentTime + .005, ...a); };
export const fx = {
  hop: run(t => { tone(210, t, .22, .16, 'triangle', out, 480); hiss(t, .1, .08, 1800, 900); }), look: run(t => { [12, 16, 19, 24, 28].forEach((n, i) => tone(hz(n + 12), t + i * .055, .06, .9)); }),
  tick: run((t, v = 1) => { tone(150, t, .22 * v, .09, 'triangle', out, 80); hiss(t, .12 * v, .06, 1400, 600); }), bonk: run(t => { tone(230, t, .4, .13, 'triangle', out, 95); tone(620, t, .12, .05, 'square', out, 300); hiss(t, .26, .14, 900, 300); }),
  nug: run((t, n) => { const f = hz([12, 14, 16, 19, 21, 24, 26, 28, 31, 33][Math.min(9, (n - 1) % 10)]); hiss(t, .16, .06, 700, 400); tone(f, t + .01, .2, .28, 'triangle'); tone(f * 2, t + .05, .08, .3); }), rustle: run(t => { for (let i = 0; i < 3; i++) hiss(t + i * .05, .1, .07, 3000 + i * 700, 2000, 1.4); }),
  stomp: run((t, q) => { tone(70, t, .9 * q, .5, 'sine', out, 28); hiss(t, .5 * q, .3, 300, 80, .7, 'lowpass'); hiss(t + .04, .12 * q, .5, 1500, 500); }), squash: run(t => { tone(300, t, .3, .3, 'sine', out, 60); hiss(t, .4, .2, 600, 150); tone(90, t + .95, .3, .22, 'triangle', out, 420); }),
  chitter: run(t => { for (let i = 0; i < 7; i++) tone(900 + 500 * Math.random(), t + i * .045, .06, .03, 'square'); }), grab: run(t => { hiss(t, .3, .1, 800, 400); for (let i = 0; i < 4; i++) tone(500 + 200 * Math.random(), t + i * .06, .07, .04, 'square'); }), kick: run(t => { tone(160, t, .5, .14, 'triangle', out, 60); hiss(t, .3, .1, 1500, 500); tone(700, t + .05, .13, .6, 'sine', out, 180); }),
  tweezer: run(t => { tone(1900, t, .06, .7, 'sine', out, 700); tone(1320, t + 1.1, .08, .3); tone(1980, t + 1.12, .06, .3); }), hat: run(t => { hiss(t, .4, .12, 700, 250); tone(120, t, .35, .16, 'triangle', out, 80); }), hatoff: run(t => { hiss(t, .24, .5, 500, 2600, .8, 'bandpass', out, .04); [12, 16, 19, 24].forEach((n, i) => tone(hz(n), t + .08 + i * .06, .13, .4, 'triangle')); }),
  power: run((t, up) => { tone(up ? 60 : 300, t, .16, up ? .9 : .6, 'sawtooth', out, up ? 200 : 40, .03); if (!up) [0, 7, 12, 16, 19, 24, 28].forEach((n, i) => tone(hz(n), t + .5 + i * .07, .12, 1.4, 'triangle')); else hiss(t, .1, .3, 3000, 5000, 3); }),
  dig: run(t => hiss(t, .16, .07, 900 + 700 * Math.random(), 400)), win: run(t => { [[0, 4, 7, 12], [5, 9, 12, 17], [7, 12, 16, 19, 24]].forEach((c, k) => c.forEach((n, i) => { tone(hz(n), t + k * .3 + i * .03, .13, k === 2 ? 1.6 : .4, 'triangle'); tone(hz(n + 12), t + k * .3 + i * .03, .05, k === 2 ? 1.4 : .3); })); }),
};
export function stepSound(s) { if (!A || A.state !== 'running' || Math.floor(s / 1.15) === lastStep) return; lastStep = Math.floor(s / 1.15); hiss(A.currentTime, .035 + .02 * Math.random(), .025, 2600 + 900 * Math.random(), 1500, 1.5, 'bandpass', out, .003); }
export { stepSound as step };
export const stage = n => { level = n; }; export function music(p) { playing = p; level = 0; if (A) next = Math.max(next, A.currentTime + .05); }
export function tick(v, city, st) { // called every frame
  if (!A || A.state !== 'running') return; const t = A.currentTime, hat = st === 3; roll.gain.setTargetAtTime(Math.min(.34, (v / 14) ** 1.5 * .26), t, .08); rf.frequency.setTargetAtTime(130 + v * 14, t, .1); hum.gain.setTargetAtTime(city * .05, t, .2); mus.gain.setTargetAtTime((playing ? .34 : .24) * (hat ? .7 : 1), t, .4); if (next < t - .5) next = t + .05;
  while (next < t + .16) {
    const s = step % 16, bar = (step >> 4) % 4, c = CH[bar], q = 60 / (playing ? 104 + level * 2 : 92) / 4, big = playing && level === 5, tn = ((step >> 6) % 2 ? TUNE2 : TUNE)[(s + bar * 4) % 16]; if (s % 4 === 0) kal(hz(c[0] - 12), next, s ? .16 : .26, 1.1);
    if ([3, 6, 11, 14].includes(s)) kal(hz(c[1 + (step * 3 + bar) % 3]), next, .15); if (tn && (playing || s % 2 === 0)) kal(hz(tn), next, big ? .26 : .2); if (big && tn) kal(hz(tn + 12), next, .1);
    if (playing && level > 0 && s % 2 === 0) hiss(next, s % 8 === 4 ? .06 : .03, .04, 6800, 5600, 1, 'highpass', mus, .006); if (playing && (level === 1 || level > 3 || level === 2) && [0, 6, 10].includes(s)) tone(s ? 105 : 82, next, .5, .2, 'sine', mus, 48); if (playing && level > 3 && [4, 12, 15].includes(s)) tone(230, next, .12, .06, 'triangle', mus, 170);
    step++; next += q * (s % 2 ? .92 : 1.08);
  }
}

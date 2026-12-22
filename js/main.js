// Straight Home: roll a dung ball 10 metres from the pile in a straight line, with the Milky Way as your only compass.
import { T, V, G, gy, canvas, clamp, lerp, ss, h2, n2, wob, paintGalaxy, aimGalaxy, resize, render, post, view, renderer, LITE } from './kit.js';
import { makeBeetle, makeBall, makeTweezers, roll, walk, perch, stand, blink } from './beetle.js';
import { GOAL, CITY_A, makeWorld, makeProps, makeTrail, makeElephant, makeBrim, makeGuide, makeIdeal, makePile } from './world.js';
import { makePuffs, makeSparks, makeMotes, makeMeteor, makeBits } from './fx.js';
import { makeInput, store } from './input.js';
import * as snd from './audio.js';
const { sin, cos, PI, abs, min, max, floor, hypot, sqrt, exp, random } = Math, $ = i => document.getElementById(i), Q = new URLSearchParams(location.search), D2R = PI / 180, UP = V(0, 1, 0);
const LINK = 'https://youtube.com/shorts/rQ4rjqERUfU';

// ---------- the scene ----------
paintGalaxy(); aimGalaxy([0, .31, -1], [.10, 1, .38]);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .4, 14000), world = makeWorld(), props = makeProps(), trail = makeTrail(9000), ele = makeElephant(), brim = makeBrim(), guide = makeGuide(), ideal = makeIdeal(), pile = makePile();
const me = makeBeetle(), foe = makeBeetle({ tint: new T.Color(2.3, 1.15, .75) }), ballG = new T.Group(), ballM = makeBall(), tw = makeTweezers(), puffs = makePuffs(110), sparks = makeSparks(50), motes = makeMotes(LITE ? 50 : 110, { box: [60, 22, 60], size: .10, alpha: .55 }), meteor = makeMeteor(), bits = makeBits(puffs, sparks);
ballG.add(ballM); foe.root.visible = false; tw.visible = false; tw.scale.setScalar(.55); pile.position.y = gy(0, 0) - 1; scene.add(world.g, props.g, trail, ele.g, brim, guide, ideal, pile, me.root, foe.root, ballG, tw, bits.gr, puffs, sparks, motes, meteor);

// ---------- state ----------
const DS = .1, MAXN = 60000, PX = new Float32Array(MAXN), PZ = new Float32Array(MAXN), PA = new Float32Array(MAXN), S = { mode: 'title', t: 0 };
const grams = R => 4.19 * R ** 3 * .95, radius = g => Math.cbrt(g / 3.98), R0 = radius(24), RMAX = 3, RMIN = 1.55;
const P = s => { const n = S.n - 1, k = s / DS; if (k >= n) { const e = s - n * DS; return { x: PX[n] + sin(S.a) * e, z: PZ[n] + cos(S.a) * e, a: S.a }; } if (k <= 0) return { x: PX[0] + sin(PA[0]) * s, z: PZ[0] + cos(PA[0]) * s, a: PA[0] }; const i = floor(k), f = k - i; return { x: lerp(PX[i], PX[i + 1], f), z: lerp(PZ[i], PZ[i + 1], f), a: lerp(PA[i], PA[i + 1], f) }; };
function reset() {
  Object.assign(S, { a: PI, s: 0, n: 1, x: 0, z: -19, v: 0, r: 19, m: grams(R0), R: R0, showR: R0, q: new T.Quaternion(), turn: 0, bump: 0, lift: 0, vy: 0, squash: 0, stun: 0, dance: null, blend: 0, guide: 0, hat: 0, hatOn: false, hop: 0, thief: null, nextThief: 90, taken: new Set(), hits: new Set(), stage: -1, ele: null, eleDone: false, tw: null, clock: 0, shake: 0, eaten: 0, kicked: 0, bonks: 0, end: null, face: 0, trailOff: 0, yaw: PI, streak: 0, power: false, off: null, miss: 0, grabs: 0 });
  PX[0] = 0; PZ[0] = -19; PA[0] = PI; trail.userData.reset(); trail.userData.mat.uniforms.uW.value = 0; brim.visible = false; ele.g.visible = false; tw.visible = false; foe.root.visible = false; me.hat.visible = false; me.root.visible = true; me.root.scale.setScalar(1); ballG.visible = true; G.uCloud.value = 0; G.uMilky.value = 1; G.uCity.value.setScalar(0); world.city.u.uLit.value = 0; world.stars.uStars.value = 1; G.uFogD.value = .00055; guide.material.uniforms.uA.value = 0; cam.up.copy(UP);
}
const dev = () => S.a - PI, facing = () => V(sin(S.a), 0, cos(S.a)), centre = () => V(S.x, gy(S.x, S.z) + S.R * .985 + S.lift, S.z);
let msgT = 0; const msg = (a, b = '', d = 2.6) => { $('msg').innerHTML = `${a}${b ? `<small>${b}</small>` : ''}`; $('msg').classList.add('s'); msgT = d; };
const HOP = () => ({ keys: 'Press Space', mouse: 'Click', touch: 'Tap HOP ON', tilt: 'Tap the screen', pad: 'Press A' }[I.mode]);
const setMass = g => { S.m = clamp(g, grams(RMIN), grams(RMAX)); S.R = radius(S.m); };

// ---------- things lying around: decided by the place itself, so any direction works ----------
const CELL = 21; function cell(i, j) {
  const h = h2(i * 1.31 + 7, j * 1.77 - 3), x = (i + .5 + (h2(i, j) - .5) * .72) * CELL, z = (j + .5 + (h2(j + 9, i - 4) - .5) * .72) * CELL, r = hypot(x, z); if (r < 52 || r > GOAL + 60) return null;
  const u = h2(i - 31, j + 17), k = h2(i * 3.1, j * 2.3), d = ss(40, 260, r); let kind, R = 0, s = 1;
  if (h < .14) { kind = 'nug'; s = .9 + .6 * u; R = .62 * s; } else if (h < .14 + .17 * d + .07 * ss(500, 900, r)) { kind = 'rock' + floor(k * 3); s = 1.1 + 1.7 * u * u; R = s * .95; } else if (h < .40) { kind = 'twig'; s = .8 + .5 * u; R = 2.6 * s; } else if (h < .62) { kind = 'tuft'; s = .7 + .6 * u; R = 1.6; } else if (h < .62 + .06 * d) { kind = 'tall' + floor(k * 3); s = .75 + .4 * u; R = 1.9; } else return null;
  return { kind, x, z, s, R, a: k * 6.283, key: i + '_' + j };
}
function near(x, z, rad, f) { const i0 = floor((x - rad) / CELL), i1 = floor((x + rad) / CELL), j0 = floor((z - rad) / CELL), j1 = floor((z + rad) / CELL); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = cell(i, j); if (c && !S.taken.has(c.key)) f(c); } }

// ---------- one step of the game ----------
function hit(kind, c, side, k) { // knocked off course: side = which way it throws you
  S.turn += side * k; S.shake = max(S.shake, .5); I.rumble(.5, 120); if (kind === 'rock') { S.v *= .22; S.vy = 9; S.bonks++; setMass(S.m * .965); snd.fx.bonk(); const p = V(c.x, gy(c.x, c.z) + 1, c.z); bits.ring(p, 7, 3, .8); bits.spray(p.lerp(centre(), .5), 14, V(0, 9, 0), 6, 0xb98a4c, 1.4); S.face = .7; } else { S.vy = 5; S.v *= .7; snd.fx.tick(.5); }
}
function sim(dt, steer, taps) {
  S.clock += dt; const st = S.stage, r = S.r;
  // the button: up on the ball for a look around
  if (taps && !S.dance && S.stun <= 0 && S.lift < .3) { S.dance = { t: 0, d: S.hatOn ? 1.05 : 1.9, yaw: S.a + PI, dir: S.hop % 2 ? -1 : 1 }; S.hop++; snd.fx.hop(); bits.ring(centre().setY(gy(S.x, S.z)), 6, 3.4, .7); if (S.thief?.on) kick(); }
  if (S.dance) {
    const d = S.dance; d.t += dt; if (!d.done && d.t > d.d * .45) { d.done = true; if (S.hatOn) { S.hat++; snd.fx.rustle(); if (S.hat >= 3) hatOff(); else msg(['', 'ONE', 'TWO'][S.hat], S.hat === 1 ? 'It is coming loose' : 'Once more'); } else { S.guide = 5.5; snd.fx.look(); } }
    if (d.t >= d.d) { S.dance = null; S.v = 3; } S.v *= exp(-9 * dt);
  } else if (S.stun > 0) { S.stun -= dt; S.v *= exp(-9 * dt); } else { const want = (st >= 5 ? 19 : 15.6) - 1.6 * (S.R - R0) - 2.2 * abs(steer) * .5 - (S.thief?.on ? 3.4 : 0) - S.brush * 4; S.v += (want - S.v) * (1 - exp(-2.6 * dt)); }
  // steering, the wobble of walking backwards, and what pulls you sideways
  const go = clamp(S.v / 12), hard = st < 0 ? .45 : st === 0 ? .7 : st === 3 ? 1.25 : 1; let w = steer * 62 + go * hard * (13 * wob(S.clock * .55, 1) + 9 * wob(S.clock * 1.3, 4)); if (S.brush > 0) w += 26 * wob(S.clock * 2.2, 8) * S.brush;
  if (st === 4) w += go * 9 * clamp((CITY_A + dev()) * 2, -1, 1); if (S.thief?.on) w += S.thief.side * 21;
  const kickT = S.turn * (1 - exp(-7 * dt)); S.turn -= kickT; if (!S.dance && S.stun <= 0) S.a -= w * D2R * dt * clamp(S.v / 6) + kickT * D2R;
  const ds = S.v * dt; S.miss += min(90, abs(dev()) / D2R % 360) * ds; S.s += ds; S.x += sin(S.a) * ds; S.z += cos(S.a) * ds; S.r = hypot(S.x, S.z); while (S.n * DS <= S.s && S.n < MAXN) { PX[S.n] = S.x; PZ[S.n] = S.z; PA[S.n] = S.a; S.n++; }
  S.q.premultiply(new T.Quaternion().setFromAxisAngle(V(cos(S.a), 0, -sin(S.a)), ds / S.R)); S.vy -= 46 * dt; S.lift = max(0, S.lift + S.vy * dt); if (S.lift === 0) { if (S.vy < -5) { bits.ring(V(S.x, gy(S.x, S.z), S.z), 6, 2.6, .6); snd.fx.tick(.7); } S.vy = 0; }
  // what the ball runs into
  let brush = 0; const F = facing(), R = S.R; near(S.x, S.z, R + 5, c => {
    const dx = c.x - S.x, dz = c.z - S.z, d = hypot(dx, dz), lat = dx * F.z - dz * F.x, side = lat > 0 ? 1 : -1; // lat > 0: it lies to the left of the way you go
    if (c.kind === 'nug') { if (d < R * .95 + c.R) { S.taken.add(c.key); S.eaten++; S.streak++; setMass(S.m + 3.2 * c.s ** 2); snd.fx.nug(S.streak); const p = V(c.x, gy(c.x, c.z) + 1, c.z); bits.spray(p, 12, V(0, 9, 0), 4, 0xe8c47e, 1.2); for (let i = 0; i < 5; i++) bits.star(p.clone().add(V((random() - .5) * 3, random() * 2.4, (random() - .5) * 3)), .9, .55); pop('g'); } return; }
    if (c.kind.startsWith('tu') || c.kind === 'tall0' || c.kind === 'tall1' || c.kind === 'tall2') { const e = R * .8 + c.R - d; if (e > 0) brush = max(brush, c.kind === 'tuft' ? .5 : 1); if (e > 0 && !S.hits.has(c.key)) { S.hits.add(c.key); snd.fx.rustle(); bits.spray(V(c.x, 1.4, c.z), 8, V(0, 7, 0), 4, 0xe9cf8c, 1); } return; }
    if (c.kind[0] === 'r') { const e = R * .94 + c.R - d; if (e > 0 && d > .01) { const k = e / d * min(1, 14 * dt); S.x -= dx * k; S.z -= dz * k; } } // roll around it, not through it
    if (S.hits.has(c.key)) { if (d > R + c.R + 3) S.hits.delete(c.key); return; }
    if (c.kind === 'twig') { const ax = cos(c.a), az = -sin(c.a), al = clamp(-dx * ax - dz * az, -c.R, c.R), q = hypot(dx + ax * al, dz + az * al); if (q < R * .45) { S.hits.add(c.key); hit('twig', c, side, 9); } return; }
    if (d < R * .86 + c.R && dx * F.x + dz * F.z > -.5) { S.hits.add(c.key); hit('rock', c, side, 24 + 12 * (1 - min(1, abs(lat) / 3))); }
  }); S.brush = brush;
  elephant(dt); thief(dt); tweezers(dt); S.guide = max(0, S.guide - dt); S.squash = max(0, S.squash - dt); S.face = max(0, S.face - dt);
  // where you are in the night
  const next = [120, 250, 450, 650, 850].filter(x => S.r > x).length; if (next > S.stage && S.clock > .1) { S.stage = next; enter(next); }
  if (S.r >= GOAL) finish(true); else if (S.s > 2700) finish(false);
}
function enter(n) {
  snd.stage(n); if (n === 0) msg('KEEP THE MILKY WAY<br>OVER YOUR BALL', { keys: 'Steer with the left and right arrows', mouse: 'Steer with the mouse', touch: 'Steer with your left thumb', tilt: 'Tilt to steer', pad: 'Steer with the stick' }[I.mode], 4.6);
  if (n === 1) { msg('ELEPHANT!', 'Mind the feet'); startElephant(); } if (n === 2) msg('CLOUDS', `Lost? ${HOP()} and look around`, 3.6); if (n === 3) { S.tw = { t: 0 }; }
  if (n === 4) { if (S.hatOn || S.tw) { S.hat = 3; hatOff(); } msg('CITY LIGHTS', 'They pull you sideways', 3); snd.fx.power(true); } if (n === 5) { msg('POWER CUT', 'There it is. Go!', 3); snd.fx.power(false); S.power = true; for (let i = 0; i < 3; i++) setTimeout(() => { S.met = { t: S.t, a: random() }; }, 500 + i * 1500); }
}
// the elephant crosses in front of you
function startElephant() { const f = facing(), side = V(f.z, 0, -f.x), at = V(S.x, 0, S.z).addScaledVector(f, 78); S.ele = { t: 0, o: at.clone().addScaledVector(side, 290), d: side.clone().negate(), k: [] }; ele.g.visible = true; }
const HIP = [[95, -34, 0], [95, 34, .5], [-95, -34, .25], [-95, 34, .75]];
function elephant(dt) {
  const e = S.ele; if (!e) return; e.t += dt; const go = 58 * e.t; ele.g.position.copy(e.o).addScaledVector(e.d, go); ele.g.position.y = gy(e.o.x, e.o.z); ele.g.rotation.y = Math.atan2(-e.d.z, e.d.x); if (go > 720) { S.ele = null; ele.g.visible = false; return; }
  const st = 118, duty = .62; let up = 0; ele.legs.forEach((l, i) => {
    const [hx, hz, off] = HIP[i], ph = go / st + off, k = floor(ph), f = ph - k, at = kk => hx + (kk + .5 * duty - off) * st - go; let x = at(k), y = 0; const wn = ele.warn[i]; if (f > duty) { const u = (f - duty) / (1 - duty); x = lerp(x, at(k + 1), ss(0, .92, u)); y = 26 * sin(PI * Math.pow(u, .8)); wn.position.set(at(k + 1), .3, hz); wn.scale.setScalar(23); wn.material.uniforms.uA.value = .95 * u; up += y; } else { wn.material.uniforms.uA.value = .95; wn.position.set(x, .3, hz); wn.scale.setScalar(22); }
    l.position.set(x, y, hz); l.rotation.set(0, -PI / 2, (hx - x) / 220); const w = ele.g.localToWorld(V(x, 0, hz)), d = hypot(w.x - S.x, w.z - S.z);
    if (e.k[i] !== undefined && e.k[i] !== k) { const q = exp(-d / 90); S.shake = max(S.shake, 1.7 * q); snd.fx.stomp(q); I.rumble(q, 260); w.y = gy(w.x, w.z); bits.ring(w, 15, 26, 7, 1.1, 5); if (d > 24) S.vy = max(S.vy, 11 * q); if (d < 17 + S.R) squash(w); } e.k[i] = k;
    if (f < duty && d < 17 + S.R * .8 && !S.squash && S.stun <= 0) { const F = facing(), lat = (w.x - S.x) * F.z - (w.z - S.z) * F.x; hit('rock', { x: lerp(S.x, w.x, .3), z: lerp(S.z, w.z, .3) }, lat > 0 ? 1 : -1, 40); S.stun = .25; const p = V(S.x - w.x, 0, S.z - w.z).normalize(); shove(w.x + p.x * (17.6 + S.R), w.z + p.z * (17.6 + S.R)); }
  }); ele.body.position.y = up * .10; ele.tail.position.y = ele.body.position.y; ele.tail.rotation.x = .16 * sin(e.t * 2.2);
}
const shove = (x, z) => { const d = hypot(x - S.x, z - S.z), a = Math.atan2(x - S.x, z - S.z), n = max(1, Math.round(d / DS)), x0 = S.x, z0 = S.z; for (let i = 1; i <= n && S.n < MAXN; i++) { PX[S.n] = lerp(x0, x, i / n); PZ[S.n] = lerp(z0, z, i / n); PA[S.n] = S.a; S.n++; } S.s = (S.n - 1) * DS; S.x = x; S.z = z; void a; };
function squash() { S.squash = 1.35; S.stun = 1.35; S.dance = null; setMass(S.m * .78); snd.fx.squash(); msg('SQUASHED', 'Elephants never look down', 2); bits.spray(centre(), 26, V(0, 14, 0), 12, 0xb98a4c, 1.8); pop('g'); }
// lazy beetles that would rather steal a ball than roll one
function thief(dt) {
  let h = S.thief; if (!h) { if (S.r > S.nextThief && !S.tw && S.r < 940 && !S.ele && S.stage !== 3) { const sd = random() < .5 ? -1 : 1, f = facing(), p = V(S.x, 0, S.z).addScaledVector(f, 30).addScaledVector(V(f.z, 0, -f.x), sd * 34); S.thief = { x: p.x, z: p.z, a: 0, s: 0, side: sd, on: false, t: 0, path: [] }; foe.root.visible = true; snd.fx.chitter(); if (!S.grabs) msg('THIEF!', `${HOP()} to kick it off`); } return; }
  h.t += dt; if (h.fly) { h.fly += dt; if (h.fly > 1.3) { S.thief = null; foe.root.visible = false; S.nextThief = S.r + 125 + random() * 80; } return; }
  if (!h.on) { const dx = S.x - h.x, dz = S.z - h.z, d = hypot(dx, dz), f = facing(), a = Math.atan2(dx + f.x * d * .55, dz + f.z * d * .55); let e = a - h.a; if (!h.s) h.a = a; else h.a += clamp(Math.atan2(sin(e), cos(e)), -3 * dt, 3 * dt); const v = min(19, 9 + h.t * 4) * dt; h.x += sin(h.a) * v; h.z += cos(h.a) * v; h.s += v; if (d < S.R + 1.7 && !S.dance) { h.on = true; h.at = h.t; S.grabs++; const la = dx * f.z - dz * f.x; h.side = la > 0 ? 1 : -1; snd.fx.grab(); S.shake = max(S.shake, .4); if (S.grabs > 1) msg('THIEF!', `${HOP()} to kick it off`, 1.8); } else if (d < S.R + 2.4 && S.dance) kick(); else if (h.t > 14) { S.thief = null; foe.root.visible = false; S.nextThief = S.r + 70; } }
  else { setMass(S.m - 2.4 * dt); if (floor(h.t * 5) !== floor((h.t - dt) * 5)) bits.spray(centre(), 2, V(0, 5, 0), 3, 0xb98a4c, 1.1); if (h.t - h.at > 9) kick(); }
}
function kick() { const h = S.thief; if (!h || h.fly) return; h.on = false; h.fly = .001; h.p0 = foe.root.position.clone(); const f = facing(); h.v = V(f.z, 0, -f.x).multiplyScalar(-h.side * 15).addScaledVector(f, 7).setY(17); S.kicked++; snd.fx.kick(); S.shake = max(S.shake, .5); I.rumble(.7, 160); bits.spray(h.p0, 12, V(0, 8, 0), 6, 0xb98a4c, 1.3); for (let i = 0; i < 5; i++) bits.star(h.p0.clone().add(V((random() - .5) * 4, random() * 3, (random() - .5) * 4)), 1.2, .5); if (S.kicked === 1) msg('GET YOUR OWN', '', 1.4); }
// the scientists arrive with a hat
function tweezers(dt) { const w = S.tw; if (!w) return; const a = w.t; w.t += dt; if (a === 0) { msg('UH OH', 'Look up', 1.6); snd.fx.tweezer(); } if (a < 1.75 && w.t >= 1.75) { S.hatOn = true; S.hat = 0; me.hat.visible = true; brim.visible = true; snd.fx.hat(); S.shake = max(S.shake, .3); msg('THEY GAVE YOU A HAT', `No sky now. ${HOP()} 3 times to shake it off`, 4); } if (w.t > 3) S.tw = null; }
function hatOff() { S.hatOn = false; S.tw = null; me.hat.visible = false; S.off = { t: 0, v: V((random() - .5) * 8, 21, 0), p: centre().add(V(0, S.R + 2, 0)) }; snd.fx.hatoff(); msg('HAT OFF', 'Hello again, galaxy', 2); S.guide = 5; }
function finish(win) {
  S.end = { t: 0, win, p: centre(), a: S.a }; S.mode = 'dig'; S.dance = null; if (S.thief) { S.thief = null; foe.root.visible = false; } if (S.hatOn) hatOff(); I.setPlaying(false); $('hop').hidden = $('stick').hidden = $('dist').hidden = $('right').hidden = $('track').hidden = true; msg(win ? 'DIG IN' : 'SUNRISE', win ? '' : 'Too bright now. Dig in where you are', 2.4); snd.fx[win ? 'win' : 'power'](true); S.guide = 0;
  if (win) for (let i = 0; i < 4; i++) setTimeout(() => { S.met = { t: S.t, a: random() }; }, 300 + i * 900);
}

// ---------- pose the actors ----------
const E = new T.Euler(), mix = (b, k, poseB) => { const p = b.root.position.clone(), q = b.root.quaternion.clone(), t = b.ts.map(v => v.clone()), n = (b.nrm || []).map(v => v.clone()); poseB(); if (k >= 1) return; const p2 = b.root.position.clone(), q2 = b.root.quaternion.clone(); b.root.position.copy(p).lerp(p2, k); b.root.position.y += .9 * sin(PI * k); b.root.quaternion.copy(q).slerp(q2, k); b.feet(t.map((v, i) => { const w = v.lerp(b.ts[i], k); w.y += .5 * sin(PI * k); return w; }), n.length ? n.map((v, i) => (b.nrm && b.nrm[i] ? v.lerp(b.nrm[i], k).normalize() : v)) : null); };
function pose(dt) {
  const t = S.t, lid = blink(t, 1), look = S.stage === 5 || S.dance ? [.2, .7] : [.1, .1], sc = S.R / ballM.userData.R; S.showR += (S.R - S.showR) * (1 - exp(-10 * dt)); ballM.scale.setScalar(sc * (1 + .10 * sin(min(1, S.popG || 0) * PI)));
  const act = { ant: [.35 + .12 * sin(t * 7), .5, .45 + .1 * sin(t * 5)], gaze: [.35, .35], lid: [S.face > 0 ? .55 : lid, S.face > 0 ? -.3 : 0, 0], pupil: S.stage === 5 ? .66 : .52 };
  const o = roll(me, ballG, P, S.s, { gy, R: S.R, t, q: S.q, lift: S.lift, act }); let C = o.C;
  if (S.dance) { const d = S.dance, u = d.t / d.d, k = ss(0, .2, u) * (1 - ss(.82, 1, u)), yaw = d.yaw + d.dir * 2 * PI * ss(.16, .84, u); const pB = () => perch(me, C, yaw, { R: S.R, tilt: 0, lean: [-.22 * k + .05 * sin(t * 17), .10 * sin(t * 13)], h: .74 + .07 * abs(sin(t * 13)), act: { head: [-.45 * k, .15 * sin(t * 6), 0], ant: [.7 + .2 * sin(t * 11), .7, .8], gaze: [.3, .8], pupil: .7, lid: [1, 0, .15], hatR: S.hatOn ? [.25 * sin(t * 19), 0, .30 * sin(t * 15)] : undefined } }); if (k > .001) mix(me, k, pB); }
  if (S.squash > 0) { const u = 1.35 - S.squash, k = u < .75 ? 1 : 1 - ss(.75, 1.0, u) + .16 * sin((u - 1) * 16) * exp(-(u - 1) * 7) * (u > 1 ? 1 : 0), f = lerp(1, .30, k); ballG.scale.set(1 + .28 * k, f, 1 + .28 * k); ballG.position.y -= S.R * (1 - f) * .95; me.root.scale.set(1 + .16 * k, 1 + .16 * k, 1); me.root.scale.y = lerp(1, .42, k); me.root.position.y = lerp(me.root.position.y, gy(S.x, S.z) + .55, k * .9); } else { ballG.scale.setScalar(1); me.root.scale.setScalar(1); }
  // thief
  const h = S.thief; if (h) { if (h.fly) { foe.root.position.copy(h.p0).addScaledVector(h.v, h.fly); foe.root.position.y = max(gy(foe.root.position.x, foe.root.position.z) + .5, h.p0.y + h.v.y * h.fly - 23 * h.fly * h.fly); foe.root.rotation.set(h.fly * 9, h.fly * 5, h.fly * 3); foe.feet(null); foe.act({ ant: [1, 1, .9], lid: [1, 0, 0], pupil: .8 }); }
    else if (h.on) { const n = o.side.clone().multiplyScalar(-h.side * .86).add(V(0, .55, 0)).addScaledVector(o.D, .25).normalize(), p = C.clone().addScaledVector(n, S.R), k = ss(0, .22, h.t - h.at); const pB = () => stand(foe, p, n, V(0, 1, 0).addScaledVector(o.D, -.5), { h: .72, pitch: .1 * sin(t * 15), yaw: .15 * sin(t * 9), act: { ant: [.4 + .3 * sin(t * 14), .6, .8], gaze: [.5, .2], lid: [.62, -.45, 0], head: [.1 * sin(t * 18), .15 * sin(t * 7), 0] } }); if (k < 1) { walk(foe, () => ({ x: h.x, z: h.z, a: h.a }), h.s, { gy }); mix(foe, k, pB); } else pB(); }
    else walk(foe, s => ({ x: h.x + sin(h.a) * (s - h.s), z: h.z + cos(h.a) * (s - h.s), a: h.a }), h.s, { gy, act: { lid: [.7, -.4, 0], gaze: [.6, .1] } }); }
  // tweezers and the flying hat
  if (S.tw) { const w = S.tw.t, hd = me.hat.getWorldPosition(V()), y = w < 1.75 ? 34 * (1 - ss(0, 1, w / 1.7)) : 40 * ss(0, 1, (w - 1.95) / .9); tw.visible = true; tw.position.copy(hd).add(V(1.2 * (1 - ss(1, 1.7, w)), y + .45, 0)); tw.rotation.set(-.25, .5, .18); tw.userData.open(w > 1.8 ? ss(1.8, 2, w) : 0); if (w < 1.75) { me.hat.visible = true; me.hat.parent.updateWorldMatrix(true, false); me.hat.position.copy(me.hat.parent.worldToLocal(tw.position.clone().add(V(0, -.35, 0)))); } else me.hat.position.set(0, .545, -.25); } else { tw.visible = false; me.hat.position.set(0, .545, -.25); }
  if (S.off) { const f = S.off; f.t += dt; me.hat.visible = f.t < 1.4; me.hat.parent.updateWorldMatrix(true, false); me.hat.position.copy(me.hat.parent.worldToLocal(f.p.clone().addScaledVector(f.v, f.t).add(V(0, -20 * f.t * f.t, 0)))); me.hat.rotation.set(f.t * 8, f.t * 5, f.t * 3); if (f.t >= 1.4) { S.off = null; me.hat.rotation.set(-.17, 0, 0); } }
  // walking dust and claw grit
  if (S.mode === 'play' || S.mode === 'title') { S.dustT = (S.dustT || 0) + S.v * dt; if (S.dustT > 1.1) { S.dustT = 0; const b = me.root.position, sd = random() < .5 ? -1 : 1, p = V(b.x, 0, b.z).addScaledVector(o.D, .6).addScaledVector(o.side, sd * (1.1 + .5 * random())); p.y = gy(p.x, p.z) + .12; bits.dust(p, V(o.side.x * sd * 2.2 - o.D.x * 2, 1 + random(), o.side.z * sd * 2.2 - o.D.z * 2), .45 + .35 * random(), .7, .6); if (random() < .6) bits.spray(p, 2, V(-o.D.x * 3, 3.2, -o.D.z * 3), 1.4, 0xd8bfae, .7); } if (S.dance === null && S.v > 2) snd.step(S.s, S.v); }
  return o;
}
// digging in at the end: the ball sinks, then so do you
function dig(dt) {
  const e = S.end, o = pose(dt), u = e.t, y = -2.3 * S.R * ss(.8, 3.0, u), g = gy(S.x, S.z); S.v *= exp(-6 * dt); ballG.position.y += y; const k = ss(.3, 1.1, u), a = e.a + PI + .5 * sin(u * 2.4), rr = S.R + 1.4, c = V(S.x + sin(e.a + 2.6 + u * 1.7) * rr, 0, S.z + cos(e.a + 2.6 + u * 1.7) * rr); void a;
  mix(me, k, () => { walk(me, s => ({ x: c.x, z: c.z, a: e.a + 2.6 + u * 1.7 + PI / 2 + .02 * s }), u * 6, { gy, h: .74 - 1.9 * ss(2.8, 3.7, u), act: { head: [.35 + .3 * sin(u * 22), 0, 0], lid: [.6, .25, .4], ant: [.3, .4, .3] } }); }); if (u > 3.7) me.root.visible = false; if (u > 3.05) ballG.visible = false;
  if (u > .6 && u < 3.8 && floor(u * 14) !== floor((u - dt) * 14)) { const a2 = random() * 6.28, p = V(S.x + cos(a2) * S.R * .9, g + .2, S.z + sin(a2) * S.R * .9); bits.dust(p, V(cos(a2) * 4, 2.5 * random(), sin(a2) * 4), .9, .8); bits.spray(p, 4, V(cos(a2) * 5, 10, sin(a2) * 5), 2.5, 0xd8bfae, 1.5); snd.fx.dig(); } void o;
}

// ---------- light, sky and camera ----------
const bounds = () => { let x0 = -40, x1 = 40, z0 = 0, z1 = 0; for (let i = 0; i < S.n; i += 20) { x0 = min(x0, PX[i]); x1 = max(x1, PX[i]); z0 = min(z0, PZ[i]); z1 = max(z1, PZ[i]); } return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0 + 60, h: z1 - z0 + 60 }; };
const C1 = V(), C2 = V(), eye = V(0, 9, 0), aim = V(0, 3, -20); let fov = 60, first = true;
function sky(dt) {
  const s = S.stage, k = (u, to, v) => { u.value += (to - u.value) * (1 - exp(-v * dt)); }; let cl = 0; if (S.mode !== 'title') cl = s === 2 ? clamp(.86 + .22 * wob(S.clock * .33, 3), 0, 1) * ss(250, 285, S.r) : s === 3 ? .25 : 0; k(G.uCloud, cl, 1.1); if (cl === 0 && G.uCloud.value < .02) G.uCloud.value = 0;
  const lit = s === 4 && S.mode !== 'title' ? ss(650, 700, S.r) : 0; k(world.city.u.uLit, lit, s === 5 ? 9 : 1.2); const L = world.city.u.uLit.value, fl = L * (.96 + .04 * sin(S.t * 31)); G.uCity.value.setRGB(.86 * fl, .50 * fl, .36 * fl); G.uCityD.value.set(sin(CITY_A), 0, -cos(CITY_A)); G.uMilky.value = lerp(1, .06, L) * (s === 5 ? 1 : .96); world.stars.uStars.value = lerp(1, .12, L);
  const day = S.end && !S.end.win ? ss(0, 4, S.end.t) : 0; G.uTop.value.setHex(0x0a1233).lerp(new T.Color().setHex(0x5a7ec4), day); G.uMidS.value.setHex(0x17295f).lerp(new T.Color().setHex(0xf0a06a), day); G.uHor.value.setHex(0x4f76a8).lerp(new T.Color().setHex(0xffd08a), day); if (day) { G.uMilky.value = 1 - day; world.stars.uStars.value = 1 - day; }
  G.uKey.value.setHex(0xe4dcf2).lerp(new T.Color().setHex(0xffc79a), max(L * .35, day)); G.uShade.value.setHex(0x34438f).lerp(new T.Color().setHex(0x5a4a94), max(L * .5, day)); G.uRimK.value = s === 5 ? .85 : .6;
  if (S.met) { const m = S.met, a = (m.a - .5) * .7; meteor.userData.set(cam, [a - .25, .62, -1], [a + .25, .30, -1], S.t, m.t, .7, 1.6); } else meteor.visible = false;
}
function camera(dt) {
  const land = view.w > view.h * 1.05, C = V(S.x, gy(S.x, S.z), S.z); let want, look, f, rate = 7;
  if (S.mode === 'title') { const a = S.t * .06, b = me.root.position; want = V(b.x + (land ? 6.2 : 5.4) + .6 * sin(a * 3), 2.1 + .3 * sin(a * 2.2), b.z + (land ? 8.6 : 10.5)); look = V(b.x + (land ? -7.6 : -.3), land ? 4.1 : 5.4, b.z - 6); f = land ? 46 : 62; rate = 30; }
  else if (S.end) { const u = ss(1.5, 6.0, S.end.t), m = S.end.map ||= bounds(), as = view.w / view.h, T50 = Math.tan(25 * D2R), part = land ? [.46, .90] : [.92, .36], h = max(m.h / part[1] / (2 * T50), m.w / part[0] / (2 * T50 * as)), vis = 2 * h * T50, k = Math.pow(u, 1); // the whole walk from above, beside the score card
    want = V(S.x, gy(S.x, S.z), S.z).addScaledVector(facing(), -13 * (1 - ss(0, 2.4, S.end.t))).add(V(0, 9, 5 * ss(0, 2, S.end.t))); look = C.clone().add(V(0, 1.4, 0)); f = lerp(land ? 50 : 62, 50, u); rate = 30; if (u > 0) { rate = 60; const hh = 9 * Math.pow(h / 9, k), q = (hh - 9) / (h - 9), mx = m.x - (land ? .23 * vis * as : 0), mz = m.z + (land ? 0 : .31 * vis); want.set(lerp(want.x, mx, q), hh, lerp(want.z, mz, q)); look.set(lerp(look.x, mx, q), look.y * (1 - q), lerp(look.z, mz - 1, q)); } }
  else { let e = S.a - S.yaw; S.yaw += e * (1 - exp(-6 * dt)); const D = V(sin(S.yaw), 0, cos(S.yaw)), up = S.dance ? ss(0, .3, S.dance.t / S.dance.d) * (1 - ss(.75, 1, S.dance.t / S.dance.d)) : 0, z = S.showR - R0, near_ = S.ele ? 1 : 0; S.camE = (S.camE || 0) + (near_ - (S.camE || 0)) * (1 - exp(-1.6 * dt)); const q = S.camE; S.camS = (S.camS || 0) + ((S.squash > .3 ? 1 : 0) - (S.camS || 0)) * (1 - exp(-7 * dt)); const sq = S.camS;
    want = C.clone().addScaledVector(D, -(land ? 15.5 : 16.4) - z * 2.6 - up * 1.4 - q * 5 - sq * 24).add(V(0, (land ? 7.6 : 9.8) + z * 1.8 - up * 2.4 - q * 1.6 + sq * 10, 0)); look = C.clone().addScaledVector(D, 16).add(V(0, (land ? 4.2 : 4.4) + z + up * 7 + q * 5, 0)); f = (land ? 58 : 68) + up * 3 + q * 4; rate = 22; }
  if (first) { eye.copy(want); aim.copy(look); fov = f; first = false; } const k = 1 - exp(-rate * dt); eye.lerp(want, k); aim.lerp(look, k); fov += (f - fov) * (1 - exp(-6 * dt)); S.shake *= exp(-6.5 * dt); const sh = S.shake;
  if (S.mode !== 'title' && !S.end) eye.y = max(eye.y, gy(eye.x, eye.z) + 1.5); cam.position.copy(eye).add(C1.set(wob(S.t * 21, 1), wob(S.t * 23, 2), wob(S.t * 19, 3)).multiplyScalar(sh * .55)); cam.fov = fov; cam.near = S.end ? max(.4, eye.y * .3) : .4; cam.up.set(0, 1, 0); if (S.end && S.end.t > 1.5) cam.up.set(0, 1 - ss(1.5, 4, S.end.t), -ss(1.5, 4, S.end.t)).normalize(); cam.lookAt(aim);
  if (brim.visible) { const g = S.hatOn ? 1 : 0; S.brimY = lerp(S.brimY ?? 3, g ? .0 : 3.4, 1 - exp(-(g ? 5 : 6) * dt)); const rk = [0, .10, .2][min(2, S.hat)]; brim.quaternion.copy(cam.quaternion); brim.rotateZ(rk * (S.hat === 2 ? -1 : 1) + .03 * sin(S.s * 2.7) + (S.dance ? .14 * sin(S.t * 16) : 0)); brim.rotateX(-.05 + .02 * sin(S.s * 5.4)); const h = Math.tan(fov * D2R / 2); brim.scale.set(max(1.2, 2.1 * h * view.w / view.h), 1, 1); brim.position.copy(cam.position).addScaledVector(C1.set(0, 1, 0).applyQuaternion(cam.quaternion), h * 4.0 * (land ? .34 : .30) + S.brimY).addScaledVector(C2.set(0, 0, -1).applyQuaternion(cam.quaternion), 4.4); if (!g && S.brimY > 3.2) { brim.visible = false; S.brimY = 3; } }
}
// ---------- one picture ----------
function draw(dt) {
  G.uT.value = S.t; if (S.mode === 'dig' || S.mode === 'end') { S.end.t += dt; dig(dt); } else pose(dt); if (!S.end?.all) trail.userData.lay(P, S.s); props.begin(); near(S.x, S.z, LITE ? 100 : 130, c => { const e = hypot(c.x - eye.x, c.z - eye.z), sm = c.kind[0] === 't' && c.kind !== 'twig' ? ss(5, 13, e) : ss(2, 4, e); if (sm < .02) return; props.add(c.kind, c.x, gy(c.x, c.z) + (c.kind === 'nug' ? .5 * c.s + .12 * sin(S.t * 5 + c.a) : c.kind[0] === 'r' ? c.s * .18 : 0), c.z, c.a, c.s * sm); if (c.kind === 'nug' && random() < dt * 1.5) bits.star(V(c.x + (random() - .5) * 1.6, gy(c.x, c.z) + 1 + random(), c.z), .55, .6); }); props.end();
  sky(dt); camera(dt); world.far.position.set(eye.x * (S.end ? 0 : 1), 0, eye.z * (S.end ? 0 : 1)); G.uC.value.set(S.x, 0, S.z); motes.userData.u.uCen.value.set(S.x, 8, S.z - 6); guide.material.uniforms.uA.value += ((S.guide > 0 ? min(1, S.guide) : 0) - guide.material.uniforms.uA.value) * (1 - exp(-8 * dt)); guide.material.uniforms.uO.value.set(S.x, 0, S.z);
  if (S.end) { const u = ss(1.8, 5.6, S.end.t); if (S.end.t > 1.4 && !S.end.all) { S.end.all = true; trail.userData.all(); } trail.userData.mat.uniforms.uW.value = 9 * u; ideal.visible = u > .3; ideal.material.uniforms.uA.value = ss(.5, 1, u); G.uFogD.value = lerp(.00055, .00006, u); post.uTaper.value = lerp(420, 4000, u); } else { post.uTaper.value = 420; ideal.visible = false; }
  bits.tick(dt); render(scene, cam, V(S.x, 1, S.z).addScaledVector(facing(), S.ele ? 24 : 5), S.ele ? 62 : S.end && S.end.t > 2 ? 40 : 15);
}

// ---------- screens ----------
const show = (...on) => ['title', 'paused', 'end'].forEach(i => { $(i).hidden = !on.includes(i); });
const pop = () => { S.popG = 1; $('gn').classList.remove('p'); void $('gn').offsetWidth; $('gn').classList.add('p'); };
let hudK = ''; const hud = () => { const k = (S.r / 100).toFixed(1) + '|' + Math.round(S.m); if (k !== hudK) { hudK = k; const [m, g] = k.split('|'); $('mn').textContent = m; $('gn').textContent = g; $('bar').style.transform = `scaleX(${clamp(S.r / GOAL)})`; } };
const ui = {
  mode: m => { document.body.classList.toggle('touch', m === 'touch' || m === 'tilt'); const on = S.mode === 'play'; $('hop').hidden = !(on && (m === 'touch')); $('stick').hidden = !(on && m === 'touch'); howto(m); }, stickRadius: () => 3.1 * parseFloat(getComputedStyle(document.body).fontSize),
  stick: s => { const e = $('stick'), k = e.firstElementChild; e.classList.toggle('on', !!s); if (s) { e.style.left = s.ox + 'px'; e.style.top = s.oy + 'px'; e.style.bottom = 'auto'; k.style.transform = `translate(${s.x * 3.1}em,0)`; } else { e.style.cssText = ''; k.style.transform = ''; } }, hop: on => $('hop').classList.toggle('on', on),
  pad: on => { if (on) howto('pad'); }, padA: () => { if (S.mode === 'title') play(); else if (S.mode === 'paused') resume(); else if (S.mode === 'end' && S.end.t > 7) play(); },
};
const howto = m => { $('how').textContent = { keys: 'Left and right arrows steer. Space hops on the ball for a look around.', mouse: 'Move the mouse to steer. Click to hop on the ball for a look around.', touch: 'Left thumb steers. Right thumb hops on the ball for a look around.', tilt: 'Tilt to steer. Tap to hop on the ball for a look around.', pad: 'Stick steers. A or the trigger hops on the ball for a look around.' }[m]; $('keys').textContent = m === 'keys' || m === 'mouse' ? 'Arrows or A and D, or the mouse, to steer. Space or click to hop on. P to pause.' : 'You can also plug in a gamepad or a joystick.'; };
const I = makeInput(canvas, ui); if (I.touch) I.mode = 'touch'; I.onPause = () => { if (S.mode === 'play') pause(); else if (S.mode === 'paused') resume(); };
function play() { snd.start(); reset(); first = S.mode !== 'title' && !!S.end; S.mode = 'play'; show(); $('hud').hidden = $('dist').hidden = $('right').hidden = $('track').hidden = false; I.setPlaying(true); ui.mode(I.mode); snd.music(true); hud(); S.v = 6; document.activeElement?.blur(); }
function pause() { S.mode = 'paused'; I.setPlaying(false); show('paused'); $('hop').hidden = $('stick').hidden = true; snd.quiet(true); $('resume').focus({ preventScroll: true }); }
function resume() { S.mode = 'play'; show(); I.setPlaying(true); ui.mode(I.mode); snd.quiet(false); document.activeElement?.blur(); }
function result() {
  const off = S.miss / max(1, S.s), st = clamp(1 - off / 55), g = Math.round(S.m), score = Math.round(S.m * st * (S.end.win ? 1 : .4)), old = store.get('best', 0); S.score = score; S.straight = Math.round(st * 100); if (score > old) store.set('best', score);
  const rank = !S.end.win ? 'Caught by the sunrise' : st > .88 ? (g > 55 ? 'Astronomer' : 'Straight as starlight') : st > .76 ? (g > 55 ? 'A feast, delivered' : 'Good navigator') : st > .6 ? (g > 70 ? 'Greedy, and proud' : 'The scenic route') : 'Did you have the hat on?';
  $('rank').textContent = rank; $('es').textContent = score; $('eb').textContent = score > old ? (old ? 'new best' : 'first go') : 'best ' + old; $('eg').textContent = g + ' g'; $('ep').textContent = S.straight + '%'; $('who').textContent = `On average you pointed ${Math.round(off)}° away from the Milky Way. ${S.kicked ? `You kicked off ${S.kicked} thie${S.kicked > 1 ? 'ves' : 'f'}. ` : ''}Real dung beetles do steer by it. In 2013 scientists put little hats on them to find out.`; show('end'); S.mode = 'end'; $('hud').hidden = true;
}
const text = () => `I rolled a ${Math.round(S.m)} g dung ball ${S.straight}% straight by the light of the Milky Way. ${S.score} points. Beat that.`;
$('play').onclick = $('replay').onclick = $('again').onclick = play; $('resume').onclick = resume; $('pause').onclick = pause; $('video').href = LINK;
$('share').onclick = async () => { const url = location.href.split(/[?#]/)[0]; try { if (navigator.share) await navigator.share({ text: text(), url }); else { await navigator.clipboard.writeText(text() + ' ' + url); $('share').textContent = 'Copied'; setTimeout(() => { $('share').textContent = 'Dare a friend'; }, 1600); } } catch { /* closed */ } };
const sound = () => document.querySelectorAll('.snd').forEach(b => { b.textContent = (b.closest('.set') ? '' : 'Sound ') + (snd.isOn() ? (b.closest('.set') ? 'On' : 'on') : (b.closest('.set') ? 'Off' : 'off')); }); document.querySelectorAll('.snd').forEach(b => { b.onclick = () => { snd.start(); snd.toggle(); sound(); }; }); sound();
const tilt = async () => { const r = await I.setTilt(!I.tilt); $('tiltp').textContent = I.tilt ? 'On' : 'Off'; $('tiltb').textContent = I.tilt ? 'Tilt steering is on' : r === 'denied' ? 'Tilt not allowed' : r === 'none' ? 'No tilt sensor here' : 'Steer by tilting'; }; $('tiltb').onclick = $('tiltp').onclick = tilt; $('tiltb').hidden = $('tiltrow').hidden = !I.touch;
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (S.mode === 'play') pause(); else snd.quiet(true); } else if (S.mode !== 'paused') snd.quiet(false); }); addEventListener('keydown', e => { if (S.mode === 'title' && (e.code === 'Enter' || e.code === 'Space') && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); play(); } });

// ---------- run ----------
const top = min(LITE ? 1.6 : 2, devicePixelRatio || 1), cap = () => min(top, sqrt((LITE ? 9e5 : 2.1e6) / (innerWidth * innerHeight))); let sc = Q.has('scale') ? +Q.get('scale') : cap(); resize(sc); addEventListener('resize', () => { sc = Q.has('scale') ? sc : min(sc, cap()); resize(sc); });
let last = 0, acc = 0, cnt = 0; function frame(now) {
  requestAnimationFrame(frame); const raw = min(.25, (now - last) / 1000); last = now; if (raw <= 0) return; if (S.mode === 'paused') return; tickAll(min(raw, .05));
  if (raw < .2 && !Q.has('scale')) { acc += raw; if (++cnt === 45) { if (acc / 45 > .0205 && sc > .5) { sc = max(.5, sc * .84); resize(sc); } acc = cnt = 0; } } // slow device: fewer pixels
}
function tickAll(dt) {
  S.t += dt; const taps = I.read(dt); S.popG = max(0, (S.popG || 0) - dt * 4);
  if (S.mode === 'play') { let n = Math.ceil(dt / .0168), h = dt / n; for (let i = 0; i < n && S.mode === 'play'; i++) sim(h, I.steer, i ? 0 : taps); hud(); }
  else if (S.mode === 'title') { S.v = 9; S.a = PI + .10 * sin(S.t * .4); const ds = S.v * dt; S.s += ds; S.x += sin(S.a) * ds; S.z += cos(S.a) * ds; S.q.premultiply(new T.Quaternion().setFromAxisAngle(V(cos(S.a), 0, -sin(S.a)), ds / S.R)); while (S.n * DS <= S.s && S.n < MAXN) { PX[S.n] = S.x; PZ[S.n] = S.z; PA[S.n] = S.a; S.n++; } if (S.n > MAXN - 200) { S.z = -19; reset(); S.mode = 'title'; } S.brush = 0; }
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').classList.remove('s'); } draw(dt); if (S.mode === 'dig' && S.end.t > 6.4) result(); snd.tick(S.mode === 'play' ? S.v : 0, world.city.u.uLit.value, S.stage);
}
reset(); S.brush = 0; howto(I.mode); renderer.setRenderTarget(null); await renderer.compileAsync(scene, cam); show('title'); tickAll(.016); $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 600); requestAnimationFrame(t => { last = t; frame(t); });
window.beetle = { S, I, sim, play, draw, tickAll, near, cam, world, auto: () => clamp((dev() * 57 - 0) * .06, -1, 1), resize };

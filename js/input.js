// One steering wheel and one button from many devices. Whatever moved last is in charge: keys, mouse, touch stick, phone tilt, any gamepad or joystick.
const clamp = (v, a = -1, b = 1) => Math.min(b, Math.max(a, v)), dead = (v, d = .14) => Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d), D = Math.PI / 180;
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('beetle-' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('beetle-' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
export { store };
// Gravity in screen axes from a deviceorientation event: x = right, y = up, z = out of the screen. Exported for the self-check in tools/test.mjs.
export function gravity(beta, gamma, screenAngle) {
  const b = beta * D, g = gamma * D, x = -Math.cos(b) * Math.sin(g), y = Math.sin(b), z = Math.cos(b) * Math.cos(g), a = screenAngle * D, c = Math.cos(a), s = Math.sin(a);
  return [x * c - y * s, x * s + y * c, z];
}
export const tiltOf = ([x, y, z]) => ({ roll: -Math.asin(clamp(x)) / D, pitch: Math.atan2(z, y) / D }); // roll + = right edge down, pitch 0 = upright, 90 = flat
export function makeInput(el, ui) {
  const I = { steer: 0, taps: 0, mode: 'keys', pad: null, touch: matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window, onPause: () => {}, onAny: () => {}, tilt: false };
  const keys = new Set(), K = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'] }, down = n => K[n].some(k => keys.has(k));
  const mouse = { x: 0 }, stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, fl = new Set(), pad = { b: false, start: false, x: 0 }, tilt = { s: 0, zero: null, seen: false }; let kx = 0, playing = false;
  const use = m => { if (I.mode !== m) { I.mode = m; ui.mode(m); } };
  const tap = () => { I.taps++; I.onAny(); };
  I.setPlaying = v => { playing = v; keys.clear(); fl.clear(); stick.id = null; stick.x = stick.y = 0; ui.stick(null); };
  addEventListener('keydown', e => {
    if (['Escape', 'KeyP'].includes(e.code) && !e.repeat) return I.onPause();
    if (!playing || e.ctrlKey || e.metaKey) return; const hop = e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp' || e.code === 'KeyW';
    if (hop || Object.values(K).flat().includes(e.code)) { e.preventDefault(); if (!e.repeat && hop) tap(); keys.add(e.code); use('keys'); }
  });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); fl.clear(); });
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('pointerdown', e => {
    if (!playing) return; e.preventDefault(); if (e.pointerType === 'mouse') { use('mouse'); tap(); return; }
    I.touch = true; if (!['touch', 'tilt'].includes(I.mode)) use(I.tilt ? 'tilt' : 'touch'); el.setPointerCapture?.(e.pointerId);
    if (!I.tilt && e.clientX < innerWidth * .55 && stick.id === null) { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0; ui.stick(stick); } else { fl.add(e.pointerId); tap(); ui.hop(true); }
  });
  el.addEventListener('pointermove', e => {
    if (!playing) return; if (e.pointerType === 'mouse') { mouse.x = clamp((e.clientX / innerWidth * 2 - 1) * 2); if (I.mode !== 'mouse' && Math.abs(e.movementX) > 3) use('mouse'); return; }
    if (e.pointerId !== stick.id) return; const r = ui.stickRadius(), dx = e.clientX - stick.ox, dy = e.clientY - stick.oy, l = Math.hypot(dx, dy); if (l > r) { stick.ox += dx * (1 - r / l); stick.oy += dy * (1 - r / l); }
    stick.x = clamp((e.clientX - stick.ox) / r); stick.y = clamp((stick.oy - e.clientY) / r); ui.stick(stick);
  });
  const lift = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; ui.stick(null); } if (fl.delete(e.pointerId)) ui.hop(fl.size > 0); };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, lift);
  // phone or tablet tilt
  const onTilt = e => {
    if (e.beta === null || e.gamma === null) return; const a = screen.orientation?.angle ?? window.orientation ?? 0, t = tiltOf(gravity(e.beta, e.gamma, a)); tilt.seen = true;
    if (!tilt.zero || tilt.a !== a) { tilt.zero = { r: 0 }; tilt.a = a; } tilt.s = clamp(dead((t.roll - tilt.zero.r) / 22, .1));
  };
  I.setTilt = async on => {
    if (!on) { I.tilt = false; removeEventListener('deviceorientation', onTilt); use(I.touch ? 'touch' : 'keys'); return 'off'; }
    try { if (typeof DeviceOrientationEvent === 'undefined') return 'none'; if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return 'denied'; } catch { return 'denied'; }
    tilt.zero = null; tilt.seen = false; addEventListener('deviceorientation', onTilt); await new Promise(r => setTimeout(r, 700)); if (!tilt.seen) { removeEventListener('deviceorientation', onTilt); return 'none'; }
    I.tilt = true; use('tilt'); return 'on';
  };
  addEventListener('gamepadconnected', e => { I.pad = e.gamepad.id; ui.pad(true); }); addEventListener('gamepaddisconnected', () => { I.pad = null; ui.pad(false); });
  I.rumble = (a, ms) => { const p = [...(navigator.getGamepads?.() || [])].find(q => q); p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: a, weakMagnitude: a }).catch(() => {}); if (I.touch) navigator.vibrate?.(Math.min(60, ms * .3)); };
  const readPad = () => {
    pad.x = 0; let b = false, st = false;
    for (const p of navigator.getGamepads?.() || []) {
      if (!p) continue; const B = p.buttons, std = p.mapping === 'standard', on = i => B[i]?.pressed; pad.x += dead(p.axes[0] || 0) + (std ? (on(15) ? 1 : 0) - (on(14) ? 1 : 0) : 0);
      if (std) { b ||= on(0) || on(1) || on(2) || on(3) || on(5) || (B[7]?.value || 0) > .3; st ||= on(9); } else { b ||= B.slice(0, 6).some(q => q.pressed); st ||= on(9) || on(7); } // plain flight sticks: any trigger hops on
    }
    if (pad.x || b) use('pad'); if (b && !pad.b) { if (playing) tap(); else ui.padA(); } if (st && !pad.start) I.onPause(); pad.b = b; pad.start = st;
  };
  I.read = dt => {
    readPad(); kx += ((down('right') ? 1 : 0) - (down('left') ? 1 : 0) - kx) * (1 - Math.exp(-11 * dt));
    I.steer = clamp({ keys: kx, mouse: dead(mouse.x, .06), touch: dead(stick.x, .06), tilt: tilt.s, pad: pad.x }[I.mode]); const t = I.taps; I.taps = 0; return t;
  };
  return I;
}

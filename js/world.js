// The night savanna at beetle height. 1 unit = 1 cm. You walk toward -Z, where the Milky Way stands.
import { T, V, G, gy, cel, mesh, inst, surf, tube, ball, rbox, kitbash, paintGeo, mergeGeometries, warp, clamp, lerp, ss, rng, fbm, n2, h2, skyDome, stars, fxMat, fxObj, LITE } from './kit.js';
const { sin, cos, PI, abs, pow, sqrt, exp, floor, max, min, hypot } = Math, C = new T.Color();
export const GOAL = 1000;

// ---------- ground ----------
const SAND = `
vec3 sandCol(vec2 p){float a=fb(p*.045+3.),b=vn(p*.6)*.62+.1,d=vn(p*.017+11.)*.94;vec3 c=mix(vec3(.86,.76,.70),vec3(.66,.55,.60),smoothstep(.30,.62,a));c=mix(c,vec3(.62,.60,.74),smoothstep(.44,.62,d)*.55);c*=.92+.18*b;c=mix(c,c*.84,smoothstep(.72,.80,vn(p*11.))*.55);c=mix(c,c*1.14,smoothstep(.80,.86,vn(p*17.+5.))*.6);return c;}
vec4 rip(vec2 p){float w=2.4*vn(p*.13)+1.1*vn(p*.37+4.)+.35*vn(p*1.1),ph=p.x*1.75+p.y*.62+w*2.6,x=fract(ph/6.2831853),k=smoothstep(.22,.62,vn(p*.09+9.))*.85+.15;float up=smoothstep(.0,.72,x),dn=smoothstep(.72,1.,x);float d=x<.72?.38:-1.;return vec4(vec2(1.75,.62)/1.857*d*k,(up-dn)*k,k*smoothstep(.70,.78,x)*smoothstep(1.,.86,x));}`;
function ground() {
  const nr = LITE ? 74 : 110, na = LITE ? 96 : 150, p = [], ix = [], rad = i => i ? 1.6 * exp(i / nr * Math.log(5200)) - 1.4 : 0;
  for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++) { const a = j / na * 2 * PI, R = rad(i); p.push(cos(a) * R, 0, sin(a) * R); }
  for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const q = i * (na + 1) + j; ix.push(q, q + 1, q + na + 1, q + 1, q + na + 2, q + na + 1); }
  const g = new T.BufferGeometry(), n = new Float32Array(p.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix);
  const m = cel(0xffffff, { hatch: .75, hatF: 1.5, wob: .5, rim: .35, side: T.DoubleSide, fpars: SAND, world: 'wp.xz+=uC.xz;float am=1.-smoothstep(150.,420.,length(position.xz));wp.y=gyA(wp.xz)*am;', nrm: 'vec2 nq=wp.xz;vN=vec3((gyA(nq-vec2(.5,0.))-gyA(nq+vec2(.5,0.)))*am,1.,(gyA(nq-vec2(0.,.5))-gyA(nq+vec2(0.,.5)))*am);',
    pat: `rest=vP;base=sandCol(vP.xz);float rk=exp(-dist*.010);vec4 rp=rip(vP.xz);N=normalize(N+vec3(-rp.x,0.,-rp.y)*rk*.50);base*=1.+(.15*rp.z-.06)*rk;base=mix(base,base*vec3(.66,.62,.80),rp.w*rk*.80);
     vec2 q=vP.xz*2.2;vec2 id=floor(q);float r=h21(id);if(r>.95&&dist<70.){float d=length(fract(q)-.5-.25*(vec2(h21(id+3.),h21(id+5.))-.5));float s=smoothstep(.17,.12,d)*(.55+.45*sin(uT*(2.+4.*h21(id+9.))+r*90.));extra=vec3(.34,.36,.48)*s*(.35+.65*step(.985,r));}` });
  const o = mesh(g, m, { cast: false, id: 1 }); o.frustumCulled = false; return o;
}
// ---------- the line you leave: a groove between two raised banks with claw prints beside it, one new slice every STEP cm ----------
const STEP = .34, COLS = [-1.75, -1.28, -1.0, -.82, -.66, -.4, 0, .4, .66, .82, 1.0, 1.28, 1.75], NC = COLS.length;
export function makeTrail(max_ = 6000) {
  const g = new T.BufferGeometry(), A = (n) => new T.BufferAttribute(new Float32Array(max_ * NC * n), n).setUsage(T.DynamicDrawUsage), P = A(3), N = A(3), U2 = A(2), K = A(3), ix = new Uint32Array((max_ - 1) * (NC - 1) * 6);
  for (let i = 0, k = 0; i < max_ - 1; i++) for (let j = 0; j < NC - 1; j++) { const q = i * NC + j; ix.set([q, q + NC, q + 1, q + 1, q + NC, q + NC + 1], k); k += 6; }
  g.setAttribute('position', P); g.setAttribute('normal', N); g.setAttribute('uv', U2); g.setAttribute('color', K); g.setIndex(new T.BufferAttribute(ix, 1)); g.setDrawRange(0, 0);
  const mat = cel(0xffffff, { hatch: .5, hatF: 1.5, wob: .5, rim: .2, ink: .5, side: T.DoubleSide, vc: true, uniforms: { uW: { value: 1 } }, fpars: 'uniform float uW;' + SAND + `
    float seg(vec2 p,vec2 b){float h=sat(dot(p,b)/dot(b,b));return length(p-b*h)-.035*(1.-.6*h);}
    float claw(float s,float y){float a=abs(y),o=y>0.?.5:0.;float f=(fract(s/1.35+o)-.5)*1.35;vec2 q=vec2(f+.12,a-1.02-.05*sin(floor(s/1.35+o)*3.));float d=min(min(seg(q,vec2(.34,.02)),seg(q,vec2(.28,.18))),min(seg(q,vec2(.16,.30)),seg(q,vec2(.36,-.13))));return smoothstep(.028,.0,d);}`,
    vpars: 'uniform float uW;', world: 'wp.y+=uW*.25;wp.xz+=(color.xz*2.-1.)*uv.y*uW;',
    pat: `rest=vP;float s=vU.x,y=vU.y;float ay=abs(y)+.10*(vn(vec2(s*2.2,y*3.))-.5)*step(.9,abs(y));float cl=claw(s,y);float we=.30*(vn(vec2(s*1.1,sign(y)*7.+3.))-.5)+.14*(vn(vec2(s*4.3,sign(y)*3.))-.5);float gr=smoothstep(.70,.50,ay+we);float dent=smoothstep(.60,.72,vn(vec2(s*2.7+sin(y*3.),y*4.2+floor(s*.4)*3.)));
    float edge=smoothstep(1.16,1.04,ay+.12*(vn(vec2(s*3.7,sign(y)*5.))-.5));if(edge<.5&&cl<.3)discard;
    vec2 lat=vec2(vC.x*2.-1.,vC.z*2.-1.);float sl=dot(lat,normalize(uSun.xz+1e-4))*sign(y);
    base=sandCol(vP.xz)*mix(1.05,.82,gr)*(1.-.16*gr*dent);base=mix(base,base*vec3(.60,.56,.78),gr*smoothstep(.66-.42*max(0.,sl),.70-.42*max(0.,sl)+.02,ay)*step(.05,sl));
    base*=1.-.10*gr*step(.56,vn(vec2(s*6.,y*11.)));base=mix(base,base*vec3(.50,.46,.66),cl*.85);inkw=.35;float far=uW/9.;base=mix(base,vec3(1.,.80,.22),far*step(ay,1.1));emit=far;` });
  mat.uniforms.uW.value = 0;
  const o = mesh(g, mat, { cast: false, id: 1 }); o.frustumCulled = false; let n = 0;
  const h = (s, v) => { const a = abs(v), sd = v > 0 ? 9 : 2, q = .55 + .95 * n2(s * 1.25 + sd, sd) + .25 * (n2(s * 4.1, sd + 3) - .5); return .17 * q * exp(-pow((a - .82) / (a < .82 ? .15 : .24), 2)); };
  o.userData = { mat, reset() { n = 0; g.setDrawRange(0, 0); }, all() { g.setDrawRange(0, max(0, n - 1) * (NC - 1) * 6); }, get n() { return n; },
    lay(P0, s) { let first = n; while (n * STEP < s && n < max_) { const si = n * STEP, a = P0(si), dx = sin(a.a), dz = cos(a.a); COLS.forEach((v, j) => { const k = n * NC + j, x = a.x + dz * v, z = a.z - dx * v, dv = (h(si, v + .03) - h(si, v - .03)) / .06, ds = (h(si + .06, v) - h(si - .06, v)) / .12, l = hypot(dv, 1, ds); P.setXYZ(k, x, gy(x, z) + .025 + h(si, v) + (n % 400) * 2e-5, z); N.setXYZ(k, (-dz * dv - dx * ds) / l, 1 / l, (dx * dv - dz * ds) / l); U2.setXY(k, si, v); K.setXYZ(k, dz * .5 + .5, 0, -dx * .5 + .5); }); n++; }
      if (n > first) { for (const [b, z] of [[P, 3], [N, 3], [U2, 2], [K, 3]]) { b.addUpdateRange(first * NC * z, (n - first) * NC * z); b.needsUpdate = true; } } const a = max(0, n - 320); g.setDrawRange(a * (NC - 1) * 6, max(0, n - 1 - a) * (NC - 1) * 6); } };
  for (const b of [P, N, U2, K]) b.onUpload(() => b.clearUpdateRanges()); return o;
}
// ---------- plants and stones ----------
const WIND = 'float gk=vU.x*vU.x;wp.x+=(sin(uT*1.25+wp.x*.045+wp.z*.06)+.4*sin(uT*2.9+wp.x*.2))*gk*uWind*length(M[1].xyz);wp.z+=cos(uT*1.05+wp.z*.05)*gk*uWind*.6*length(M[1].xyz);';
const WRAP = 'vec2 wt=floor((uC.xz-M[3].xz)/uTile+.5)*uTile;wt.x*=uWrapX;wp.xz+=wt;wp.y+=gyA(M[3].xz+wt);';   // the same patch of ground repeats around you for ever
const clean = L => { for (const g of L) for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color', 'pid'].includes(k)) g.deleteAttribute(k); return mergeGeometries(L); };
export function tuftGeo(seed, { n = 16, h = 26, w = .34, spread = 3.5, heads = 5, bend = .45, seg = 6 } = {}) {
  const r = rng(seed), parts = []; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = pow(r(), .6) * spread, L = h * (.45 + .6 * r()), lean = (.15 + r() * bend), a2 = a + (r() - .5) * 1.2, ww = w * (.7 + .6 * r()), tw = r() * 3.14, x0 = cos(a) * d * .5, z0 = sin(a) * d * .5;
    const g = surf(seg, 1, (u, v) => { const k = u * u * lean * L * .75, yy = L * (u - .18 * lean * u * u), wd = ww * (1 - pow(u, 2.2)) * (v - .5), t2 = tw + u * .8; return [x0 + cos(a2) * k + cos(t2) * wd, yy, z0 + sin(a2) * k + sin(t2) * wd]; });
    const c0 = [0x7a8550, 0x948f55, 0xa18c50][floor(r() * 3)], c1 = [0xe9cf8c, 0xd9b569, 0xf0dba0, 0xc7b26c][floor(r() * 4)], q = paintGeo(g.toNonIndexed(), c1, i + 1), A = new T.Color().setHex(c0), B = new T.Color().setHex(c1), col = q.attributes.color, uu = q.attributes.uv; for (let j = 0; j < col.count; j++) { const k = ss(0, .65, uu.getX(j)); col.setXYZ(j, lerp(A.r, B.r, k), lerp(A.g, B.g, k), lerp(A.b, B.b, k)); } parts.push(q);
    if (i < heads) { const k = lean * L * .75, tx = x0 + cos(a2) * k, tz = z0 + sin(a2) * k, ty = L * (1 - .18 * lean); for (let j = 0; j < 7; j++) { const e = j / 7, s = h * .026, b = new T.OctahedronGeometry(1, 1); b.scale(s * .42, s, s * .42); b.rotateZ((j % 2 ? 1 : -1) * .5); b.translate(tx - cos(a2) * e * L * .07 + (j % 2 ? 1 : -1) * s * .45, ty - e * L * .115, tz - sin(a2) * e * L * .10); b.computeVertexNormals(); const z = paintGeo(b.index ? b.toNonIndexed() : b, 0xd9a45c, 40 + i), U2 = z.attributes.uv; for (let m = 0; m < U2.count; m++) U2.setXY(m, 1 - e * .1, 0); parts.push(z); } } }
  return clean(parts);
}
const grassMat = (o = {}) => cel(0xffffff, { vc: true, hatch: 0, rim: 1.3, side: T.DoubleSide, ink: o.ink ?? .8, uniforms: { uWind: { value: o.wind ?? .05 }, uTile: { value: new T.Vector2(...(o.tile || [1, 1])) }, uWrapX: { value: o.wx ?? 1 } }, vpars: 'uniform float uWind,uWrapX;uniform vec2 uTile;', world: (o.tile ? WRAP + 'vec3 rt=vec3(M[3].x+wt.x,0.,M[3].z+wt.y);rt.y=gyA(rt.xz);wp.xyz=mix(rt,wp.xyz,smoothstep(14.,44.,distance(rt.xz,uC.xz)));' : '') + WIND, pat: 'base*=.92+.16*step(.5,fract(vU.y*2.5));' });
export function smooth(g) { const p = g.attributes.position, n = g.attributes.normal, m = new Map(), key = i => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; for (let i = 0; i < p.count; i++) { const k = key(i), e = m.get(k) || V(); e.add(V(n.getX(i), n.getY(i), n.getZ(i))); m.set(k, e); } for (let i = 0; i < p.count; i++) { const e = m.get(key(i)).clone().normalize(); n.setXYZ(i, e.x, e.y, e.z); } return g; }
const rockGeo = (seed, amp = .22, d = 4) => { const g = new T.IcosahedronGeometry(1, d); warp(g, p => { const n = p.clone(), k = 1 + amp * (fbm(n.x * 1.4 + seed, n.y * 1.4 + n.z * 1.7, 3) - .44) * 2; p.multiplyScalar(k); p.y *= .68; if (p.y < -.3) p.y = -.3; }); return smooth(g); };
const put = (o, i, x, y, z, ry, sx, sy = sx, sz = sx, rx = 0, rz = 0) => { M.compose(P1.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)); o.setMatrixAt(i, M); }, M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P1 = V(), S = V();

// things in your way, re-drawn from lists every frame
export function makeProps() {
  const g = new T.Group(), rm = cel(0xa08a8f, { hatch: .8, hatF: 5, rim: .8, wob: 1.4, pat: 'base*=.86+.30*fb3(rest*3.);base=mix(base,base*.72,step(.66,vn3(rest*7.))*.5);' }), gm = grassMat({ wind: .045, ink: .3 }), K = {};
  const add = (name, geo, mat, n, cast = true) => { const o = inst(geo, mat, n, { cast }); o.instanceMatrix.setUsage(T.DynamicDrawUsage); g.add(o); K[name] = { o, n: 0, cap: n }; };
  [0, 1, 2].forEach(i => add('rock' + i, rockGeo(3 + i * 7, .26, LITE ? 3 : 4), rm, 40)); [0, 1, 2].forEach(i => add('tall' + i, tuftGeo(20 + i, { n: 14, h: 24 + i * 5, seg: LITE ? 4 : 6 }), gm, 22)); add('tuft', tuftGeo(31, { n: 13, h: 7, w: .26, spread: 2.6, heads: 0, bend: .8, seg: 5 }), gm, 60);
  { const tw = [{ g: tube([[-3.4, .1, 0], [-.9, .34, .3], [1.4, .22, -.2], [3.6, .14, .4]], u => .24 * (1 - .5 * u), { seg: 12, rad: 7 }), c: 0x7a5a4c, id: 1 }, { g: tube([[.4, .28, 0], [1.4, .8, .9], [2.0, .9, 1.8]], u => .13 * (1 - .6 * u), { seg: 7, rad: 6 }), c: 0x7a5a4c, id: 2 }, { g: tube([[-1.5, .25, .1], [-2.2, .7, -.8]], u => .11 * (1 - .6 * u), { seg: 5, rad: 6 }), c: 0x7a5a4c, id: 3 }]; add('twig', kitbash(tw), cel(0xffffff, { vc: true, hatch: .7, hatF: 6 }), 26); }
  { const sg = new T.IcosahedronGeometry(.62, 5); warp(sg, p => { const n = p.clone().normalize(); p.multiplyScalar(1 + .16 * (fbm(n.x * 2 + 9, n.y * 2 + n.z * 2.4, 3) - .44)); }); const r = rng(6), q = [{ g: smooth(sg), c: 0xd99a55, id: 1 }]; for (let i = 0; i < 16; i++) { const z = r() * 2 - 1, a = r() * 6.283, w = sqrt(1 - z * z), n = V(w * cos(a), z, w * sin(a)), t = V(r() - .5, r() - .5, r() - .5).cross(n).normalize(), A = s => n.clone().addScaledVector(t, s * .5).normalize().multiplyScalar(.65).toArray(); q.push({ g: tube([A(-.5), A(0), A(.5)], .03, { seg: 3, rad: 5 }), c: [0xe8c47e, 0xd1a35c, 0xefdba6][i % 3], id: 2 + i % 5 }); }
    add('nug', kitbash(q), cel(0xffffff, { vc: true, hatch: 0, wob: 2, rim: 1.8, flat: .6, ink: .6, pat: 'base*=.86+.3*vn3(rest*7.);' }), 50); }
  return { g, begin() { for (const k in K) K[k].n = 0; }, add(k, ...a) { const q = K[k]; if (q.n < q.cap) put(q.o, q.n++, ...a); }, end() { for (const k in K) { K[k].o.count = K[k].n; K[k].o.instanceMatrix.needsUpdate = true; } } };
}
function acaciaGeo(seed) {
  const r = rng(seed), wood = [], crown = [], limbs = 5 + floor(r() * 3), fork = [(r() - .5) * .10, .30 + r() * .08, (r() - .5) * .08]; wood.push({ g: tube([[0, 0, 0], [fork[0] * .3 + .02, .14, 0], fork], u => .040 * (1.35 - .6 * u), { seg: 7, rad: 7 }), c: 0x5b4650 });
  for (let i = 0; i < limbs; i++) { const a = i / limbs * 6.283 + r() * .7, R = .28 + .24 * r(), tip = [fork[0] + cos(a) * R, .72 + .08 * r(), fork[2] + sin(a) * R]; wood.push({ g: tube([fork, [lerp(fork[0], tip[0], .4), .52, lerp(fork[2], tip[2], .4)], tip], u => .024 * (1.1 - .75 * u), { seg: 7, rad: 6 }), c: 0x5b4650 });
    for (let j = 0; j < 3; j++) { const b = a + (j - 1) * .55; wood.push({ g: tube([[lerp(fork[0], tip[0], .7), .64, lerp(fork[2], tip[2], .7)], tip, [tip[0] + cos(b) * .15, tip[1] + .08, tip[2] + sin(b) * .15]], u => .010 * (1.1 - .7 * u), { seg: 4, rad: 4 }), c: 0x5b4650 }); } }
  for (let i = 0; i < 40; i++) { const a = r() * 6.283, d = sqrt(r()) * .58, y = .83 + .06 * (1 - d / .58) + (r() - .5) * .035, s = .10 + .07 * r(), g = new T.IcosahedronGeometry(1, LITE ? 1 : 2); warp(g, p => { p.multiplyScalar(1 + .35 * (fbm(p.x * 2.2 + i, p.y * 2 + p.z * 2.4, 3) - .44) * 2); }); g.scale(s, s * .36, s); g.translate(cos(a) * d, y, sin(a) * d); crown.push({ g: smooth(g), c: [0x4f6b52, 0x5d7a55, 0x46604f][i % 3], id: 1 + i % 5 }); }
  return { wood: kitbash(wood), crown: kitbash(crown) };
}
export function makeWorld() {
  const g = new T.Group(), r = rng(11), far = new T.Group(); g.add(skyDome()); const st = stars({ n: LITE ? 3000 : 5600, seed: 5 }); g.add(st, ground(), far);
  // litter: straw, husks and grit, one tile that wraps around you
  { const TL = 64, wrap = { uTile: { value: new T.Vector2(TL, TL) }, uWrapX: { value: 1 } }, lm = cel(0xffffff, { hatch: 0, ink: .3, rim: .8, uniforms: wrap, vpars: 'uniform float uWrapX;uniform vec2 uTile;', world: WRAP }), q = (n, geo, cols, a, b) => { const o = inst(geo, lm, n, {}); for (let i = 0; i < n; i++) { put(o, i, (r() - .5) * TL, .01, (r() - .5) * TL, r() * 6.283, lerp(a, b, r() * r())); o.setColorAt(i, C.setHex(cols[floor(r() * cols.length)])); } g.add(o); }, k = LITE ? .5 : 1;
    q(150 * k, kitbash([{ g: tube([[-.42, .03, 0], [0, .05, .05], [.42, .03, -.02]], .030, { seg: 4, rad: 5 }), c: 0xffffff, id: 1 }]), [0xe0c48c, 0xc8a566, 0xa98a62, 0xf0dcae], .5, 1.7); q(110 * k, kitbash([{ g: ball(1, 7, 5), s: [.13, .06, .07], p: [0, .05, 0], c: 0xffffff, id: 1 }]), [0xb98a5a, 0x8a6a58, 0xd9b27c, 0x7a5f6a], .5, 1.6); q(200 * k, rockGeo(9, .22, 1), [0xa79aa8, 0x8b7f93, 0xc4b3b0], .035, .16); }
  // small grass on both sides, tall grass beyond it: these repeat only along the way
  { const strip = (geo, n, x0, x1, L, s0, s1, o) => { const m = inst(geo, grassMat({ tile: [1e5, L], wx: 0, ...o }), n); for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1, x = x0 + (x1 - x0) * pow(r(), 1.4); put(m, i, sd * x, 0, (r() - .5) * L, r() * 6.283, lerp(s0, s1, r())); } g.add(m); return m; };
    strip(tuftGeo(40, { n: 13, h: 60, w: 2.0, spread: 26, heads: 3, seg: 4 }), LITE ? 130 : 240, 150, 900, 1500, .7, 1.5, { ink: .35, wind: .04 }); strip(tuftGeo(44, { n: 12, h: 44, w: 1.0, spread: 14, heads: 4, seg: 5 }), LITE ? 50 : 90, 88, 220, 700, .6, 1.2, { ink: .5, wind: .045 }); }
  { const wm = cel(0xffffff, { vc: true, hatch: .8, hatF: 30, wob: 12, rim: .8 }), cm = cel(0xffffff, { vc: true, hatch: .5, hatF: 26, rim: 1, wob: 7, side: T.DoubleSide, pat: 'float lf=vn3(rest*62.);float fc=abs(dot(N,Vd));if(fc<.42&&lf>.30+fc)discard;base*=.80+.45*step(.5,vn3(rest*34.));' });
    [1, 2].forEach((k, q) => { const A = acaciaGeo(k * 13), n = 9, w = inst(A.wood, wm, n), c = inst(A.crown, cm, n); for (let i = 0; i < n; i++) { const sd = (i + q) % 2 ? 1 : -1, z = -300 - i * 330 - r() * 200, x = sd * (430 + 700 * r() + max(0, -z - 1100) * .28); for (const o of [w, c]) put(o, i, x, 0, z, i * 2.1, 300 + 170 * ((i * 7 + q * 3) % 5) / 5); } g.add(w, c); }); }
  for (const [R, hh, k, c] of [[4900, 330, 5, 0x5a6fae], [4300, 170, 9, 0x4a5f9c]]) far.add(mesh(surf(150, 1, (u, v) => { const a = u * 2 * PI, y = hh * (.25 + 1.1 * fbm(cos(a) * k + 9 + hh, sin(a) * k + 5, 4)); return [cos(a) * R, v ? y : -40, sin(a) * R]; }), cel(c, { hatch: 0, flat: 1, rim: 0, fog: .75, ink: 0, side: T.DoubleSide }), { cast: false }));
  const city = makeCity(); far.add(city.g);
  return { g, far, city, stars: st.userData.u };
}
// Johannesburg on the horizon, off to the right. Dark until the power comes back, then it fills with light from the ground up.
export const CITY_A = .40; // how far right of the Milky Way it stands, radians
function makeCity() {
  const u = { uLit: { value: 0 } }, r = rng(19), q = [], g = new T.Group(), D = 3700;
  const m = cel(0xffffff, { vc: true, hatch: 0, rim: .3, fog: .14, ink: .25, uniforms: u, fpars: 'uniform float uLit;', pat: `vec3 nn=normalize(vRN);if(abs(nn.y)<.5&&nn.z>.3){vec2 q=vec2(vR.x,vR.y)/vec2(15.,17.);vec2 id=floor(q),f=fract(q);float w=step(.18,f.x)*step(f.x,.82)*step(.24,f.y)*step(f.y,.80),hgt=vR.y/760.;float up=smoothstep(hgt,hgt+.06,uLit*1.12);float h=h21(id+vId*3.1);float on=step(h,.86)*up;vec3 wc=mix(vec3(1.,.72,.34),mix(vec3(1.,.90,.62),vec3(.78,.90,1.),step(.9,h21(id+7.))),h21(id.yx+3.))*(.78+.34*h21(id+9.));
     float fr=smoothstep(.75,.35,fwidth(q.x)+fwidth(q.y));vec3 wn=mix(vec3(.10,.13,.27),wc,on);base=mix(mix(base,vec3(1.,.76,.42),.80*up),mix(base,wn,w),fr);emit=mix(.85*up,w*on*.95,fr);}` });
  for (let i = 0; i < 30; i++) { const x = (i - 14.5) * 74 + (r() - .5) * 60, k = exp(-pow((i - 14) / 8, 2)), h = 110 + 300 * k * (.5 + .7 * r()) + 60 * r(), w = 56 + 60 * r(); q.push({ g: new T.BoxGeometry(w, h, 60), p: [x, h / 2, (r() - .5) * 300], c: [0x353a68, 0x403c70, 0x2f3664, 0x463f6c][i % 4], id: i + 1 }); }
  q.push({ g: new T.BoxGeometry(170, 560, 80), p: [-40, 280, 220], c: 0x5a4660, id: 40 }, { g: new T.BoxGeometry(120, 610, 60), p: [-40, 305, 200], c: 0x54425e, id: 41 });
  g.add(mesh(kitbash(q), m, { cast: false }));
  const pr = [[34, 0], [28, 430], [44, 440], [60, 470], [60, 520], [44, 545], [22, 560], [10, 640], [4, 700], [1, 760]], tw = surf(pr.length - 1, 20, (a, b) => { const k = a * (pr.length - 1), i = min(pr.length - 2, floor(k)), f = k - i, R = lerp(pr[i][0], pr[i + 1][0], f), p = b * 2 * PI; return [R * sin(p), lerp(pr[i][1], pr[i + 1][1], f), R * cos(p)]; });
  const tower = mesh(tw, cel(0x6a6590, { hatch: 0, rim: .4, fog: .30, ink: .3, side: T.DoubleSide, uniforms: u, fpars: 'uniform float uLit;', pat: 'float b=step(446.,rest.y)*step(rest.y,540.)*smoothstep(.75,.9,uLit);float f=step(.3,fract(rest.y/16.));base=mix(base,vec3(1.,.42,.34),b*f);emit=b*f*.95;' }), { cast: false }); tower.position.set(270, 0, 120); g.add(tower);
  g.position.set(sin(CITY_A) * D, -8, -cos(CITY_A) * D); g.rotation.y = -CITY_A; return { g, u };
}
// ---------- the elephant, as much of it as a beetle sees ----------
export function makeElephant() {
  const skin = cel(0xa89ca6, { hatch: .5, hatF: .30, wob: .035, rim: 1.25, side: T.DoubleSide, pat: `float f=fb3(rest*.045);base*=.84+.32*f;float wr=vn3(vec3(rest.x*.05,rest.y*.55+2.4*vn3(rest*.06),rest.z*.05));base*=1.-.30*smoothstep(.62,.74,wr);base=mix(base,vec3(.70,.50,.42),.5*smoothstep(26.,2.,rest.y)*smoothstep(.3,.6,f+.2));` }), nail = cel(0xe2d3bf, { hatch: .3, hatF: .5, wob: .1 });
  const g = new T.Group(), leg = surf(26, 40, (u, v) => { const y = 150 * u, a = v * 2 * PI, bulge = 5.5 * exp(-pow((y - 5) / 9, 2)), fold = .8 * sin(y * .42 + 2 * n2(cos(a) * 2 + 5, y * .06)) * ss(8, 20, y) * ss(120, 60, y), R = lerp(15.5, 21, pow(u, 1.5)) + bulge + fold; return [cos(a) * R, max(.1, y), sin(a) * R * 1.08]; }), nails = [];
  for (let i = -2; i <= 2; i++) { const a = -PI / 2 + i * .42; nails.push({ g: ball(1, 14, 10), p: [cos(a) * 19.4, 3.7, sin(a) * 20.8], s: [3.5, 3.9, 2.4], r: [0, -a - PI / 2, 0], c: 0xffffff, id: i + 5 }); }
  const NG = kitbash(nails), legs = [0, 1, 2, 3].map(() => { const q = new T.Group(); q.add(mesh(leg, skin), mesh(NG, nail)); const sole = mesh(new T.CircleGeometry(20, 28).rotateX(PI / 2), skin); sole.position.y = .4; q.add(sole); g.add(q); return q; });
  const body = mesh(surf(30, 40, (u, v) => { const a = v * 2 * PI, k = sqrt(max(0, 1 - pow(abs(u * 2 - 1), 2.6))); return [(u * 2 - 1) * 150, 214 + cos(a) * 82 * k, sin(a) * 66 * k]; }), skin); g.add(body);
  const tail = mesh(tube([[-148, 230, 0], [-170, 190, 4], [-172, 130, 8], [-166, 96, 6]], u => 6 * (1 - .75 * u), { seg: 18, rad: 8 }), skin); g.add(tail);
  // the dark patch that grows on the ground before a foot lands
  const warn = legs.map(() => { const o = fxObj(new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-PI / 2), fxMat({ uniforms: { uA: { value: 0 } }, vert: 'mv=modelViewMatrix*vec4(position,1.);', fpars: 'uniform float uA;', frag: 'float r=length(vU*2.-1.)+.10*(vn(vU*9.)-.5);float a=(smoothstep(1.,.86,r)*.62)*uA;o=vec4(vec3(.05,.04,.14)*a,a);' }))); o.renderOrder = 1; g.add(o); return o; });
  g.visible = false; return { g, legs, body, tail, warn };
}
// ---------- the paper hat seen from below, hung in front of the camera ----------
export function makeBrim() {
  const pt = (u, v) => { const x = (u - .5) * 9, e = v; return [x, .30 * pow(abs(x) / 4.5, 2) * -1 + 3.4 * (1 - e) + .05 * sin(x * 2.2) * (1 - e), -3.4 * e + .25 * cos(x * .7) * e + .7 * (1 - e)]; };
  const m = cel(0xc08d56, { hatch: .9, hatF: 5, rim: 0, side: T.DoubleSide, flat: .62, fog: 0, pat: 'float st=fract(rest.x*4.);base*=.80+.13*step(.5,st)+.16*vn(rest.xz*vec2(22.,3.));base=mix(base,base*.72,step(.86,vn(rest.xz*14.))*.5);' }), e = cel(0xf0cf98, { hatch: 0, flat: .8, fog: 0, pat: 'base*=.60+.5*step(.38,abs(fract(rest.x*7.)-.5)*1.6);' });
  const g = new T.Group(); g.add(mesh(surf(40, 10, (u, v) => pt(u, v)), m, { cast: false }), mesh(tube(Array.from({ length: 26 }, (_, i) => { const p = pt(i / 25, 1); return [p[0], p[1] + .02, p[2]]; }), .075, { seg: 90, rad: 6 }), e, { cast: false })); g.traverse(o => { o.frustumCulled = false; }); g.visible = false; return g;
}
// the pile you stole dinner from
export function makePile() {
  const r = rng(4), q = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, d = i ? 5 + 9 * r() : 0, s = i ? 6.5 - 3 * r() : 9, g = new T.IcosahedronGeometry(1, LITE ? 6 : 10); warp(g, p => { const n = p.clone().normalize(); p.multiplyScalar(1 + .30 * (fbm(n.x * 2.6 + i, n.y * 3 + n.z * 2.6, 4) - .47)); }); q.push({ g: smooth(g), p: [cos(a) * d, i ? 1.6 : 4, sin(a) * d], s: [s, s * .72, s], c: [0x9a6a42, 0x8a5c3a, 0xa87850][i % 3], id: 1 + i }); }
  for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = sqrt(r()) * 13, y = 9.2 * sqrt(max(0, 1 - (d / 15) ** 2)) * (.8 + .3 * r()), b = r() * 6.283, L = 1.2 + 2 * r(); q.push({ g: tube([[cos(a) * d - cos(b) * L, y, sin(a) * d - sin(b) * L], [cos(a) * d, y + .5, sin(a) * d], [cos(a) * d + cos(b) * L, y - .2, sin(a) * d + sin(b) * L]], .12, { seg: 3, rad: 5 }), c: [0xe8c47e, 0xd1a35c, 0xefdba6][i % 3], id: 20 + i % 5 }); }
  return mesh(kitbash(q), cel(0xffffff, { vc: true, hatch: .9, hatF: 1.4, wob: .5, rim: 1.1, pat: 'float f=fb3(rest*.7);base*=.80+.42*f;base=mix(base,base*.60,smoothstep(.30,.20,vn3(rest*vec3(1.2,3.6,1.5)))*.7);' }));
}
// the straight way, for the map at the end
export function makeIdeal() { const g = new T.PlaneGeometry(9, GOAL - 19).rotateX(-PI / 2), o = fxObj(new T.Mesh(g, fxMat({ uniforms: { uA: { value: 0 } }, vert: 'mv=modelViewMatrix*vec4(position,1.);', fpars: 'uniform float uA;', frag: 'float a=step(.45,fract(vU.y*24.))*uA*.9;o=vec4(vec3(1.,.97,.88)*a,a);' }))); o.position.set(0, 4, -(GOAL + 19) / 2); o.renderOrder = 2; return o; }
// a pale line of starlight on the sand that points the true way, after a look around
export function makeGuide() {
  const g = new T.PlaneGeometry(1, 1, 1, 60).rotateX(-PI / 2), o = fxObj(new T.Mesh(g, fxMat({ uniforms: { uA: { value: 0 }, uO: { value: V() } }, vpars: 'uniform vec3 uO;', vert: 'float f=.5-position.z;vec3 w=vec3(uO.x+position.x*1.1,0.,uO.z-4.-f*70.);w.y=.42*sin(w.x*.041+1.3)*cos(w.z*.037+.4)+.22*sin(w.x*.093+w.z*.071+2.)+.07;mv=viewMatrix*vec4(w,1.);', fpars: 'uniform float uA;', frag: 'float f=vU.y,d=step(.32,fract(f*13.-uT*1.3)),x=abs(vU.x*2.-1.);float a=smoothstep(1.,.72,x)*d*uA*smoothstep(0.,.06,f)*smoothstep(1.,.35,f)*.85;o=vec4(vec3(1.,.90,.56)*a,a);' }))); o.renderOrder = 2; return o;
}

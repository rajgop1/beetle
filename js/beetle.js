// Scarabaeus satyrus, 1 unit = 1 cm, forward = +Z, up = +Y. Everything is modelled here; the rig is IK on six legs.
import { T, V, cel, mesh, surf, tube, ball, rbox, kitbash, paintGeo, warp, clamp, lerp, ss, rng, fbm, LITE } from './kit.js';
const { sin, cos, PI, abs, pow, sqrt, exp } = Math;
export const BALL_R = 2.05, HATP = [0, .545, -.25], HATR = [-.17, 0, 0]; // hat seat on the head
const frac = (x) => x - Math.floor(x);
const PAL = { shell: 0x57405c, shield: 0x4d3a55, belly: 0x3a2c42, leg: 0x4a3650, hair: 0xd98a3c, club: 0xf2a94e, eye: 0xf6a93a };
const SHARED = {};
function shared() {
  if (SHARED.ready) return SHARED; SHARED.ready = 1;
  // wing cases: dome with a centre seam and seven engraved grooves a side
  SHARED.elytra = surf(LITE ? 18 : 26, LITE ? 90 : 132, (u, v) => {
    const s = v * 2 - 1, th = s * PI * .56, w = 1.05 * sqrt(1 - pow(u, 3.4)) * (.90 + .10 * ss(0, .35, u)), h = .76 * sqrt(1 - pow(u, 2.7)) * (.86 + .14 * ss(0, .4, u));
    const k = abs(s) * 7.2, f = abs(frac(k + .5) - .5), fade = ss(0, .07, u) * (1 - ss(.86, .98, u)), dip = 1 - fade * (.024 * exp(-pow(f / .085, 2)) + (k < .5 ? .045 * exp(-pow(k / .075, 2)) : 0));
    return [w * sin(th) * dip, .02 + h * cos(th) * dip + .05 * (1 - u), .16 - 1.80 * u];
  });
  // shield: broad, slightly pinched, with a raised margin
  SHARED.pron = surf(LITE ? 14 : 20, LITE ? 40 : 60, (u, v) => {
    const s = v * 2 - 1, th = s * PI * .57, e = sqrt(1 - pow(1 - u, 5)), e2 = sqrt(1 - pow(u, 14)), w = lerp(.70, 1.12, ss(0, .62, u)) * (.72 + .28 * e) * (.93 + .07 * e2), h = lerp(.36, .72, ss(0, .75, u)) * (.45 + .55 * e) * (.90 + .10 * e2);
    const rim = 1 + .035 * exp(-pow((abs(s) - .93) / .05, 2));
    return [w * sin(th) * rim, -.02 + h * cos(th), 1.20 - 1.10 * u + .10 * pow(abs(sin(th)), 2) * (1 - u)];
  });
  // head: a flat rake with six teeth on the front edge
  SHARED.head = surf(LITE ? 90 : 120, LITE ? 14 : 18, (u, v) => {
    const a = u * 2 * PI, rr = sin(v * PI), yy = cos(v * PI), front = ss(-.05, .35, cos(a)), k = (a > PI ? a - 2 * PI : a) / (PI * .44) * 3, tooth = abs(k) < 3 ? pow(1 - abs(frac(k) - .5) * 2, .8) : 0;
    const R = lerp(.60, .66, front) * (1 + pow(rr, 9) * front * .24 * (tooth - .25)), x = R * rr * sin(a) * 1.06, z = R * rr * cos(a);
    return [x, yy * (yy > 0 ? .20 : .13) * (1 - .15 * front) + .05 * front * rr * rr + .035 * exp(-(pow(x / .10, 2) + pow((z - .05) / .16, 2))) * (yy > 0 ? 1 : 0), z];
  });
  const hairRow = (list, n, at, len, seed) => { const r = rng(seed); for (let i = 0; i < n; i++) { const [p, d] = at((i + .5) / n, r); const l = len * (.65 + .7 * r()); list.push({ g: tube([[0, 0, 0], [d[0] * l * .5, d[1] * l * .5 + .01, d[2] * l * .5], [d[0] * l, d[1] * l - .02, d[2] * l]], (u) => .012 * (1 - .8 * u), { seg: 4, rad: 4, caps: false }), p, c: 0xffffff, id: 1 }); } };
  const fr = []; hairRow(fr, 54, (u, r) => { const th = (u - .5) * PI * 1.5, s = sin(th), c = cos(th); return [[s * 1.0, -.14 + .04 * r(), -.55 - c * .98], [s, -.12 - .3 * r(), -c * .9]]; }, .20, 5);
  hairRow(fr, 30, (u, r) => { const s = u < .5 ? -1 : 1, k = (u % .5) * 2; return [[s * lerp(.80, 1.08, k), -.16, 1.05 - k * .9], [s * .9, -.25, .3 - .5 * r()]]; }, .19, 8);
  SHARED.fringe = kitbash(fr);
  const hf = []; hairRow(hf, 16, (u, r) => [[lerp(-.42, .42, u), -.12, .28], [(u - .5) * .6, -.5, .75]], .18, 12); SHARED.beard = kitbash(hf);
  // leg segments run along +Z from the joint; +X is the outer edge
  const thigh = (L, a, b) => { const g = tube([[0, 0, 0], [0, .02, L * .35], [0, .01, L * .75], [0, 0, L]], (u) => lerp(a, b, u) * (.74 + .5 * sin(PI * clamp(u * .85 + .12))), { seg: 12, rad: 12, flat: .72 }); return paintGeo(g, PAL.leg, 1); };
  SHARED.fem = [thigh(.72, .20, .13), thigh(.92, .19, .12), thigh(1.12, .20, .12)];
  // digging arm: broad blade with four big teeth on the outer edge
  const blade = [{ g: tube([[0, 0, 0], [.03, 0, .35], [.05, 0, .72], [.02, -.02, 1.02]], (u) => .10 + .10 * sin(PI * clamp(u * .8 + .1)) * (1 - .45 * u), { seg: 12, rad: 12, flat: .5 }), c: PAL.leg, id: 1 }];
  [[.40, .22], [.60, .27], [.80, .29], [.98, .27]].forEach(([z, l], i) => blade.push({ g: tube([[.06, 0, z - .06], [.13 + l * .45, 0, z + .03], [.12 + l, -.01, z + .13]], (u) => .085 * (1 - .82 * u), { seg: 5, rad: 7, flat: .55 }), c: PAL.leg, id: 2 + i }));
  SHARED.tib0 = kitbash(blade);
  const shin = (L, bow, w) => { const q = [{ g: tube([[0, 0, 0], [bow, .02, L * .35], [bow * .8, 0, L * .75], [0, 0, L]], (u) => lerp(.075, w, pow(u, 1.4)), { seg: 12, rad: 10, flat: .8 }), c: PAL.leg, id: 1 }, { g: tube([[0, 0, L], [.05, -.04, L + .16], [.04, -.07, L + .28]], (u) => .035 * (1 - .8 * u), { seg: 5, rad: 6 }), c: PAL.leg, id: 2 }]; return kitbash(q); };
  SHARED.tib1 = shin(.98, .06, .125); SHARED.tib2 = shin(1.36, .16, .12);
  const tarsus = (n, l) => { const q = []; for (let i = 0; i < n; i++) q.push({ g: tube([[0, 0, i * l], [0, 0, (i + .92) * l]], (u) => .046 * (.75 + .5 * u) * (1 - i * .06), { seg: 6, rad: 10 }), c: PAL.leg, id: i + 1 }); for (const s of [-1, 1]) q.push({ g: tube([[0, 0, n * l], [s * .05, .01, n * l + .06], [s * .07, -.05, n * l + .11]], (u) => .018 * (1 - .7 * u), { seg: 4, rad: 5 }), c: PAL.leg, id: 9 }); return kitbash(q); };
  SHARED.tar1 = tarsus(5, .095); SHARED.tar2 = tarsus(5, .11);
  const lh = (L, bow, n, seed) => { const q = []; hairRow(q, n, (u, r) => [[bow * .9 * sin(PI * u) * .9 + (r() - .5) * .05, 0, .18 + u * (L - .22)], [(r() > .35 ? 1 : -1) * .8, .1 - .4 * r(), .55]], .17, seed); return kitbash(q); };
  SHARED.lh1 = lh(.98, .06, 16, 3); SHARED.lh2 = lh(1.36, .16, 24, 4); SHARED.lh0 = lh(.8, .02, 9, 6);
  SHARED.scape = tube([[0, 0, 0], [.10, .06, .14], [.24, .08, .24], [.36, .06, .30]], (u) => .030 * (1.1 - .3 * u), { seg: 10, rad: 7 });
  SHARED.leaf = surf(12, 12, (u, v) => { const a = u * 2 * PI, r = sin(v * PI), y = cos(v * PI); const x = .5 + .5 * r * cos(a); return [x * .30, y * .032, r * sin(a) * .095 * (.6 + .7 * x)]; });
  return SHARED;
}
export function shellMat(c, o = {}) {
  return cel(c, { gloss: .85, iri: .55, rim: 1.35, hatch: .5, hatF: 7, wob: 2.2, side: T.DoubleSide, ...o });
}
export function makeBeetle({ tint = 0xffffff, hat = false} = {}) {
  const S = shared(), k = new T.Color(); if (tint.isColor) k.copy(tint); else k.setHex(tint); const c = (h) => { const q = new T.Color(); q.setHex(h); return q.multiply(k); };
  const mShell = shellMat(c(PAL.shell), { pat: `float pt=vn(rest.xz*34.);base*=.93+.14*step(.62,pt); base=mix(base,base*vec3(1.25,.98,.86),smoothstep(.2,-1.6,rest.z)*.5);` });
  const mShield = shellMat(c(PAL.shield), { pat: `vec2 q=rest.xz*13.;q.x+=.5*step(1.,mod(q.y,2.));vec2 f=fract(q)-.5;float r=h21(floor(q));float d=length(f-vec2(r-.5,fract(r*7.)-.5)*.4);float gr=smoothstep(.26,.18,d)*step(.25,r);base*=1.+.30*gr;gloss*=.55+.8*gr;` });
  const mHead = shellMat(c(PAL.shield), { pat: `float gr=step(.60,vn(rest.xz*24.));base*=.94+.2*gr; base=mix(base,base*1.35,smoothstep(.45,.66,rest.z));` });
  const mLeg = shellMat(c(0xffffff), { vc: true, gloss: .55 }), mBelly = shellMat(c(PAL.belly), { gloss: .2 }), mHair = cel(PAL.hair, { rim: 1.4, hatch: 0, ink: .25, side: T.DoubleSide }), mClub = cel(PAL.club, { rim: 1, hatch: 0, side: T.DoubleSide }), mScape = shellMat(c(PAL.leg), { gloss: .3 });
  // eye: amber dome with a pupil that can turn from sideways to straight ahead, painted eyelids with real thickness, galaxy reflection
  const eyeU = { uGaze: { value: new T.Vector2(0, 0) }, uPup: { value: .52 }, uRefl: { value: 0 } }, lidU = [0, 1].map(() => ({ uLid: { value: new T.Vector4(1, 0, 0, 0) } }));
  const LID = `uniform vec2 uGaze;uniform float uSide;uniform vec4 uLid;
   mat3 eyeB(float g){float y=clamp(.10+uGaze.x*g,-.98,.98),p=clamp(.18+uGaze.y*g,-.9,.9);vec3 d=normalize(vec3(uSide*sqrt(1.-y*y)*sqrt(1.-p*p),p,y*sqrt(1.-p*p)));vec3 b=normalize(vec3(0.,1.,0.)-d*d.y);vec3 a=normalize(cross(vec3(0.,1.,0.),d))*-uSide;return mat3(a,b,d);}
   float lidAt(vec3 e){mat3 B=eyeB(.75);vec2 q=vec2(dot(e,B[0]),dot(e,B[1]));float up=mix(-.42,1.06,uLid.x)-uLid.y*q.x-.20*q.x*q.x,lo=mix(-1.12,-.20,uLid.z)+.16*q.x*q.x;return max(q.y-up,lo-q.y);}`;
  const mEye = [-1, 1].map((s, i) => cel(PAL.eye, { gloss: .30, rim: 0, hatch: 0, flat: .35, uniforms: { ...eyeU, ...lidU[i], uSide: { value: s } }, vpars: LID, local: `transformed+=normalize(position)*.020*smoothstep(-.03,.03,lidAt(normalize(position)));`, fpars: LID + `uniform float uPup,uRefl;`,
    pat: `vec3 e=normalize(rest);mat3 B=eyeB(1.);vec2 q=vec2(dot(e,B[0]),dot(e,B[1]));float r=length(q*vec2(1.,.92));if(dot(e,B[2])<0.)r=2.; base=mix(vec3(1.,.82,.36),vec3(.88,.38,.10),smoothstep(.30,.85,r));base*=.90+.16*step(.5,vn(vec2(atan(q.y,q.x)*9.,r*5.)));base=mix(base,vec3(1.,.93,.55),smoothstep(.10,.0,abs(r-uPup-.07))*.55);base=mix(vec3(.045,.03,.10),base,smoothstep(uPup-.03,uPup+.03,r)); base=mix(base,vec3(.18,.16,.42),smoothstep(uPup,.10,length(q-vec2(0.,-.30)))*step(r,uPup)*.75); base=mix(base,vec3(.12,.07,.12),smoothstep(.88,.94,r)); gloss*=1.-.5*smoothstep(uPup,uPup+.05,r);
     float fk=mix(1.,uSide,smoothstep(.45,.85,B[2].z)); float g=length((q-vec2(.20*fk,.24))*vec2(1.,.8)); emit=smoothstep(.18,.15,g);base=mix(base,vec3(1.,.98,.92),emit); float g2=length(q-vec2(-.24*fk,-.20)); if(uRefl>0.){vec3 sd=normalize(vec3(-.35+q.x*1.15,.66+q.y*1.05,-1.));vec4 gm=galAt(sd,1.);vec3 sk=mix(vec3(.06,.10,.28),gm.rgb*1.12,gm.a);sk=mix(vec3(.05,.05,.14),sk,smoothstep(-.52,-.44,q.y+.05*vn(vec2(q.x*9.,2.))));float w=uRefl*smoothstep(uPup+.02,uPup-.05,r)*(1.-smoothstep(.17,.14,g));base=mix(base,sk,w);emit=max(emit,w*.92);} emit=max(emit,smoothstep(.085,.06,g2)*.8);base=mix(base,vec3(.85,.92,1.),smoothstep(.085,.06,g2)*.8);
     float ld=lidAt(e); if(ld>0.){float rd=smoothstep(.0,.055,ld);base=mix(vec3(.13,.08,.15),uLidC*(.90+.16*step(.62,vn(rest.xy*70.))),rd);base=mix(base,base*1.30,smoothstep(.055,.075,ld)*smoothstep(.15,.10,ld));emit=0.;gloss=.55;} else base*=mix(.62,1.,smoothstep(.0,-.16,ld));` .replace('uLidC', `vec3(${(((k0) => [k0.r, k0.g, k0.b].map((x) => (x * 1.12).toFixed(3)).join(',')))(c(PAL.shield))})`) }));
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const add = (p, g, m, o) => { const x = mesh(g, m, o); p.add(x); return x; };
  const belly = add(body, ball(1, 28, 18), mBelly); belly.scale.set(.93, .40, 1.32); belly.position.set(0, -.10, -.22);
  const chest = add(body, ball(1, 24, 16), mBelly); chest.scale.set(.80, .40, .62); chest.position.set(0, -.12, .62);
  const elytra = add(body, S.elytra, mShell), pron = add(body, S.pron, mShield); add(body, S.fringe, mHair, { cast: false });
  const head = new T.Group(); head.position.set(0, .05, 1.10); body.add(head); const hv = new T.Group(); hv.position.set(0, .03, .40); hv.scale.setScalar(1.14); head.add(hv);
  add(hv, S.head, mHead); add(hv, S.beard, mHair, { cast: false });
  { const mp = shellMat(c(PAL.leg), { gloss: .4, uniforms: { uSd: { value: 0 } }, vpars: 'uniform float uSd;', local: 'float pk=max(0.,position.z-.30);transformed.y+=sin(uT*11.+position.x*9.)*.10*pk;transformed.x+=cos(uT*8.+position.y*6.)*.10*pk;' }); for (const s of [-1, 1]) for (const [x, l, r] of [[.17, .30, .032], [.31, .22, .026]]) add(hv, tube([[s * x, -.10, .26], [s * (x + .05), -.20, .40], [s * (x + .02), -.25, .46 + l * .5], [s * (x - .03), -.20, .46 + l]], (u) => r * (1 + .35 * sin(u * 9.4)) * (u > .9 ? .8 : 1), { seg: 16, rad: 8 }), mp, { cast: false }); }
  const brow = []; const eyes = [-1, 1].map((s, i) => { const e = add(hv, ball(.262, LITE ? 32 : 48, LITE ? 24 : 32), mEye[i]); e.position.set(s * .43, .225, -.10); e.scale.set(1.02, 1.13, 1.20); const ring = add(hv, new T.TorusGeometry(.245, .036, 10, 36), mHead); ring.position.set(s * .43, .095, -.10); ring.rotation.set(PI / 2 + .1, 0, 0); ring.rotation.y = s * -.38; ring.scale.set(1.06, 1.24, 1); brow.push(ring); return e; });
  const ant = [-1, 1].map((s) => { const a = new T.Group(); a.position.set(s * .50, .02, .16); hv.add(a); const f = new T.Group(); f.scale.x = s; a.add(f); add(f, S.scape, mScape); const cl = new T.Group(); cl.position.set(.36, .06, .30); f.add(cl); const leaves = [0, 1, 2].map((i) => { const l = add(cl, S.leaf, mClub); l.rotation.order = 'YZX'; return l; }); return { a, cl, leaves, s }; });
  // ---- cardboard hat: a folded tray with a peak, held by a strip of masking tape
  const hatG = new T.Group(); hatG.position.set(...HATP); hatG.rotation.set(...HATR); hatG.scale.setScalar(.80); hv.add(hatG);
  {
    const mCard = cel(0xd9a566, { hatch: .5, hatF: 9, rim: .8, side: T.DoubleSide, pat: `base*=.95+.07*step(.5,fract(rest.x*16.))+.10*(vn(rest.xz*vec2(60.,9.))-.5);base=mix(base,base*.72,step(.86,vn(rest.xz*38.))*.5);` }), mEdge = cel(0xf0cf98, { hatch: 0, pat: `base*=.62+.5*step(.38,abs(fract((rest.x+rest.z)*15.)-.5)*1.6);` }), mTape = cel(0xf7ecc9, { hatch: .3, rim: .5, side: T.DoubleSide, pat: `base*=.96+.06*vn(rest.xz*30.);` });
    const slab = (pts, y0, y1) => { const sh = new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1]))); const g = new T.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 20 }); g.rotateX(PI / 2); g.translate(0, y1, 0); return g; };
    // brim: rounded peak to the front (+z), clipped square at the back
    const br = []; for (let i = 0; i <= 26; i++) { const a = -PI / 2 + PI * i / 26; br.push([sin(a) * .80, .16 + cos(a) * .86]); } br.push([.80, -.60], [-.80, -.60]);
    const bg = warp(slab(br, 0, .05), (p) => { p.y -= .16 * pow(Math.max(0, p.z - .30), 1.6) + .07 * p.x * p.x; });
    add(hatG, bg, mCard); const eg = warp(tube(br.map(([x, z]) => [x, .025, z]), .028, { seg: 60, rad: 5, closed: true }), (p) => { p.y -= .16 * pow(Math.max(0, p.z - .30), 1.6) + .07 * p.x * p.x; }); add(hatG, eg, mEdge, { cast: false });
    const cr = warp(new T.BoxGeometry(1, 1, 1, 10, 6, 10), (p) => { const u = p.y + .5, k = lerp(1, .80, u); p.x *= 1.02 * k; p.z = p.z * .96 * k - .06; p.y = .05 + u * .46 - .05 * u * (p.x * p.x + p.z * p.z) + .02 * u * sin(p.x * 5); }).toNonIndexed(); cr.computeVertexNormals(); add(hatG, cr, mCard);
    const cw = .19, tp = surf(40, 2, (u, v) => { const s = u * 2 - 1, x = s * .86, top = .525; let y, X; if (abs(s) < .47) { X = s / .47 * .415; y = top - .012 * (X / .4) ** 2; } else if (abs(s) < .86) { const q = (abs(s) - .47) / .39; X = Math.sign(s) * lerp(.42, .535, q); y = lerp(top - .01, .075, q); } else { const q = (abs(s) - .86) / .14; X = Math.sign(s) * lerp(.545, .74, q); y = lerp(.07, .055 - .03 * q, q); } return [X, y, -.05 + (v - .5) * cw * 2 + .02 * sin(s * 9)]; }); add(hatG, tp, mTape, { cast: false }); const tab = add(hatG, rbox(.16, .26, .035, .015, 2), mTape); tab.position.set(0, .62, -.05);
  }
  hatG.visible = hat;
  // ---- legs
  const hips = [[.52, -.16, .98], [.60, -.20, .18], [.50, -.18, -.42]], L1 = [.72, .92, 1.12], L2 = [1.0, .98, 1.36], rest = [[1.12, -.74, 1.72], [1.86, -.74, .10], [1.56, -.74, -1.62]];
  const legs = []; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const f = add(body, S.fem[i], mLeg), t = new T.Group(); body.add(t); f.geometry.attributes.color || 0; add(t, [S.tib0, S.tib1, S.tib2][i], mLeg); add(t, [S.lh0, S.lh1, S.lh2][i], mHair, { cast: false }); let ta = null; if (i) { ta = new T.Group(); body.add(ta); add(ta, i === 1 ? S.tar1 : S.tar2, mLeg); }
    legs.push({ i, s, f, t, ta, hip: V(hips[i][0] * s, hips[i][1], hips[i][2]), L1: L1[i], L2: L2[i], rest: V(rest[i][0] * s, rest[i][1], rest[i][2]) });
  }
  const X = V(), Y = V(), Z = V(), M = new T.Matrix4();
  const orient = (o, from, to, upv) => { Z.copy(to).sub(from).normalize(); X.crossVectors(upv, Z); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z); o.quaternion.setFromRotationMatrix(M); o.position.copy(from); };
  const inv = new T.Matrix4(), F = V(), K = V(), dir = V(), pole = V(), A = V(), Nn = V();
  const b = { root, body, head, hv, hat: hatG, ant, eyes, legs, elytra, eyeU,
    // feet: six WORLD targets (order: front L,R  mid L,R  hind L,R); nrm: optional surface normals (world) for the tarsi
    feet(ts, nrm) {
      b.ts = ts; b.nrm = nrm;
      root.updateMatrixWorld(true); inv.copy(body.matrixWorld).invert();
      legs.forEach((l, n) => {
        F.copy(ts ? ts[n] : l.rest); if (ts) F.applyMatrix4(inv); Nn.set(0, 1, 0); if (nrm && nrm[n]) Nn.copy(nrm[n]).transformDirection(inv);
        let end = F; if (l.ta) { A.copy(F).sub(l.hip); A.addScaledVector(Nn, -A.dot(Nn)).normalize(); end = V().copy(F).addScaledVector(A, -.36).addScaledVector(Nn, .10); }
        dir.copy(end).sub(l.hip); let d = dir.length(); const mx = (l.L1 + l.L2) * .995; if (d > mx) { dir.multiplyScalar(mx / d); end = V().copy(l.hip).add(dir); d = mx; } dir.normalize();
        pole.set(l.s * (l.i === 0 ? .9 : .65), 1.15, l.i === 0 ? -.55 : l.i === 1 ? .15 : .35); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
        const c0 = clamp((l.L1 * l.L1 + d * d - l.L2 * l.L2) / (2 * l.L1 * d), -1, 1); K.copy(l.hip).addScaledVector(dir, l.L1 * c0).addScaledVector(pole, l.L1 * sqrt(1 - c0 * c0));
        A.set(0, 1, 0); orient(l.f, l.hip, K, A); A.set(-l.s * .2, 1, l.i === 0 ? .8 : 0); orient(l.t, K, end, A); l.t.scale.x = l.s; if (l.ta) { orient(l.ta, end, F, Nn); }
      });
    },
    // acting: head [pitch,yaw,roll], antennae [lift, spread, fan] for both or per side, gaze
    act({ head: h = [0, 0, 0], ant: q = [.2, .2, .35], antR, gaze = [0, 0], pupil = .52, hatR, lid = [1, 0, 0], lidR } = {}) {
      [lid, lidR || lid].forEach((l, i) => lidU[i].uLid.value.set(clamp(l[0]), l[1] || 0, l[2] || 0, 0));
      head.rotation.set(h[0], h[1], h[2], 'YXZ'); ant.forEach((n, i) => { const w = i && antR ? antR : q; n.a.rotation.set(-w[0], n.s * w[1], n.s * -w[0] * .3); n.leaves.forEach((l, j) => { l.rotation.set(0, 0, (j - 1) * w[2] + .25); l.position.set(0, (j - 1) * .035, 0); }); });
      eyeU.uGaze.value.set(gaze[0], gaze[1]); eyeU.uPup.value = pupil; if (hatR) hatG.rotation.set(HATR[0] + hatR[0], HATR[1] + hatR[1], HATR[2] + hatR[2]);
    } };
  b.act(); b.feet(); return b;
}
// ---- the ball: packed fibre with straw and seed bits pressed in
const BALLS = {};
export function makeBall(R = BALL_R, seed = 2) {
  const ck = R + '_' + seed; if (BALLS[ck]) { const q = new T.Group(); q.userData.R = R; BALLS[ck].children.forEach((m, i) => q.add(mesh(m.geometry, m.material, { cast: i === 0 }))); return q; }
  const g = new T.Group(), r = rng(seed), sg = new T.IcosahedronGeometry(R, LITE ? 13 : 20); warp(sg, (p) => { const n = p.clone().normalize(); const a = fbm(n.x * 3 + 9 + n.z * 2, n.y * 3 + n.z * 2.4 + seed, 4) - .47, b = fbm(n.x * 9 + n.y * 5, n.z * 9 - n.y * 4, 3) - .44; p.multiplyScalar(1 + .055 * a + .030 * b); });
  // icosphere is non-indexed: smooth normals from the direction + noise gradient
  const p = sg.attributes.position, nn = sg.attributes.normal, map = new Map(); for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; const e = map.get(k) || V(); e.add(V(nn.getX(i), nn.getY(i), nn.getZ(i))); map.set(k, e); } for (let i = 0; i < p.count; i++) { const e = map.get(`${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`).clone().normalize(); nn.setXYZ(i, e.x, e.y, e.z); }
  g.add(mesh(sg, cel(0x9a6a42, { hatch: .9, hatF: 5, wob: 2, rim: 1.1, pat: `float f=fb3(rest*2.3),k=vn3(rest*vec3(9.,3.,9.)+f*4.);base*=.80+.42*f;base=mix(base,vec3(.80,.60,.36),smoothstep(.70,.80,k)*.55);base=mix(base,base*.60,smoothstep(.30,.20,vn3(rest*vec3(4.,12.,5.)))*.75);` })));
  const bits = []; for (let i = 0; i < 90; i++) { const z = r() * 2 - 1, a = r() * 6.283, q = sqrt(1 - z * z), n = V(q * cos(a), z, q * sin(a)), t = V(r() - .5, r() - .5, r() - .5).cross(n).normalize(), L = .18 + .55 * r(), A = (s) => n.clone().addScaledVector(t, s * L / R).normalize().multiplyScalar(R * (1.012 + .012 * r())).toArray(); bits.push({ g: tube([A(-.5), A(0), A(.5)], .022 + .024 * r(), { seg: 4, rad: 5 }), c: [0xe8c47e, 0xd1a35c, 0xb98a4c, 0x6b4a30, 0xefdba6][Math.floor(r() * 5)], id: 1 + i % 7 }); }
  g.add(mesh(kitbash(bits), cel(0xffffff, { vc: true, hatch: .2, ink: .8 }), { cast: false })); g.userData.R = R; BALLS[ck] = g; return g;
}
// ---- tweezers (tip at the origin, arms along +Y), open 0..1
export function makeTweezers() {
  const g = new T.Group(), m = cel(0xc9d3e6, { gloss: 1, rim: 1, hatch: .3, hatF: 4 }), arms = [-1, 1].map((s) => { const a = new T.Group(); g.add(a); const q = surf(40, 10, (u, v) => { const y = u * 26, w = lerp(.10, .62, ss(0, .35, u)), a2 = v * 2 * PI, th = lerp(.05, .13, u); return [s * (.06 + .62 * sin(PI * clamp(u * 1.0)) * .9) + cos(a2) * th, y, sin(a2) * w]; }); a.add(mesh(q, m)); a.userData.s = s; return a; });
  g.userData.open = (k) => arms.forEach((a) => { a.rotation.z = -a.userData.s * k * .05; a.position.x = a.userData.s * k * .10; }); g.userData.open(0); return g;
}

// ================= locomotion, closed form in the distance walked =================
export const groundN = V(0, 1, 0);
const stepK = (ph) => { const k = Math.floor(ph), f = ph - k; return [k, f]; };
// Rolling: ball centre path P(s)->{x,z,a} with a = heading of travel (dir = sin a, cos a). gy(x,z) = ground height.
export function roll(b, bl, P, s, { gy = () => 0, R = BALL_R, pitch = .72, bob = 1, lead = sqrt(R * R - (1.4 - R) ** 2) + 1.16, h = 1.42, act = {}, sway = 1, t = 0, q = null, lift = 0, st = 2.3 } = {}) {
  const c = P(s), D = V(sin(c.a), 0, cos(c.a)), C = V(c.x, gy(c.x, c.z) + R * .985 + lift, c.z), up = V(0, 1, 0), side = V().crossVectors(up, D);
  bl.position.copy(C);
  if (q) bl.quaternion.copy(q);
  const ph = s / st, bo = bob * .07 * sin(ph * 2 * PI * 2), sw = sway * .10 * sin(ph * 2 * PI);
  const B = C.clone().addScaledVector(D, -lead).addScaledVector(side, sw); B.y = gy(B.x, B.z) + h + bo;
  b.root.position.copy(B); // forward (+Z local) = -D, pitched head down
  b.root.quaternion.setFromEuler(new T.Euler(pitch + .035 * bob * sin(ph * 4 * PI + 1), c.a + PI + .10 * sway * sin(ph * 2 * PI), .06 * sway * sin(ph * 2 * PI + .6), 'YXZ'));
  const ts = [], ns = []; const L = side.clone().negate(); // beetle's left (-x local) when facing -D
  // front feet: planted on the ground behind the walker, stepping toward D
  for (const sgn of [-1, 1]) { const [k, f] = stepK(ph + (sgn > 0 ? .5 : 0)), duty = .54, plant = (kk) => { const sk = (kk + .5 * duty - (sgn > 0 ? .5 : 0)) * st, q = P(sk), d = V(sin(q.a), 0, cos(q.a)), sd = V(d.z, 0, -d.x); const w = V(q.x, 0, q.z).addScaledVector(d, -lead - 1.62).addScaledVector(sd, -sgn * 1.02); w.y = gy(w.x, w.z) + .03; return w; };
    let p = plant(k); if (f > duty) { const u = (f - duty) / (1 - duty), q = plant(k + 1); p = p.lerp(q, ss(0, 1, u)); p.y += .42 * sin(PI * u); } ts.push(p); ns.push(up); }
  // mid and hind feet ride the ball: the near side climbs, so a foot climbs in stance and drops back in swing
  const wide = clamp(st / 1.35 * .8, 1, 1.5), fit = (e, m) => Math.asin(clamp((1 + sin(m + (e - m) * wide)) * BALL_R / R - 1, -.8, .9)); // same foot height on a ball of any size
  const onBall = (al, el) => V().addScaledVector(D, -cos(el) * cos(al)).addScaledVector(side, -cos(el) * sin(al)).addScaledVector(up, sin(el));
  const cyc = (off, a0, a1, duty) => { const [, f] = stepK(ph + off); if (f < duty) return [lerp(a0, a1, f / duty), 0]; const u = (f - duty) / (1 - duty); return [lerp(a1, a0, ss(0, 1, u)), sin(PI * u)]; };
  for (const sgn of [-1, 1]) { const [e, l] = cyc(sgn > 0 ? .15 : .65, -.40, .02, .64), n = onBall(sgn * .82, fit(e, -.19)); ts.push(C.clone().addScaledVector(n, R + .05 + .32 * l)); ns.push(n); }
  for (const sgn of [-1, 1]) { const [e, l] = cyc(sgn > 0 ? .62 : .12, .12, .74, .64), n = onBall(sgn * .40, fit(e, .43)); ts.push(C.clone().addScaledVector(n, R + .05 + .38 * l)); ns.push(n); }
  b.feet(ts, ns); b.act({ head: [-.42 + .05 * sin(ph * 4 * PI), .08 * sin(ph * 2 * PI), 0], ant: [.35 + .12 * sin(t * 7), .5, .45], ...act });
  return { C, D, B, side };
}
// straight path helper
export const line = (x, z, a, s0 = 0) => (s) => ({ x: x + sin(a) * (s - s0), z: z + cos(a) * (s - s0), a });
// Walking on open ground along P(s) (body centre), head first
export function walk(b, P, s, { gy = () => 0, h = .74, act = {}, back = false } = {}) {
  const c = P(s), st = 1.5, ph = s / st; b.root.position.set(c.x, gy(c.x, c.z) + h + .04 * sin(ph * 4 * PI), c.z); b.root.rotation.set(.02 * sin(ph * 4 * PI), c.a, .04 * sin(ph * 2 * PI), 'YXZ');
  const ts = b.legs.map((l, n) => { const off = [0, .5, .5, 0, 0, .5][n], duty = .6, [k, f] = stepK(ph + off); const plant = (kk) => { const q = P((kk + .5 * duty - off) * st), w = l.rest.clone().applyAxisAngle(groundN, q.a); w.x += q.x; w.z += q.z; w.y = gy(w.x, w.z) + .03; return w; }; let p = plant(k); if (f > duty) { const u = (f - duty) / (1 - duty); p = p.lerp(plant(k + 1), ss(0, 1, u)); p.y += .38 * sin(PI * u); } return p; });
  b.feet(ts); b.act({ ant: [.3 + .1 * sin(s * 5), .3, .4], ...act });
}
// Standing (and turning) on the ball's crown: yaw = facing, feet step as it turns
export function perch(b, C, yaw, { R = BALL_R, h = .70, act = {}, lean = [0, 0], tilt = 0, dx = 0, dz = 0 } = {}) {
  b.root.position.set(C.x + dx, C.y + R + h, C.z + dz); b.root.rotation.set(lean[0], yaw, lean[1], 'YXZ');
  const ts = [], ns = [], st = .62; b.legs.forEach((l, n) => { const off = [0, .5, .5, 0, 0, .5][n], duty = .6, [k, f] = stepK(yaw / st + off); const plant = (kk) => { const a = (kk + .5 * duty - off) * st, w = l.rest.clone().multiplyScalar(.90); w.y = 0; w.applyAxisAngle(groundN, a); const y = sqrt(Math.max(.1, R * R - Math.min(R * R * .86, w.lengthSq()))); return w.setY(y).normalize(); }; let p = plant(k), lift = 0; if (f > duty) { const u = (f - duty) / (1 - duty); p = p.lerp(plant(k + 1), ss(0, 1, u)).normalize(); lift = .30 * sin(PI * u); } ns.push(p.clone()); ts.push(p.multiplyScalar(R + .05 + lift).add(C)); });
  b.feet(ts, ns); b.act(act);
}

// Stand on any surface point p with normal n, heading f (world). lift = body height above it
export function stand(b, p, n, f, { h = .74, pitch = 0, roll: rl = 0, yaw = 0, act = {}, step = null, k = 1 } = {}) {
  const N = n.clone().normalize(), F = f.clone().addScaledVector(N, -f.dot(N)).normalize(), X = V().crossVectors(N, F), M = new T.Matrix4().makeBasis(X, N, F);
  b.root.scale.setScalar(k); b.root.position.copy(p).addScaledVector(N, h * k); b.root.quaternion.setFromRotationMatrix(M).multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, rl, 'YXZ')));
  b.feet(b.legs.map((l, i) => { const w = p.clone().addScaledVector(X, l.rest.x * k).addScaledVector(F, l.rest.z * k).addScaledVector(N, .03); if (step) w.add(step(l, i, X, N, F) || V()); return w; }), b.legs.map(() => N)); b.act(act);
}
// legs from local offsets (for flying, tumbling, lying on its back)
export function limbs(b, fn) { b.root.updateMatrixWorld(true); b.feet(b.legs.map((l, i) => b.body.localToWorld(fn(l, i)))); }

// eyelid opening 0..1 with irregular quick blinks
export const blink = (t, seed = 0, every = 2.6) => { const k = Math.floor(t / every + seed * .37), h = frac(sin(k * 91.7 + seed * 13.1) * 4371.3), t0 = (k - seed * .37 + .15 + .7 * h) * every, u = (t - t0) / .15; return u > 0 && u < 1 ? 1 - Math.pow(sin(u * PI), .7) : 1; };

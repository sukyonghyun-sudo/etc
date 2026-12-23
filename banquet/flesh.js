// What covers a face, and what is left of one: half masks, grave linen, skulls.
import * as T from 'three';
import { thin } from './lod.js';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
import { paintMat, rr } from './paint.js';
import { GORE } from './people.js';
const G = (x, s) => Math.exp(-(x * x) / (s * s)), ss = T.MathUtils.smoothstep, cl = T.MathUtils.clamp;

// Outlines from the middle of the face (0) to the temple (1), above and below: porcelain, a cat, a sun, and one that hides more of one side.
const HALF = [
  { col: ['#f4efe5', '#d8d0c0'], rim: '#a89d88', rough: .18, tilt: .06, top: [.50, .53, .55, .50, .34, .13], bot: [-.375, -.30, -.36, -.33, -.18, -.02] },
  { col: ['#15131a', '#2c2734'], rim: '#8b8794', rough: .16, tilt: .24, top: [.26, .30, .40, .66, .50, .16], bot: [-.30, -.20, -.25, -.24, -.12, .01] },
  { col: ['#c8922f', '#7a4e14'], rim: '#f0c465', rough: .24, tilt: .04, top: [.60, .56, .53, .48, .36, .14], bot: [-.375, -.27, -.31, -.29, -.17, -.02] },
  { col: ['#9c0a16', '#3c0308'], rim: '#1c0204', rough: .10, tilt: .12, top: [.44, .50, .56, .54, .38, .14], bot: [-.375, -.30, -.52, -.62, -.40, -.06], off: [-.30, -.18, -.17, -.15, -.08, .01] }];
// The ladies wear the same four, cut narrow: only about the eyes, so that what was done to the mouth and the cheeks still shows.
const DOMINO = [
  { top: [.20, .27, .33, .36, .30, .12], bot: [-.10, -.19, -.22, -.19, -.10, 0] }, { top: [.16, .24, .36, .62, .52, .18], bot: [-.08, -.18, -.21, -.16, -.06, .04] },
  { top: [.46, .40, .38, .40, .32, .13], bot: [-.12, -.20, -.23, -.20, -.10, 0] }, { top: [.22, .30, .38, .42, .34, .12], bot: [-.16, -.21, -.30, -.40, -.26, -.04], off: [-.16, -.19, -.20, -.16, -.08, .01] }];
const run = (P, u) => { const n = P.length - 1, x = cl(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
// A half mask moulded on one face, then nailed to it. `c`: 0 white 1 black 2 gold 3 red; `cap`: where a hat brim comes down over it.
export function halfMask(geo, c, gore, cap = 1, lady = 0) {
  const M = lady ? { ...HALF[c], ...DOMINO[c] } : HALF[c], E = geo.eye[0], NA = 96, NY = 66, Y0 = -.74, DY = .022, H = new Float32Array(NA * NY), p = geo.attributes.position.array, id = geo.index.array, at = (i, j) => (i + NA) % NA + cl(j, 0, NY - 1) * NA;
  for (let t = 0; t < id.length; t += 3) { const q = [id[t] * 3, id[t + 1] * 3, id[t + 2] * 3]; if (q.every(k => p[k + 1] < Y0 - .05 || p[k + 1] > .75)) continue; for (let a = 0; a <= 3; a++) for (let b = 0; a + b <= 3; b++) { const w = [a / 3, b / 3, 1 - (a + b) / 3], [x, y, z] = [0, 1, 2].map(k => q.reduce((v, i, n) => v + w[n] * p[i + k], 0)), j = Math.round((y - Y0) / DY), h = Math.hypot(x, z); if (j < 0 || j >= NY) continue; const k = at(Math.round(Math.atan2(x, z) / 6.2832 * NA), j); if (h > H[k]) H[k] = h; } }
  for (let n = 0; n < 12; n++) for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) if (!H[at(i, j)]) { let v = 0, k = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const h = H[at(i + a, j + b)]; if (h) { v += h; k++; } } if (k) H[at(i, j)] = v / k; }
  let R = H.map(v => v + .034), Q = new Float32Array(R.length); const soft = (n, lo) => { for (let k = 0; k < n; k++) { for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { const v = .25 * (R[at(i + 1, j)] + R[at(i - 1, j)] + R[at(i, j - 1)] + R[at(i, j + 1)]); Q[at(i, j)] = Math.max(lo, 0) ? Math.max(H[at(i, j)] + lo, v) : v; } [R, Q] = [Q, R]; } }; soft(11, .030); soft(2, .024);
  const rad = (a, y) => { const u = (a / 6.2832 + 2) % 1 * NA, v = cl((y - Y0) / DY, 0, NY - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; return (R[at(i, j)] * (1 - f) + R[at(i + 1, j)] * f) * (1 - g) + (R[at(i, j + 1)] * (1 - f) + R[at(i + 1, j + 1)] * f) * g; }, on = (a, y, d = 0) => { const r = rad(a, y) + d; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  const A = 1.34, NU = 60, NV = 22, top = s => Math.min(cap, run(M.top, Math.abs(s)) + (c == 2 ? .035 * Math.abs(Math.cos(s * 17)) * (1 - Math.abs(s)) : 0)), bot = s => run(s < 0 && M.off ? M.off : M.bot, Math.abs(s)) - (c == 2 ? .022 * Math.abs(Math.sin(s * 15)) * (1 - Math.abs(s)) : 0);
  const P = [], K = [], I = [], L = [], add = (q, part, e) => { P.push(...q); K.push(part, e); return P.length / 3 - 1; };
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const s = i / NU * 2 - 1, a = s * A, b = bot(s), h = top(s) - b, v = j / NV, e = Math.min(Math.min(v, 1 - v) * h, (1 - Math.abs(s)) * .9); add(on(a, b + v * h, .010 * ss(e, 0, .06)), 0, e); if (i < NU && j < NV) { const n = j * (NU + 1) + i; I.push(n, n + 1, n + NU + 1, n + 1, n + NU + 2, n + NU + 1); if (!(i % 3) && !(j % 2)) { const g = n + 3, w = n + 2 * (NU + 1); L.push(n, g, w, g, w + 3, w); } } }
  // A turned edge all the way round, and one round each eye.
  const tube = (C, n, r, part) => { const g = new T.TubeGeometry(new T.CatmullRomCurve3(C.map(q => new T.Vector3(...q)), true, 'centripetal'), n, r, 5, true), o = P.length / 3, q = g.attributes.position; for (let i = 0; i < q.count; i++) add([q.getX(i), q.getY(i), q.getZ(i)], part, 1); for (const i of g.index.array) I.push(i + o); };
  { const C = []; for (let i = 0; i <= 44; i++) { const s = i / 22 - 1; C.push(on(s * A, top(s), .004)); } for (let i = 43; i > 0; i--) { const s = i / 22 - 1; C.push(on(s * A, bot(s), .004)); } tube(C, 132, .0125, 1); }
  const RX = .150, RY = .092; for (const s of [-1, 1]) { const C = [], q = s * M.tilt; for (let k = 0; k < 20; k++) { const t = k / 20 * 6.2832, u = RX * Math.cos(t), v = RY * Math.sin(t), x = s * E + u * Math.cos(q) - v * Math.sin(q), y = .004 + u * Math.sin(q) + v * Math.cos(q); let a = .35 * s; for (let n = 0; n < 6; n++) a = Math.asin(cl(x / rad(a, y), -1, 1)); C.push(on(a, y, .010)); } tube(C, 44, .0095, 1); }
  // Five nails, and the ribbon it came with.
  const nail = [[-.80, .5], [.80, .5], [-.46, .10], [.46, .10], [0, .90]].map(([s, v]) => on(s * A, bot(s) + v * (top(s) - bot(s)), .016)); for (const q of nail) { const g = new T.SphereGeometry(.026, 8, 6).scale(1, 1, .7), n = Math.atan2(q[0], q[2]), o = P.length / 3, w = g.rotateY(n).attributes.position; for (let i = 0; i < w.count; i++) add([w.getX(i) + q[0], w.getY(i) + q[1], w.getZ(i) + q[2]], 2, 1); for (const i of g.index.array) I.push(i + o); }
  { const n = 26, o = P.length / 3; for (let i = 0; i <= n; i++) { const a = A - .03 + i / n * (6.2832 - 2 * A + .06), y = .055 + .05 * Math.sin(i / n * 3.1416), d = .012 + .050 * Math.sqrt(Math.max(0, Math.sin(i / n * 3.1416))); add(on(a, y - .028, d), 3, 1); add(on(a, y + .028, d), 3, 1); if (i < n) { const k = o + i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); L.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(K, 2)); g.setIndex(I); g.computeVertexNormals();
  const f = v => v.toFixed(3), body = `{float ax=abs(vO.x),x=vO.x,y=vO.y,P=floor(vK.x+.5),ed=vK.y;vec3 c;float eye=1.;
    if(P<.5){float sg=x<0.?-1.:1.,q=sg*${f(M.tilt)};vec2 e=vec2(x-sg*${f(E)},y-.004);e=vec2(e.x*cos(q)+e.y*sin(q),e.y*cos(q)-e.x*sin(q));eye=(length(e/vec2(${f(RX)},${f(RY)}))-1.)*${f(RY)};diffuseColor.a=clamp(eye/max(fwidth(eye),1e-5)+.5,0.,1.);if(diffuseColor.a<.02)discard;
      c=mix(uCa,uCb,smoothstep(.45,.8,b2.g));oR=uRo*(.8+.5*b1.r);
      ${[`float k=smoothstep(.007,.0,abs(x*.8+y*.5-.16+.10*sin(y*11.)+.05*sin(x*23.+y*17.)))+smoothstep(.006,.0,abs(y*.9-x*.55-.22+.07*sin(x*13.)))*step(.05,x)+smoothstep(.006,.0,abs(x+.42+.06*sin(y*14.)));k=min(k,1.);vec2 v=vec2(x,y)*26.;float cq=smoothstep(.035,.0,abs(b2.r-.5))*.35;c*=1.-.45*cq;c=mix(c,vec3(.03,.024,.02),k*.9);hgt-=.0012*k;`,
        `float w=abs(fract((ax*1.2+y*.7)*7.)-.5);c+=vec3(.05,.045,.06)*smoothstep(.09,.02,w);oR=mix(oR,.45,smoothstep(.09,.02,w));`,
        `float ry=atan(y-.02,ax-.02);float w=.5+.5*sin(ry*30.);c*=.55+.62*w;hgt+=.0016*w;oM=1.;`,
        `float k=smoothstep(.006,.0,abs(x*.9-y*.35-.30+.06*sin(y*15.)+.03*sin(y*41.)))*step(-.5,y);c=mix(c,vec3(.02,.0,.002),k);hgt-=.0010*k;c+=vec3(.10,.004,.006)*smoothstep(.25,.6,y);`][c]}
      for(int i=0;i<5;i++){vec3 n=uN[i];float dx=abs(x-n.x-.010*sin(y*23.+float(i)*2.)),d=n.y-y;float s=smoothstep(.020,.008,dx)*smoothstep(-.005,.02,d)*smoothstep(.16+.12*fract(n.x*7.+.3),.04,d)*step(abs(vO.z-n.z),.35);s=max(s,smoothstep(.050,.026,length(vO-n)));c=mix(c,vec3(.13,.004,.008),s*.9);oR=mix(oR,.18,s);oM*=1.-s;}
      c=mix(c,vec3(.14,.004,.008),smoothstep(.055,.0,eye)*step(y,.0)*.55);c*=.55+.45*smoothstep(.0,.035,ed);c*=1.-uBm*.55*smoothstep(.02,.36,y);c*=.62+.38*smoothstep(.0,.05,eye);}
    else if(P<1.5){c=uCr*(.7+.5*b1.r);oR=.30;oM=${c == 2 ? '1.' : c == 1 ? '.7' : '0.'};}
    else if(P<2.5){c=mix(vec3(.05,.045,.05),vec3(.16,.02,.012),smoothstep(.4,.7,b1.r));oR=.38;oM=.6;}
    else{c=vec3(.016,.013,.017);oR=.40;}
    if(!gl_FrontFacing&&P<.5){c=vec3(.10,.07,.045);oM=0.;oR=.9;}diffuseColor.rgb=c;if(P<2.5){${GORE}}}`;
  const m = new T.Mesh(g, paintMat({ color: '#ffffff', s: 2.6, streak: .1, fleck: 0, rough: M.rough, relief: .10, side: T.DoubleSide, alphaToCoverage: true, uni: { uGore: gore, uRo: { value: M.rough }, uBm: { value: cap < 1 ? 1 : 0 }, uCa: { value: new T.Color(M.col[0]) }, uCb: { value: new T.Color(M.col[1]) }, uCr: { value: new T.Color(M.rim) }, uN: { value: nail.map(q => new T.Vector3(...q)) } }, vhead: 'attribute vec2 aK;varying vec2 vK;', vert: 'vK=aK;', head: 'varying vec2 vK;uniform float uGore,uRo,uBm;uniform vec3 uCa,uCb,uCr,uN[5];', body }));
  m.castShadow = m.receiveShadow = true; thin(m, new T.BufferAttribute(new Uint16Array(L), 1)); return m;
}

// A human skull with its hollows baked into vertex colours, cheap enough to stack by the hundred.
export function skullGeo(n = 40, h = 30) {
  let g = new T.SphereGeometry(1, n, h, -Math.PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3), v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const { x, y, z } = v.fromBufferAttribute(p, i), ax = Math.abs(x), f = ss(z, 0, .5); let X = x * .76, Y = y * (y > 0 ? .86 : .98), Z = z * .95;
    if (y < -.1) { X *= 1 - .36 * ss(-y, .1, .75); if (z < 0) Z *= 1 - .6 * ss(-y, .15, .7); }
    const sock = f * G(ax - .34, .17) * G(y - .0, .17), nose = f * G(x, .1) * G(y + .3, .12), tb = f * ss(.5 - ax, 0, .1) * ss(.17 - Math.abs(y + .62), 0, .05);
    Z += -.26 * sock - .24 * nose + f * (.11 * G(ax - .5, .13) * G(y + .24, .1) + .1 * G(y - .25, .08) * G(ax - .3, .26) + .12 * G(y + .62, .2) * G(x, .34));
    let k = 1 - .97 * Math.min(1, sock * 1.7 + nose * 1.6); k *= 1 - .5 * f * G(ax - .45, .1) * G(y + .48, .12); if (tb > .4) k *= (Math.cos(x * 44) > -.35 ? 1 : .2) * (Math.abs(y + .62) < .03 ? .1 : 1); k *= .75 + .25 * ss(y, -1, .4);
    c.set([k, k * .94, k * .84], i * 3); p.setXYZ(i, X, Y, Z);
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals();
  // Hollows and teeth as real pieces, so the face reads from across the hall.
  const far = n < 10, lo = n < 20, L = [g], put = (q, k) => { q.setAttribute('color', new T.BufferAttribute(new Float32Array(q.attributes.position.count * 3).fill(k), 3)); L.push(q); };
  for (const s of [-1, 1]) { put(new T.SphereGeometry(1, far ? 5 : lo ? 7 : 12, far ? 3 : lo ? 4 : 8).scale(.215, .2, .13).rotateZ(s * -.25).rotateY(s * .3).translate(s * .31, 0, .74), .012); if (!far) put(new T.SphereGeometry(1, lo ? 4 : 6, lo ? 3 : 5).scale(.055, .13, .07).rotateZ(s * .35).translate(s * .06, -.32, .85), .012); }
  put(new T.SphereGeometry(1, far ? 5 : lo ? 7 : 10, far ? 3 : lo ? 4 : 6).scale(.31, .13, .16).translate(0, -.63, .7), .03); const nt = far ? 0 : lo ? 5 : 7; for (let i = 0; i < nt; i++) { const a = (i - (nt - 1) / 2) * (lo ? .36 : .28); for (const u of lo ? [0] : [-1, 1]) put(lo ? new T.PlaneGeometry(.085, .17) : new T.BoxGeometry(.062, .1, .05).translate(Math.sin(a) * .33, -.63 + u * .058, (lo ? .6 : .56) + Math.cos(a) * .31), .85); }
  return mergeGeometries(L);
}

// Grave linen drawn over a whole head and corded at the throat. Taut over brow, nose and cheekbones, creased in the hollows,
// and sucked into the mouth with every breath. Worn through over one eye.
export function shroud(geo, gore) {
  const EX = geo.eye[0].toFixed(3);   const NU = 112, UP = 20, LO = 58, NV = UP + LO, CY = .1, CZ = -.02, BOT = -1.62, H = new Float32Array(NU * NV).fill(-1), at = (i, j) => (i + NU) % NU + j * NU, p = geo.attributes.position, uv = geo.attributes.uv, id = geo.index;
  // The head seen from inside: how far out the skin lies in each direction (above CY) or at each height (below).
  const hit = (x, y, z) => { z -= CZ; const h = Math.hypot(x, z), up = y > CY, r = up ? Math.hypot(h, y - CY) : h, j = up ? (1 - Math.atan2(y - CY, h) / 1.5708) * UP : UP + (CY - y) / (CY - BOT) * LO, k = at(Math.round((Math.atan2(x, z) / 6.2832 + 1) * NU) % NU, Math.min(NV - 1, Math.max(0, Math.round(j)))); if (r > H[k]) H[k] = r; };
  for (let t = 0; t < id.count; t += 3) { const q = [0, 1, 2].map(k => id.getX(t + k)); if (q.some(i => uv.getX(i) < .03 && uv.getY(i) < .03) || q.every(i => p.getY(i) < -1.45)) continue; for (let a = 0; a <= 6; a++) for (let b = 0; a + b <= 6; b++) { const w = [a / 6, b / 6, 1 - (a + b) / 6]; hit(...[0, 1, 2].map(c => q.reduce((v, i, n) => v + w[n] * p.array[i * 3 + c], 0))); } }
  for (let n = 0; n < 40; n++) for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) if (H[at(i, j)] < 0) { let v = 0, c = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (j + b >= 0 && j + b < NV && H[at(i + a, j + b)] > 0) { v += H[at(i + a, j + b)]; c++; } if (c) H[at(i, j)] = v / c; }
  // Skin under a taut sheet: relax toward the neighbours, never pass inside the head.
  const yo = j => CY - (j - UP) / LO * (CY - BOT), TIE = -1.20; let r = H.map(v => v + .022), q = new Float32Array(r.length); for (let n = 0; n < 26; n++) { for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const k = at(i, j), u = r[at(i, Math.max(0, j - 1))], d = r[at(i, Math.min(NV - 1, j + 1))]; q[k] = Math.max(H[k] + .022, .25 * (r[at(i + 1, j)] + r[at(i - 1, j)] + u + d)); if (j > UP && yo(j) < TIE + .05) q[k] = Math.max(H[k] + .022, Math.min(q[k], .47)); } [r, q] = [q, r]; }
  const P = [], C = [], M = [], I = []; for (let j = 0; j < NV; j++) for (let i = 0; i <= NU; i++) {
    const k = at(i, j), a = i / NU * 6.2832, up = j < UP, ph = up ? (1 - j / UP) * 1.5708 : 0, y0 = up ? CY : yo(j), f = Math.max(0, Math.cos(a)); let R = r[k]; const drop = Math.max(0, TIE - y0), fold = Math.sin(a * 13 + 2 * Math.sin(a * 3)) * .6 + Math.sin(a * 29 + 1.3) * .4;
    const x = Math.sin(a) * R, m = up || f < .3 ? 0 : Math.exp(-(x * x) / .032 - (y0 + .60) ** 2 / .012); R -= .13 * m; R += fold * (.034 * Math.exp(-((y0 - TIE) ** 2) / .05) * (up ? 0 : 1) + .10 * drop) + drop * .42 - .03 * Math.exp(-((y0 - TIE) ** 2) / .0012);
    const c = Math.cos(ph), Y = y0 + Math.sin(ph) * R + (up ? 0 : -drop * .1 * Math.sin(a * 5)); P.push(Math.sin(a) * c * R, Y, Math.cos(a) * c * R + CZ); C.push(Math.min(1, Math.max(0, (r[k] - H[k] - .022) / .05))); M.push(m); if (j < NV - 1 && i < NU) { const n = i + j * (NU + 1); I.push(n, n + NU + 1, n + 1, n + 1, n + NU + 1, n + NU + 2); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 1)); g.setAttribute('aM', new T.Float32BufferAttribute(M, 1)); g.setIndex(I); g.computeVertexNormals();
  { const n = g.attributes.normal; for (let j = 0; j < NV; j++) { const a = j * (NU + 1), b = a + NU, v = [0, 1, 2].map(c => n.array[a * 3 + c] + n.array[b * 3 + c]), l = Math.hypot(...v) || 1; n.setXYZ(a, v[0] / l, v[1] / l, v[2] / l); n.setXYZ(b, v[0] / l, v[1] / l, v[2] / l); } } // no seam at the back
  const uB = { value: 0 }, m = new T.Mesh(g, paintMat({ color: '#ffffff', s: 3, streak: .2, fleck: 0, rough: .9, sheen: .12, relief: .03, side: T.DoubleSide, uni: { uB, uGore: gore }, vhead: 'attribute float aC,aM;uniform float uB;varying float vC,vM;', vert: 'vC=aC;vM=aM;transformed.z-=aM*uB*.085;', head: 'varying float vC,vM;uniform float uB,uGore;', body: `{
    vec2 e=vec2(vO.x-${EX},vO.y-.004);float ho=length(e/vec2(.128,.074))-1.+.55*(b1.r-.5)+.25*(b2.g-.5);if(vO.z>.3&&ho<0.)discard;
    float an=atan(vO.x,vO.z),fr=step(.0,vO.z);vec3 c=mix(vec3(.40,.365,.295),vec3(.225,.190,.140),smoothstep(.38,.72,b2.g+.25*(b1.r-.5)))*(.86+.28*b1.g);
    float wx=sin(an*240.),wy=sin(vO.y*250.),wv=.5+.5*wx*wy,nr=smoothstep(.020,.005,fwidth(vO.y));c*=mix(1.,.66+.46*wv,nr);
    float cr=pow(.5+.5*sin(an*9.+vO.y*15.+5.*b2.r),7.)+.8*pow(.5+.5*sin(an*17.-vO.y*11.+6.*b1.r),9.);cr*=.35+.65*vC;c*=1.-.40*cr*smoothstep(.9,.2,vO.y+.2);hgt=.0004*sin(an*37.+4.*b2.r)*smoothstep(-.75,-1.15,vO.y);
    float tie=smoothstep(.036,.022,abs(vO.y+1.19+.014*sin(vO.x*9.)));c=mix(c,vec3(.10,.072,.045)*(.55+.6*pow(.5+.5*sin(vO.x*70.+vO.y*110.),2.)),tie);c*=1.-.45*smoothstep(.10,.03,abs(vO.y+1.19))*(1.-tie);
    c*=1.-.35*smoothstep(.55,.0,ho)*step(.3,vO.z);c=mix(c,vec3(.10,.018,.014),smoothstep(.40,.02,ho+.3*(b1.r-.5))*step(.3,vO.z)*.85);
    // Coarse thread standing out of the weave, a crooked seam sewn by hand, and the eye he sewed shut.
    float s1=sin(vO.y*92.+3.*b1.r)*sin(an*31.+6.*b2.r),s2=sin(an*84.+3.*b1.g)*sin(vO.y*23.+6.*b2.g);c*=1.+.22*smoothstep(.45,.95,s1)+.20*smoothstep(.45,.95,s2)-.20*smoothstep(-.4,-.95,s1)-.16*smoothstep(-.4,-.95,s2);
    if(vO.z>.05){float px=-.105+.035*sin(vO.y*5.+1.)+.012*sin(vO.y*17.),d=vO.x-px,ad=abs(d),on=smoothstep(-1.12,-1.04,vO.y),k=floor(vO.y/.105),q=vO.y/.105-k-.5+d*(3.4+1.6*sin(k*7.3))+.16*sin(k*3.1),L=.052+.014*sin(k*5.7);
      c*=1.-on*(.62*smoothstep(.022,.002,ad)+.30*smoothstep(.10,.02,ad));hgt-=.0016*on*smoothstep(.03,.0,ad);
      float th=on*smoothstep(.20,.10,abs(q))*smoothstep(L+.006,L-.004,ad);vec2 x=vec2(vO.x+${EX}+.008,vO.y+.02);float X=min(abs(x.x*.8+x.y+.01*sin(x.x*40.)),abs(x.x*.9-x.y))*.74,R=max(abs(x.x),abs(x.y));
      c*=1.-.55*smoothstep(.19,.02,length(x*vec2(.8,1.3)));float ex=smoothstep(.0145,.0085,X)*smoothstep(.118,.108,R);ex=max(ex,smoothstep(.0145,.0085,abs(x.x-.02))*smoothstep(.085,.075,abs(x.y+.01)));th=max(th,ex);
      c=mix(c,vec3(.022,.016,.013)*(1.+1.4*pow(.5+.5*sin((vO.x+vO.y)*330.),2.)),th);hgt+=.0022*th;}
    float w=smoothstep(.02,.45,vM);c=mix(c,vec3(.030,.010,.009),smoothstep(.12,.80,vM)*.96);oR=mix(.90,.42,w);
    float dr=fr*smoothstep(.20,.05,abs(vO.x-.05+.05*sin(vO.y*7.))+.16*(b1.r-.5))*smoothstep(-1.28,-.80,vO.y)*step(vO.y,-.60);float bl=max(dr,smoothstep(.735,.765,b2.g+.20*(b1.r-.5)+.09*uGore)*smoothstep(.22,.40,length(vec2(vO.x,vO.y+.28))));c=mix(c,vec3(.125,.012,.010)*(.6+.7*b1.r),bl*.92);oR=mix(oR,.46,bl);diffuseColor.rgb=c;}` })); m.castShadow = true; m.breath = uB;
  return m;
}

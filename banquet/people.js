// Twenty-two people out of one packed file: faces whose skin moves, eyes that turn, hands that close, hair, tailcoats and gowns, all hung on two shared skeletons.
import * as T from 'three';
import { paintMat, U as PU } from './paint.js';
import { thin } from './lod.js';

const ss = T.MathUtils.smoothstep, cl = T.MathUtils.clamp, V = (a = [0, 0, 0]) => new T.Vector3(...a), rnd = (a, b) => a + (b - a) * Math.random();
const SKINS = { om: 'old_caucasian_male', mm: 'middleage_caucasian_male', of: 'old_caucasian_female', mf: 'middleage_caucasian_female', yf: 'young_caucasian_female' }, SK = {}, MEMO = {}, TY = { uint8: Uint8Array, int8: Int8Array, uint16: Uint16Array };
let RAW, OFF, K, TAB, HA, HL, NC; export const MINE = {};
const unzip = async b => { try { if (self.DecompressionStream) return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); } catch { } const { gunzipSync } = await import('./vendor/libs/fflate.module.js'); return gunzipSync(new Uint8Array(b)).slice().buffer; };
export async function loadPeople(TL) {
  const pic = (n, c) => TL.loadAsync(`./models/${n}.webp`).then(t => { t.flipY = false; t.colorSpace = c; t.anisotropy = 4; return t; }), get = n => fetch(T.DefaultLoadingManager.resolveURL('./models/' + n)).then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); });
  const [b, a, l, , , ...s] = await Promise.all([get('folk.bin').then(unzip), pic('hair_a', T.NoColorSpace), pic('hair_l', T.NoColorSpace), pic('hand', T.SRGBColorSpace).then(t => MINE.skin = t), pic('hand_h', T.NoColorSpace).then(t => MINE.high = t), ...Object.keys(SKINS).map(k => pic('skin_' + k, T.SRGBColorSpace))]);
  RAW = b; HA = a; HL = l; Object.values(SKINS).forEach((k, i) => { SK[k] = s[i]; }); const n = new Uint32Array(b, 0, 1)[0]; K = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); OFF = 4 + n; NC = K.nf + K.nt + K.ng; TAB = table(); return { joints: K.joints, palms: { man: K.gripm, lady: K.gripl } };
}
export const folk = i => K.folk[i], grips = (lady, right) => K[lady ? 'gripl' : 'gripm'][right ? 'R' : 'L'];
// Neighbouring numbers are alike, so most of the file is differences: low bytes first, then high bytes.
function arr(k, keep) {
  if (MEMO[k]) return MEMO[k]; const e = K.arr[k], n = e.n * e.c, o = OFF + e.o; let v;
  if (e.d) { const b = new Uint8Array(RAW, o, n * 2); v = new Uint16Array(n); for (let c = 0, i = 0; c < e.c; c++) for (let j = 0, p = 0; j < e.n; j++, i++) { const z = b[i] | b[n + i] << 8; p = (p + ((z >> 1) ^ -(z & 1))) & 65535; v[j * e.c + c] = p; } } else v = new TY[e.t](RAW, o, n);
  if (e.q) { const [lo, hi] = e.q, f = new Float32Array(n), k = (hi - lo) / 65535; for (let i = 0; i < n; i++) f[i] = lo + v[i] * k; v = f; }
  return keep ? MEMO[k] = v : v;
}
// Every movable feature of every face, and three ways to hold a hand, as rows of one picture that the vertex shader reads.
function table() {
  const W = 2048, H = 60, D = new Uint16Array(W * H * 4), hf = T.DataUtils.toHalfFloat, put = (y, c, a, o, s) => { const k = ((y + (c >> 11)) * W + (c & 2047)) * 4; for (let j = 0; j < 3; j++) D[k + j] = hf(a[o + j] * s); }, t = arr('tab');
  for (let u = 0; u < 16; u++) for (let c = 0; c < NC; c++) put(u * 3, c, t, (u * NC + c) * 3, K.es[u] / 127);
  ['m', 'l'].forEach((s, i) => { const p = arr('p' + s); for (let u = 0; u < 3; u++) for (let c = 0; c < K.nh; c++) put(48 + i * 6 + u * 2, c, p, (u * K.nh + c) * 3, K['hs' + s][u] / 127); });
  const x = new T.DataTexture(D, W, H, T.RGBAFormat, T.HalfFloatType); x.needsUpdate = true; return x;
}
// Normals gathered over points; `m` says which point a corner belongs to.
const shade = (P, L, n = P.length / 3) => { const N = new Float32Array(n * 3); for (const [t, m, own] of L) for (let i = 0; i < t.length; i += 3) { const q = [t[i], t[i + 1], t[i + 2]], k = m ? q.map(j => m[j]) : q, [a, b, c] = (own ? q : k).map(j => j * 3), ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const j of k) { N[j * 3] += x; N[j * 3 + 1] += y; N[j * 3 + 2] += z; } } for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; };
const geo = (A, I) => { const g = new T.BufferGeometry(); for (const k in A) { const [a, n, u] = A[k]; g.setAttribute(k, new T.BufferAttribute(a, n, !!u)); } g.setIndex(new T.BufferAttribute(I, 1)); return g; }, cat = (...L) => { const r = new Uint16Array(L.reduce((n, [a]) => n + a.length, 0)); let o = 0; for (const [a, d] of L) for (const v of a) r[o++] = v + d; return r; };
const LIGHT = new WeakMap(), light = (g, a) => { LIGHT.set(g, new T.BufferAttribute(a, 1)); return g; }; export const lighter = g => LIGHT.get(g);

const RING = [0, .10, .20, .30, .39, .47, .56, .70, .95, 1.3, 1.75], SEG = 18;
// Skin with everything that sits in it: teeth, tongue, two eyeballs and the threads. `aV`: which column of the picture moves this point, and what it is (0 face 1 mouth 2 eye 3 thread 4 hands and arms).
const headAt = i => { const f = K.folk[i], P = new Float32Array((NC + K.nh) * 3); P.set(arr('f' + i)); P.set(arr(f.sex == 'lady' ? 'hl' : 'hm', 1), NC * 3); return P; };
function skinGeometry(i) {
  const f = K.folk[i], L = f.bare ? 'B' : 'A', P0 = headAt(i), v = arr('v' + L, 1), uv = arr('uv' + L, 1), tl = arr('t' + L, 1), tm = arr('tT', 1), can = arr('can', 1), si = arr('si', 1), sw = arr('sw', 1), ao = arr(f.sex == 'lady' ? 'aol' : 'aom', 1), mc = arr('mc', 1), NF = K.nf, NM = NC - NF, nS = v.length;
  const N0 = shade(P0, [[tl, v], [tm.map(x => x + NF)]]), eyes = f.kind == 'hollow' ? [] : [f.eL, f.eR], nE = eyes.length * (1 + (RING.length - 1) * SEG), q = f.q ? arr('q' + i) : [], qc = f.q ? arr('qc' + i) : [], qt = f.q ? arr('qt' + i) : [], n = nS + NM + nE + q.length / 3;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Int16Array(n * 4), A = new Uint16Array(n * 2), I = new Uint8Array(n * 4), W = new Uint8Array(n * 4); let k = 0;
  const put = (p, o, m, r, u, c, a, col, kind) => { for (let j = 0; j < 3; j++) { P[k * 3 + j] = p[o + j]; N[k * 3 + j] = m[r + j]; C[k * 4 + j] = Math.round(cl(c[j] / 4, -1, 1) * 32767); } C[k * 4 + 3] = a * 32767; if (u) { U[k * 2] = u[0]; U[k * 2 + 1] = u[1]; } A[k * 2] = col; A[k * 2 + 1] = kind; if (kind == 2 || kind == 3) { I[k * 4] = 3; W[k * 4] = 255; } else for (let j = 0; j < 4; j++) { I[k * 4 + j] = si[col * 4 + j]; W[k * 4 + j] = sw[col * 4 + j]; } k++; };
  for (let j = 0; j < nS; j++) { const c = v[j]; put(P0, c * 3, N0, c * 3, [uv[j * 2], uv[j * 2 + 1]], c < NF ? [can[c * 3], can[c * 3 + 1], can[c * 3 + 2]] : [0, -3.9, 0], ao[c] / 255, c, c < NF ? 0 : 4); }
  for (let j = 0; j < NM; j++) { const c = NF + j; put(P0, c * 3, N0, c * 3, null, [mc[j * 3] / 255, mc[j * 3 + 1] / 255, mc[j * 3 + 2] / 255], .10 + .80 * ss(can[c * 3 + 2], .38, .80), c, 1); }
  const te = [], tf = []; for (const e of eyes) {
    const o = k, d = (r, a) => [Math.sin(r) * Math.cos(a), Math.sin(r) * Math.sin(a), Math.cos(r)], add = D => put(D.map((x, j) => e[j] + x * f.er), 0, D, 0, null, D, (.30 + .70 * (1 - ss(D[1], .08, .62))) * (1 - .45 * ss(-D[1], .22, .7)) * (1 - .40 * ss(Math.abs(D[0]), .35, .8)), 65535, 2); add([0, 0, 1]);
    for (const r of RING.slice(1)) for (let s = 0; s < SEG; s++) add(d(r, s / SEG * 6.2832)); const at = (r, s) => r ? o + 1 + (r - 1) * SEG + s % SEG : o;
    for (let s = 0; s < SEG; s++) { te.push(o, at(1, s), at(1, s + 1)); for (let r = 1; r < RING.length - 1; r++) te.push(at(r, s), at(r + 1, s), at(r, s + 1), at(r, s + 1), at(r + 1, s), at(r + 1, s + 1)); }
    for (let s = 0; s < SEG; s += 3) { tf.push(o, at(5, s), at(5, s + 3)); for (const [r, u] of [[5, 8], [8, 10]]) tf.push(at(r, s), at(u, s), at(r, s + 3), at(r, s + 3), at(u, s), at(u, s + 3)); }
  }
  const oQ = k; { const M = q.length ? shade(q, [[qt]]) : q; for (let j = 0; j < qc.length; j++) put(q, j * 3, M, j * 3, null, [0, 0, 0], 1, qc[j], 3); }
  return light(geo({ position: [P, 3], normal: [N, 3], uv: [U, 2], aC: [C, 4, 1], aV: [A, 2], skinIndex: [I, 4], skinWeight: [W, 4, 1] }, cat([tl, 0], [tm, nS], [te, 0], [qt, oQ])), cat([arr('l' + L, 1), 0], [tf, 0]));
}
// The player's own hand, twice as fine as anybody's, closed on a ring ('lamp'), closed on a hilt ('knife') or open ('claw'). x runs to the knuckles, y to the little finger, z out of the back. `arm` points at the elbow; `at` and `ax` are what the fingers hold.
export function ownHand(how) {
  const P = arr('H' + how), v = arr('Hv', 1), t = arr('Ht', 1), ao = arr('Ha' + how), n = v.length, Q = shade(P, [[t, v]]), A = new Float32Array(n * 3), N = new Float32Array(n * 3), O = new Uint8Array(n * 4); for (let j = 0; j < n; j++) { for (let c = 0; c < 3; c++) { A[j * 3 + c] = P[v[j] * 3 + c]; N[j * 3 + c] = Q[v[j] * 3 + c]; } O[j * 4] = ao[v[j]]; }
  return { geo: geo({ position: [A, 3], normal: [N, 3], uv: [arr('Hu', 1), 2], aO: [O, 4, 1] }, t), ...K.mine[how] };
}
// Everything that grows on a head. The strands of brows, lashes and beard remember the skin they are rooted in.
function hairGeometry(i, only) {
  const a = k => arr('g' + k + i), P = a(''), n0 = a('n'), d0 = a('d'), c = a('c'), w = a('w'), p = a('p'), n = P.length / 3, N = new Int8Array(n * 4), D = new Int8Array(n * 4), A = new Uint16Array(n * 2), I = new Uint8Array(n * 4), W = new Uint8Array(n * 4); for (let j = 0; j < n; j++) { N.set([n0[j * 3], n0[j * 3 + 1], n0[j * 3 + 2]], j * 4); D.set([d0[j * 3], d0[j * 3 + 1], d0[j * 3 + 2]], j * 4); A[j * 2] = c[j]; A[j * 2 + 1] = p[j]; I[j * 4] = 3; I[j * 4 + 1] = 2; W[j * 4] = w[j]; W[j * 4 + 1] = 255 - w[j]; }
  let t = a('t'), l = K.arr['gl' + i] ? a('l') : t; if (only != null) { const pick = T => { const r = []; for (let j = 0; j < T.length; j += 3) if (only.includes(p[T[j]])) r.push(T[j], T[j + 1], T[j + 2]); return new Uint16Array(r); }; t = pick(t); l = pick(l); }
  return light(geo({ position: [P, 3], normal: [N, 4, 1], aT: [D, 4, 1], uv: [a('u'), 2], aV: [A, 2], skinIndex: [I, 4], skinWeight: [W, 4, 1] }, t), l);
}
function suitGeometry(i) {
  const P = arr('s' + i), key = arr('sk', 1), t = arr('st', 1), n = P.length / 3, q = shade(P, [[t, key, 1]], Math.max(...key) + 1), N = new Float32Array(n * 3), A = new Uint8Array(n * 4), sp = arr('sp', 1), ao = arr('sao', 1); for (let j = 0; j < n; j++) { for (let c = 0; c < 3; c++) N[j * 3 + c] = q[key[j] * 3 + c]; A[j * 4] = sp[j]; A[j * 4 + 1] = ao[j]; }
  return light(geo({ position: [P, 3], normal: [N, 3], uv: [arr('su', 1), 2], aV: [A, 4], skinIndex: [arr('ssi', 1), 4], skinWeight: [arr('ssw', 1), 4, 1] }, t), arr('sl', 1));
}
function gownGeometry(i) {
  const a = k => arr('w' + k + i), P = a(''), n0 = a('n'), p = a('p'), ao = a('a'), n = P.length / 3, N = new Int8Array(n * 4), A = new Uint8Array(n * 4); for (let j = 0; j < n; j++) { N.set([n0[j * 3], n0[j * 3 + 1], n0[j * 3 + 2]], j * 4); A[j * 4] = p[j]; A[j * 4 + 1] = ao[j]; }
  return light(geo({ position: [P, 3], normal: [N, 4, 1], uv: [a('u'), 2], aV: [A, 4], skinIndex: [a('i'), 4], skinWeight: [a('w'), 4, 1] }, a('t')), a('l'));
}
// The bare head in head units (origin between the eyes, crown +1, chin -1): what masks and grave linen are moulded on.
export function headForm(i) {
  const f = K.folk[i], P = headAt(i).slice(0, K.nf * 3), v = arr('vA', 1), t = [], tl = arr('tA', 1); for (let j = 0; j < P.length; j++) P[j] = (P[j] - f.org[j % 3]) / f.S; for (let j = 0; j < tl.length; j += 3) { const q = [v[tl[j]], v[tl[j + 1]], v[tl[j + 2]]]; if (q.every(c => c < K.nf)) t.push(...q); }
  const g = new T.BufferGeometry(), I = new Uint16Array(t); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(shade(P, [[I]]), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(K.nf * 2).fill(1), 2)); g.setIndex(new T.BufferAttribute(I, 1)); g.eye = [(f.eL[0] - f.eR[0]) / 2 / f.S, f.er / f.S]; return g;
}

// The skin of a neck: how far out it lies in any direction at any height, and where the middle is. The front of a coat: how far out the cloth lies at (x, y).
export function throat(i) {
  const P = headAt(i), n = 48, y0 = 1.34, m = 16, R = [], Z = []; for (let r = 0; r < m; r++) { const y = y0 + r * .01, a = new Float32Array(n), q = []; for (let j = 0; j < K.nf * 3; j += 3) if (Math.abs(P[j + 1] - y) < .009 && Math.abs(P[j]) < .11) q.push(j); let lo = 9, hi = -9; for (const j of q) if (Math.abs(P[j]) < .03) { lo = Math.min(lo, P[j + 2]); hi = Math.max(hi, P[j + 2]); } const z = q.length > 8 && hi > lo ? (lo + hi) / 2 : Z[r - 1] ?? .02; Z.push(z); for (const j of q) { const k = Math.round((Math.atan2(P[j], P[j + 2] - z) / 6.2832 + 1) * n) % n; a[k] = Math.max(a[k], Math.hypot(P[j], P[j + 2] - z)); } for (let t = 0; t < n; t++) for (let k = 0; k < n; k++) if (!a[k]) a[k] = Math.max(a[(k + 1) % n], a[(k + n - 1) % n]) * .995; R.push(a.map((v, k) => .5 * v + .25 * (a[(k + 1) % n] + a[(k + n - 1) % n]))); }
  return (a, y) => { const r = cl(Math.round((y - y0) / .01), 0, m - 1), u = (a / 6.2832 + 2) % 1 * n, k = Math.floor(u), f = u - k; return [R[r][k % n] * (1 - f) + R[r][(k + 1) % n] * f, Z[r]]; };
}
const FRONT = {}; export function front(i, x, y) { const P = FRONT[i] ??= arr((K.folk[i].sex == 'lady' ? 'w' : 's') + i); let z = -1; for (let j = 0; j < P.length; j += 3) if (Math.abs(P[j] - x) < .014 && Math.abs(P[j + 1] - y) < .016) z = Math.max(z, P[j + 2]); return z; }

const MOVE = () => `{int c=int(aV.x+.5);if(c<${NC}){ivec2 q=ivec2(c&2047,c>>11);float sd=1.+uAs*clamp(position.x*40.,-1.,1.);for(int i=0;i<16;i++){float w=uE[i];if(w!=0.)transformed+=(i>7||i==5||i==6?w*sd:w)*texelFetch(uTab,ivec2(q.x,q.y+i*3),0).xyz;}}
  else if(c<60000){c-=${NC};vec3 h=position.x>0.?uHL:uHR;ivec2 q=ivec2(c&2047,(c>>11)+int(uHb+.5));for(int i=0;i<3;i++)if(h[i]!=0.)transformed+=h[i]*texelFetch(uTab,q+ivec2(0,i*2),0).xyz;}}`, MOVED = 'uniform highp sampler2D uTab;uniform float uE[16];uniform float uAs,uHb;uniform vec3 uHL,uHR;';
const GORE = 'float gz=smoothstep(.0,.05,uGore*.62-.98+b2.g*.8+.3*(b1.r-.5));float gd=smoothstep(.0,.35,uGore*.62-.98+b2.g*.8+.3*(b1.r-.5));diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),vec3(.62,.30,.28),smoothstep(-.05,.0,uGore*.62-.98+b2.g*.8+.3*(b1.r-.5))),mix(vec3(.105,.004,.005),vec3(.040,.0012,.002),gd)*(.55+.8*b1.r),gz);oR=mix(oR,mix(.34,.10,gd),gz);';
export { GORE };
// Red light travels furthest under the skin, so the edge of every shadow on a face is warm and soft.
const LIT = `void RE_Direct_Skin(const in IncidentLight l,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 cc,const in PhysicalMaterial m,inout ReflectedLight r){float nl=dot(n,l.direction);vec3 k=vec3(.36,.13,.07),d=clamp((nl+k)/(1.+k),0.,1.);d*=.55+.45*d;r.directDiffuse+=d*l.color*BRDF_Lambert(m.diffuseColor);r.directSpecular+=clamp(nl,0.,1.)*l.color*BRDF_GGX(l.direction,v,n,m);}
#undef RE_Direct
#define RE_Direct RE_Direct_Skin`;
const FLESH = `{float kd=floor(vP+.5),ao=vK,ax=abs(vC.x);vec3 c;
  if(uVeil>0.&&kd<2.&&vO.y>uNk-.03&&length(vec2(vC.x-.25,vC.y))>.27)discard;
  if(uCut!=0.){float cy=uNk+.010*sin(atan(vO.x,vO.z-.01)*5.)+.012*(b1.r-.5);if((vO.y-cy)*uCut>0.)discard;}
  if(!gl_FrontFacing){c=vec3(.012,.0015,.002);oR=.8;}
  else if(kd==2.){vec3 d=normalize(vC);float r=acos(clamp(d.z,-1.,1.)),a=atan(d.y,d.x),fi=.5+.5*sin(a*37.+5.*sin(a*5.)+r*7.),wp=.5+.5*sin(a*13.+2.*sin(a*3.));
    c=vec3(.56,.50,.43);float vn=smoothstep(.20,.0,abs(sin(a*8.+2.5*sin(r*6.+a*2.))))*smoothstep(.55,1.10,r);c=mix(c,vec3(.34,.040,.030),vn*uEy.z);c=mix(c,vec3(.46,.20,.16),smoothstep(.70,1.30,r)*(.45+.5*uEy.z));
    vec3 ic=uIr*(.25+1.15*fi*wp+.30*fi)*mix(1.45,.5,smoothstep(.22,.46,r));c=mix(c,vec3(.030,.024,.022),smoothstep(.56,.485,r));c=mix(c,ic,smoothstep(.49,.45,r));c=mix(c,vec3(.0015),smoothstep(uEy.x+.018,uEy.x-.012,r));c*=ao;oR=mix(.24,.05,smoothstep(.56,.46,r));hgt=uEy.y*.05*max(0.,1.-r*r/.22);if(uStl>3.5)c=mix(c*1.5,vec3(.86,.84,.78),smoothstep(.50,.56,r)*.8);emi=c*(uStl>3.5?.16:.06);}
  else if(kd==1.){c=pow(max(vC,vec3(0.)),vec3(2.2))*vec3(.92,.74,.55);c*=ao*(.8+.4*b1.r);c=mix(c,vec3(.10,.004,.006),.35*step(c.g*1.6,c.r));oR=.20;}
  else if(kd==3.){c=vec3(.014,.010,.009)*(.5+1.1*b1.r);c=mix(c,vec3(.10,.004,.006),smoothstep(.45,.7,b2.g)*.8);oR=.5;}
  else{vec3 t=diffuseColor.rgb;float L=dot(t,vec3(.3,.5,.2)),bk=step(3.5,kd),fz=smoothstep(.15,.5,vC.z)*(1.-bk),rd=(t.r-t.g)/max(t.r,.02);
    c=mix(vec3(L)*vec3(1.05,1.,.92),t,uSa)*(uKi==4.&&vC.x>0.?uTb:uTa);oR=mix(.42,.60,b1.r)-.10*fz*smoothstep(.24,.0,ax)*step(-.45,vC.y);float nr=smoothstep(.0011,.0003,length(fwidth(vO)));{vec3 q=vC*vec3(150.,130.,150.);float po=sin(q.x+2.1*sin(q.y*.61+q.z))*sin(q.y+1.7*sin(q.x*.57))*sin(q.z*.8+q.x*.35);hgt=(.0014*L+.00010*po*fz)*nr;oR+=.07*po*fz*nr;}
    vec2 e=vec2(ax-.25,vC.y);float d=length(e*vec2(1.,1.25)),lp=smoothstep(.30,.16,ax)*smoothstep(.13,.06,abs(vC.y+.60))*fz;oR=mix(oR,.34,lp*smoothstep(.36,.5,rd));
    c*=mix(vec3(1.),vec3(.52,.37,.40),smoothstep(.36,.12,d+.10*(b1.r-.5))*fz*uSo);
    if(bk<.5){
      if(uKi==1.){float q=ax-.22,ln=vC.y+.575-.70*q-.55*q*q,w=.040*smoothstep(.50,.06,q)+.004,on=smoothstep(-.02,.01,q)*smoothstep(.50,.46,q)*fz;c=mix(c,vec3(.17,.010,.014),smoothstep(w*3.4,w*.9,abs(ln+.012))*on*.85);float gs=smoothstep(w,w*.55,abs(ln))*on;c=mix(c,mix(vec3(.012,.0005,.002),vec3(.16,.012,.012),smoothstep(.0,w,-ln)),gs);hgt-=.0011*gs;oR=mix(oR,.22,gs);}
      if(uKi==2.){float q=smoothstep(.17,.05,abs(vC.y+.58))*smoothstep(.32,.20,ax)*fz;c=mix(c,vec3(.12,.010,.016),q*(.45+.4*b1.r));}
      if(uKi==3.){float q=smoothstep(.185,.125,d)*fz;c=mix(c,vec3(.30,.030,.026)*(.6+.7*b1.r),q);oR=mix(oR,.22,q);}
      if(uKi==5.||uKi==3.){float tr=0.;for(int i=0;i<3;i++){float x0=.18+.07*float(i);tr=max(tr,smoothstep(.020,.008,abs(ax-x0-.012*sin(vC.y*19.+float(i)*2.)))*smoothstep(-1.0+.24*float(i),-.7+.2*float(i),vC.y)*step(vC.y,-.06));}c=mix(c,vec3(.10,.003,.007),tr*fz*.9);oR=mix(oR,.25,tr*fz);}
      if(uKi==5.){float q=smoothstep(.26,.10,d+.05*(b1.r-.5))*fz;c=mix(c,vec3(.030,.006,.010),q*.92);}
      if(uKi==4.){float q=abs(vC.x+.012*sin(vC.y*9.)),on=smoothstep(-1.05,-.95,vC.y)*step(-.25,vC.z);c=mix(c,vec3(.16,.012,.016),smoothstep(.060,.012,q)*on*.8);float gs=smoothstep(.012,.004,q)*on;c=mix(c,vec3(.012,.001,.002),gs);hgt-=.0010*smoothstep(.030,.0,q)*on;}
      float vn=smoothstep(.030,.0,abs(b2.r-.52))*smoothstep(.25,.6,b2.g);c=mix(c,c*vec3(.55,.60,.86),vn*.35);
      if(uBd>0.){float bs=fract(uBd),y=vC.y,z=smoothstep(.0,.15,vC.z),lp=smoothstep(.40,.26,ax)*smoothstep(-.595,-.565,y)*smoothstep(-.42,-.46,y),ch=smoothstep(.24,.14,ax)*smoothstep(-.68,-.74,y),sd=smoothstep(.50,.57,ax)*smoothstep(.02,-.10,y),jw=smoothstep(.50,.62,-y+.0-.45*max(0.,.55-ax))*smoothstep(.15,.24,ax),q=0.;
        if(uBd<1.5)q=lp;else if(uBd<2.5)q=max(lp*.7,ch);else if(uBd<3.5)q=max(sd,jw*smoothstep(.28,.42,ax));else q=max(max(lp,ch),max(sd,jw));q*=z*smoothstep(-1.10,-1.0,y)*smoothstep(.25,.55,b1.r+.45*q);q*=bs<.01?.94:bs*.88;c=mix(c,uBc*(.5+.8*b1.r)+vec3(.006,.003,.002),q);oR=mix(oR,.75,q);}
    }else{
      float gl=step(uGt,abs(vO.x));if(uBn>0.){float q=smoothstep(.40,.60,b2.g+.12)*uBn;c=mix(c,mix(vec3(.30,.085,.06),vec3(.52,.33,.27),smoothstep(.3,.75,b1.r)),q*.75);hgt+=q*.0011*b1.r;oR=mix(oR,.32,q*b1.r);}
      if(gl>.5){float wr=sin(abs(vO.x)*210.+4.*b2.g+18.*vO.z)*smoothstep(.03,.0,abs(abs(vO.x)-uGw)-.018);c=uGl*(.72+.45*b1.r)*(1.+.25*wr);c*=1.-.6*smoothstep(.004,.0,abs(vO.x)-uGt);oR=.44;hgt=.0006*wr+.0002*b1.g;}}
if(uStl>.5&&bk<.5){float h0=hgt,sd=uSd,y=vC.y,x=vC.x,sx=x<0.?-1.:1.,L0=dot(c,vec3(.3,.5,.2));vec4 b3=tri(vO*9.+sd,vON),b4=tri(vO*vec3(30.,9.,30.)+sd,vON);float eye=length(vec2(ax-.25,y)*vec2(1.,1.2)),mo=length(vec2(x,(y+.60)*1.35));
  if(uStl<1.5){ // a portrait going bad: flesh in broken colour, folded and wet
    float g1=smoothstep(.34,.62,b3.r),g2=smoothstep(.38,.66,b2.g+.3*(b3.g-.5)),g3=smoothstep(.52,.74,b3.g+.2*(b2.r-.5));vec3 k=mix(vec3(1.10,.92,.58),vec3(.46,.66,.34),g2);k=mix(k,vec3(.60,.30,.56),(1.-g1)*.85);k=mix(k,vec3(1.30,.24,.16),g3*.85);c=mix(c,(L0*1.05+.03)*k*1.15,.95);
    float br=smoothstep(.30,.55,b3.g),f1=sin(eye*40.+11.*b2.r+4.*b3.r),w1=smoothstep(.62,.20,eye)*smoothstep(.12,.20,eye)*br,nl=ax-.17-.34*max(0.,-y-.30)+.05*(b3.r-.5)+.03*sx*sin(sd),w2=smoothstep(-.28,-.36,y)*smoothstep(-.98,-.74,y),f2=max(smoothstep(.050,.0,abs(nl)),max(.75*smoothstep(.036,.0,abs(nl-.12))*smoothstep(-.42,-.52,y),.6*smoothstep(.028,.0,abs(nl-.22))*br)),lv=smoothstep(.45,1.,sin(x*62.+9.*b3.r))*smoothstep(.22,.12,abs(y+.60))*smoothstep(.30,.18,ax)*.7,fo=max(max(smoothstep(.30,1.,f1)*w1,f2*w2),lv),fh=smoothstep(.40,1.,sin(y*32.+6.*b2.r+3.*b3.g+4.*x*x))*smoothstep(.26,.42,y)*fz;fo=max(fo,fh);
    c*=1.-.80*fo;c=mix(c,vec3(.13,.012,.020),fo*.45);hgt-=.0020*fo;hgt+=.0007*(b3.r-.5);c=mix(c,vec3(.060,.010,.026),smoothstep(.34,.12,eye+.10*(b3.r-.5))*.9*fz);c=mix(c,vec3(.085,.006,.012),smoothstep(.10,.02,abs(y+.60))*smoothstep(.30,.10,ax)*.8*fz);oR=.34+.2*b4.r;}
  else if(uStl<2.5){ // stage paint, laid on thick long ago and never washed off
    float ov=length(vec2(x/.66,(y+.33)/.95))+.16*(b3.r-.5)+.10*(b1.r-.5),on=smoothstep(1.0,.92,ov)*smoothstep(-.05,.18,vC.z);vec2 w=vec2(x,y)+.05*(b2.rg-.5),ce=cell(w*5.+sd),c2=cell(w*12.+sd);float cr=max(smoothstep(.060,.012,ce.y),.7*smoothstep(.07,.015,c2.y)*smoothstep(.45,.6,b2.g)),fl=step(.86,fract(sin(dot(floor(w*5.+sd),vec2(3.1,7.7)))*91.7))*smoothstep(.45,.55,b3.r);
    vec3 pw=mix(vec3(.66,.63,.55),vec3(.50,.55,.55),fract(sd*3.7))*(.62+.55*b4.r);float ro=smoothstep(.25,.10,length(vec2(ax-.40,(y+.36+.06*sx*sin(sd))*1.1))+.06*(b4.r-.5));pw=mix(pw,vec3(.40,.035,.040),ro*.72*step(.5,fract(sd*.77)));
    float bud=step(.5,fract(sd*.61)),hw=mix(.46,.085,bud),lx=ax/hw,ly=y+.60-.18*(1.-bud)*ax*ax*4.*.6+.045*sx*sin(sd*5.)*ax*3.,lw=mix(.050,.085,bud)*sqrt(max(0.,1.-lx*lx))+.0,li=smoothstep(.0,.014,lw-abs(ly)-.018*(b4.r-.4));vec3 lc=mix(vec3(.20,.003,.010),vec3(.020,.004,.008),step(.55,fract(sd*.43)));pw=mix(pw,lc*(.6+.8*b4.r),li);pw=mix(pw,lc*1.5,.6*smoothstep(.055,.01,abs(ly+.05+.10*ax))*smoothstep(hw*.6,hw,ax)*smoothstep(hw+.26,hw,ax)*step(0.,x*sin(sd*9.))*smoothstep(.3,.6,b4.r));
    float kh=smoothstep(.25,.15,eye+.09*(b4.r-.5)),dr=0.;for(int i=0;i<3;i++){float x0=.17+.080*float(i)+.02*sin(sd+float(i)),en=-.30-.75*fract(sd*1.3+float(i)*.37+.3*sx);dr=max(dr,smoothstep(.026,.010,abs(ax-x0-.012*sin(y*13.+float(i)+sd)))*smoothstep(en,en+.12,y)*step(y,-.03));}pw=mix(pw,vec3(.010,.008,.011),max(kh*.97,dr*.92));
    c=mix(c*vec3(.72,.55,.46),pw,on*(1.-.92*cr)*(1.-fl));c=mix(c,vec3(.050,.016,.014),on*cr*.85);hgt+=.0009*on*(1.-fl)-.0009*cr*on+.0006*b4.r*on;oR=mix(oR,.72,on);}
  else if(uStl>3.5){ // the moving painting: greasepaint, black round the eyes, a red grin with every tooth put in by brush
    float fr=floor(uT*6.)*uBoil;vec2 jt=(fract(sin(vec2(fr*12.99+sd,fr*78.23+sd))*43758.55)-.5)*.022;float X=x+jt.x,Y=y+jt.y,A=abs(X);vec4 s1=tri(vO*vec3(5.,3.4,5.)+sd+jt.xyx,vON),s2=tri(vO*vec3(17.,9.,17.)+sd,vON);float gr=s1.r*.6+s2.r*.4;
    vec3 wh=mix(vec3(.74,.70,.66),vec3(.80,.58,.52),step(.5,fract(sd*.37)));vec3 pa=wh*(.42+.95*gr);pa=mix(pa,vec3(.30,.16,.30)*(.5+gr),smoothstep(.52,.66,s1.g)*.65);pa=mix(pa,vec3(.80,.10,.07)*(.45+gr),smoothstep(.27,.09,length(vec2(A-.40,(Y+.33)*1.2))+.14*(s2.r-.5))*.85);
    float ey=length(vec2(A-.25,(Y-.01)*1.15))+.09*(gr-.5);pa=mix(pa,vec3(.020,.010,.014)*(.5+1.6*gr),smoothstep(.255,.165,ey));pa=mix(pa,vec3(.02,.01,.012),smoothstep(.030,.012,abs(Y-.27-.10*A+.35*(A-.25)*(A-.25)))*smoothstep(.06,.12,A)*smoothstep(.52,.40,A));
    float w=.40+.10*sin(sd*3.),cv=Y+.60-.62*max(0.,A-.10)*max(0.,A-.10)-.05*X*sin(sd*5.),u=clamp(A/w,0.,1.),th=.052*sqrt(1.-u*u)+.004,lp=smoothstep(.060,.040,abs(cv)-th+.030*(gr-.5))*step(A,w+.05),ti=smoothstep(.012,.0,abs(cv)-th*.95)*step(A,w*.97);
    pa=mix(pa,vec3(.62,.020,.022)*(.35+1.1*gr),lp);float tq=X/w*7.5;pa=mix(pa,mix(vec3(.78,.70,.48)*(.6+.6*gr),vec3(.03,.004,.006),max(smoothstep(.34,.48,abs(fract(tq)-.5)),smoothstep(.010,.004,abs(cv)))),ti);pa=mix(pa,vec3(.62,.03,.03)*(.4+gr),smoothstep(.10,.02,abs(cv+.02))*smoothstep(w,w+.05,A)*smoothstep(w+.20,w+.05,A)*smoothstep(.45,.62,s2.r)*.9);
    pa=mix(pa,vec3(.022,.010,.014),smoothstep(.55,.72,s2.g)*smoothstep(.60,.75,length(vec2(x,(y+.35)*.8)))*.5);
    c=mix(c*vec3(1.1,.8,.72)*(.5+gr),pa,smoothstep(-.12,.14,vC.z));hgt+=.0009*gr;oR=.42+.22*gr;}
  else{ // wet oil, wiped with the hand
    float dx=sin(sd*7.)>0.?1.:-1.,X=x*dx,fw=.35*sin(X*3.+sd)+.25*X,wp=smoothstep(-.20,.25,X+.12*sin(y*6.+sd))*fz;vec2 bu=vec2(X*.16+sd,(y+fw*.35)*1.15);float gr=smoothstep(.30,.72,texture2D(uBr,bu).r),st=smoothstep(.36,.66,texture2D(uBr,bu*vec2(.7,.42)+.31).g),fi=texture2D(uBr,bu*vec2(1.,5.)).r;
    vec3 q=vec3(0.);for(int i=0;i<9;i++)q+=texture2D(map,vMapUv+vec2(.10*dx,.02)*(float(i)/8.-.1)*wp).rgb;q/=9.;float l=dot(q*uTa,vec3(.3,.5,.2)),sh=l+.34*(gr-.5)+.22*(st-.5)+.06*(fi-.5);
    vec3 pa=mix(vec3(.030,.018,.040),vec3(.40,.050,.045),smoothstep(.02,.10,sh));pa=mix(pa,vec3(.62,.27,.17),smoothstep(.10,.20,sh));pa=mix(pa,vec3(.70,.55,.38),smoothstep(.18,.30,sh));pa=mix(pa,vec3(.80,.76,.62),smoothstep(.34,.52,sh));pa=mix(pa,vec3(.13,.24,.23),smoothstep(.55,.70,st)*smoothstep(.6,.3,gr)*.8);
    float yl=y+.60+.34*max(0.,X)*max(0.,X)-.20*max(0.,X)+.02*sin(X*9.+sd),in1=smoothstep(-.24,-.14,X)*smoothstep(.62,.30,X+.2*(gr-.5)),mb=smoothstep(.115,.07,abs(yl)+.05*(gr-.5))*in1;
    pa=mix(pa,mix(vec3(.17,.004,.010),vec3(.50,.045,.035),gr),mb*.95);pa=mix(pa,vec3(.008,.004,.008),smoothstep(.040,.018,abs(yl)+.02*(gr-.5))*in1);
    float ex=X-.25,e2=length(vec2(max(0.,abs(ex-.12)-.16),(y+.02+.30*ex)*1.6)),e3=length(vec2(X+.25,y));pa=mix(pa,vec3(.012,.008,.016),smoothstep(.17,.09,e2+.10*(gr-.5))*.97);pa=mix(pa,vec3(.10,.025,.045),smoothstep(.26,.12,e3)*.7);
    c=mix(c,pa,fz*.96);c=mix(c,c*vec3(.85,.62,.52),1.-fz);hgt+=(.0014*gr+.0003*fi)*fz;oR=.30+.24*gr;}
  hgt=mix(h0,hgt,smoothstep(.0050,.0012,length(fwidth(vO))));}
    if(uStl>3.5&&bk>.5){vec4 s1=tri(vO*vec3(4.,3.,4.)+uSd,vON),s2=tri(vO*13.+uSd,vON);float gr=s1.r*.6+s2.r*.4;c=max(vec3(0.),mix(vec3(dot(c,vec3(.33))),c,1.25))*(.42+1.15*gr);c=mix(c,vec3(.32,.14,.26)*(.5+gr),smoothstep(.55,.68,s1.g)*.5);}
    c*=mix(vec3(.24,.16,.15),vec3(1.),ao);c*=1.-.62*uHt*smoothstep(.02,.40,vC.y)*smoothstep(-.2,.3,vC.z);}
  diffuseColor.rgb=c;if(kd!=2.||uGore>.55){${GORE}}}`;
const STYLE = `uniform float uSd;
vec2 cell(vec2 p){vec2 i=floor(p),f=p-i;float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),h=fract(sin(vec2(dot(i+g,vec2(127.1,311.7)),dot(i+g,vec2(269.5,183.3))))*43758.5)*.9;float d=length(g+h-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b-a);}
`;
const TURN = 'vP=aV.y;vK=aC.w;vC=aC.xyz*4.;if(aV.y>1.5&&aV.y<2.5){vec2 g=position.x>0.?uGz.xy:uGz.zw;float a=cos(g.x),b=sin(g.x),x=vC.x*a-vC.z*b,z=vC.x*b+vC.z*a,p=cos(g.y),q=sin(g.y);vC=vec3(x,vC.y*p-z*q,vC.y*q+z*p);}';
const KIND = { plain: 0, smile: 1, sewn: 2, lidless: 3, twin: 4, hollow: 5 }, lin = c => new T.Color(c), one = v => ({ value: v });
// o: tint [r,g,b], tint2 for the other half, sat, socket, iris colour, glove colour, where the glove begins (metres from the middle), burn.
function skinMaterial(i, U, o = {}) {
  const f = K.folk[i], k = f.kind, u = { ...U, uKi: one(KIND[k]), uTa: one(V(o.tint || [1, 1, 1])), uTb: one(V(o.tint2 || o.tint || [1, 1, 1])), uSa: one(o.sat ?? .82), uSo: one(o.socket ?? { lidless: .9, hollow: 1.1 }[k] ?? .6), uIr: one(lin(o.iris || '#4a3a22')), uEy: one(new T.Vector3(k == 'lidless' ? .085 : .17, f.er, k == 'lidless' ? .95 : .45)), uGl: one(lin(o.glove || '#0b0a0c')), uGt: one(o.glove ? o.top ?? 0 : 9), uGw: one(f.sex == 'lady' ? .43 : .505), uBn: one(o.burn || 0), uHt: one(o.brim || 0), uBd: one(o.beard || 0), uSd: one(i * 1.37 + .4), uBc: one(lin(o.brow || f.hair || '#1a1412')) };
  return paintMat({ map: SK[f.skin], s: 2.4, streak: .02, fleck: 0, rough: .5, relief: .015, own: 1, side: T.DoubleSide, lit: LIT, uni: u, vhead: `attribute vec4 aC;attribute vec2 aV;${MOVED}uniform vec4 uGz;varying vec3 vC;varying float vK;flat varying float vP;`, vert: MOVE() + TURN, head: STYLE + 'varying vec3 vC;varying float vK;flat varying float vP;uniform vec3 uTa,uTb,uIr,uEy,uGl,uBc;uniform float uKi,uSa,uSo,uGore,uCut,uNk,uGt,uGw,uBn,uVeil,uHt,uBd;', body: FLESH });
}
// Two lobes of light along each strand, one pale and one in the hair's own colour, shifted towards the tips.
const LITH = `vec3 hT=vec3(0.,1.,0.);float hS=0.;void RE_Direct_Hair(const in IncidentLight l,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 cc,const in PhysicalMaterial m,inout ReflectedLight r){float nl=dot(n,l.direction),d=clamp((nl+.30)/1.30,0.,1.);vec3 h=normalize(l.direction+v);float a=dot(hT,h)+hS,s=sqrt(max(0.,1.-a*a)),b=a+.16,t=sqrt(max(0.,1.-b*b));r.directDiffuse+=d*l.color*BRDF_Lambert(m.diffuseColor)*.9;float k=clamp(nl*3.+.6,0.,1.);r.directSpecular+=k*l.color*(vec3(.034)*pow(s,120.)+m.diffuseColor*.30*pow(t,26.));}
#undef RE_Direct
#define RE_Direct RE_Direct_Hair`;
// Single hairs across a lock (y along it, z across, in metres), finer than any picture of them: they darken the gaps and break the shine into threads.
const THREAD = `float h1(float n){return fract(sin(n*12.9898)*43758.5453);}float vn(float x){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float hairs(vec2 q){float a=q.y*1300.+2.5*vn(q.x*24.),b=q.y*430.+2.*vn(q.x*13.+7.);return .5+.55*((vn(a)-.5)*smoothstep(1.1,.35,fwidth(a))+(vn(b)-.5)*smoothstep(1.1,.35,fwidth(b)));}`;
function hairMaterial(U, col, col2) {
  return paintMat({ map: HL, alphaMap: HA, alphaTest: .34, alphaToCoverage: true, side: T.DoubleSide, s: 6, streak: .25, fleck: 0, rough: .55, relief: 0, lit: LITH, uni: { ...U, uHa: one(lin(col || '#1a1412')), uHc: one(lin(col2 || col || '#1a1412')) }, vhead: `attribute vec2 aV;attribute vec4 aT;${MOVED}uniform float uCut,uNk;varying vec3 vK;varying vec3 vT;`, vert: MOVE() + '\n#ifdef USE_SKINNING\nvT=normalMatrix*(skinMatrix*vec4(aT.xyz,0.)).xyz;\n#else\nvT=normalMatrix*aT.xyz;\n#endif\nvK=vec3(aV.y,dot(position,aT.xyz),dot(position,normalize(cross(normal,aT.xyz)+vec3(0.,0.,1e-5))));if(uCut<-.5&&transformed.y<uNk+.004){float d=uNk+.004-transformed.y;transformed.xz+=normalize(transformed.xz+vec2(.001,.02))*d*.8;transformed.y=uNk+.004+.02*fract(d*37.);}', head: 'varying vec3 vK;varying vec3 vT;uniform vec3 uHa,uHc;uniform vec4 uMk;uniform float uGore;' + THREAD, body: `{float P=floor(vK.x+.5),st=P<.5?hairs(vK.yz):.5;if(uMk.w>0.&&P<.5){vec3 h=(vO-uMk.xyz)/uMk.w;if(h.z>.30&&h.y<.50&&abs(h.x)<.66)discard;}float k=diffuseColor.r;vec3 c=uHa*(.24+1.9*k*k)*(.50+st)*(.75+.5*b2.g)*(1.-.35*smoothstep(.05,.5,dot(uHa,vec3(.33))));if(P==1.)c=uHc*(.30+.8*k);else if(P==2.)c=vec3(.006,.005,.004);else if(P==3.)c=uHc*(.40+1.9*k*k)+vec3(.007,.0045,.003);hT=normalize(vT+vec3(0.,1e-5,0.));hS=.55*(k-.5)+.50*(st-.5);diffuseColor.rgb=c;oR=.6;${GORE}}` });
}
export const sway = k => `{float k=${k};float a=uSway.z*k;transformed.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*transformed.xz+uSway.xy*k;}`;
const CLOTH = 'attribute vec4 aV;varying vec2 vK,vQ;uniform vec3 uSway;';
// A tailcoat and what is under it. Parts: 0 wool 1 satin 2 linen 3 tie 4 trousers 5 waistcoat 6 leather 7 button 8 handkerchief.
const SUIT = `{float P=floor(vK.x+.5),ao=vK.y,ax=abs(vO.x),y=vO.y,f=step(.02,vO.z),n=b1.r;vec3 c;if(y<uLow)discard;
  if(P<.5){c=mix(uCo,uCb,smoothstep(.35,.8,b2.g))*(.72+.5*n);oR=.86;float bk=step(vO.z,-.01)*step(ax,.23),sm=smoothstep(.0032,.0010,ax)*step(y,1.53);sm=max(sm,smoothstep(.0036,.0012,abs(ax-.058-.085*smoothstep(1.06,1.46,y)))*step(1.05,y)*step(y,1.50));sm=max(sm,smoothstep(.0036,.0012,abs(y-1.050)));sm*=bk;c=mix(c,c*.18,sm);hgt-=.0010*sm;}
  else if(P<1.5){c=vec3(.012,.011,.014)*(.8+.4*n);oR=.30+.10*n;}
  else if(P<2.5){c=vec3(.60,.58,.53)*(.86+.2*n);oR=.60;c=mix(c,vec3(.22,.007,.012),smoothstep(.64,.74,b2.g+.25*(n-.5))*uSt);}
  else if(P<3.5){c=uTi*(.75+.5*n);oR=.33;}
  else if(P<4.5){c=vec3(.017,.016,.020)*(.8+.5*n);oR=.80;float zc=mix(.008,.030,smoothstep(.08,.55,y))-.034*smoothstep(.55,1.0,y),st=smoothstep(.013,.011,abs(vO.z-zc))*step(.35,vON.x*sign(vO.x))*step(y,1.0);c=mix(c,vec3(.022,.021,.026),st);oR=mix(oR,.46,st);}
  else if(P<5.5){c=uWc*(.82+.25*n);oR=.62;vec2 q=abs(fract(vec2(vO.x+vO.y,vO.x-vO.y)*150.)-.5);c*=.86+.22*smoothstep(.1,.4,q.x*q.y*4.);float b=smoothstep(.0072,.0056,length(vec2(ax-.020,mod(y-1.085,.046)-.023)))*f*step(1.075,y)*step(y,1.25);c=mix(c,vec3(.60,.52,.36),b);oR=mix(oR,.2,b);c=mix(c,vec3(.20,.006,.010),smoothstep(.60,.72,b2.g+.3*(n-.5))*uSt);}
  else if(P<6.5){c=vec3(.010,.009,.010);oR=.13;}
  else if(P<7.5){c=vec3(.44,.33,.14);oR=.28;oM=1.;}
  else{c=vec3(.62,.60,.55)*(.85+.25*n);oR=.7;}
  if(uOr>1.5&&uOr<2.5&&(P<.5||P==1.||P==2.||P==5.)&&ax<.20&&y<1.50&&y>1.04){float d=(y-1.255)*.86-(vO.z>0.?-1.:1.)*vO.x*.95,sa=smoothstep(.036,.034,abs(d));c=mix(c,mix(vec3(.55,.52,.45),vec3(.34,.012,.03),step(abs(d),.023))*(.65+.5*n),sa);oR=mix(oR,.34,sa);}
  c*=mix(.30,1.,ao);diffuseColor.rgb=c;${GORE}if(uCut>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.0,.007),smoothstep(1.40,1.55,y+.06*(n-.5)));}`;
function suitMaterial(U, o) {
  return paintMat({ s: 3.2, soft: 1, streak: .05, fleck: 0, rough: .8, sheen: .55, relief: .012, side: T.DoubleSide, uni: { ...U, uCo: one(lin(o.coat[0])), uCb: one(lin(o.coat[1])), uTi: one(V(o.tie)), uWc: one(V(o.vest)), uOr: one(o.order || 0), uSt: one(o.stain || 0) }, vhead: CLOTH, vert: 'vK=vec2(aV.x,aV.y/255.);vQ=uv;' + sway('step(aV.x,.5)*step(position.y,1.046)*pow(clamp((1.05-position.y)/.61,0.,1.),1.4)'), head: 'varying vec2 vK,vQ;uniform vec3 uCo,uCb,uTi,uWc;uniform float uGore,uCut,uOr,uSt,uLow;', body: SUIT });
}
// An evening gown. Parts: 0 cloth 1 second cloth 2 lace and frills 3 buttons 4 ribbon 5 petticoat. `vQ` is the paper pattern, in metres.
const SILK = `{float P=floor(vK.x+.5),ao=vK.y,y=vO.y,n=b1.r;vec3 c;if(y<uLow||uTop>0.&&y>1.262&&abs(vO.x)>.150)discard;vec3 cl=mix(uCo,uCb,smoothstep(.45,.85,b2.g)*.8);
  if(P<.5||P==1.){c=(P<.5?cl:uCd)*(.78+.42*n);oR=mix(.46,.64,n);
    if(uPt==1.){float w=smoothstep(.30,.42,abs(fract(vQ.x*13.)-.5));c*=mix(1.,.28,w);}
    if(uPt==2.){vec2 q=vec2(atan(vO.x,vO.z)*(y>1.?.13:.30),vO.y)*62.;q.x+=.5*mod(floor(q.y),2.);float h=fract(sin(dot(floor(q),vec2(12.9,78.2)))*43758.),k=smoothstep(.22,.10,length(fract(q)-.5))*step(.55-.42*smoothstep(1.35,.15,y),h);c=mix(c,vec3(.44,.48,.62),k*.85);oR=mix(oR,.12,k);oM=k*.4;}
    if(uPt==3.){vec2 q=vQ*vec2(16.,16.),g=fract(q)-.5;float r=length(g),pe=abs(r-.28-.08*cos(atan(g.y,g.x)*6.)),lc=max(smoothstep(.055,.03,pe),smoothstep(.09,.06,r));lc=max(lc,smoothstep(.05,.02,abs(abs(g.x)-.5)));c=mix(c,uLa*.20,lc*.62);hgt+=.0004*lc;oR=mix(oR,.7,lc);}}
  else if(P==2.){c=uLa*(.72+.45*n);oR=.72;vec2 q=abs(fract(vQ*vec2(150.))-.5);c*=.62+.45*smoothstep(.10,.30,min(q.x,q.y));}
  else if(P==3.){c=uBt;oR=.25;oM=.6;}
  else if(P==4.){c=uRb*(.8+.4*n);oR=.30;hgt+=.00025*sin(vO.y*700.);}
  else{c=vec3(.34,.31,.27)*(.6+.6*n);oR=.8;}
  c=mix(c,vec3(.085,.004,.007),smoothstep(.26,.0,y+.20*(b2.g-.5))*.75*uSt);c*=mix(vec3(.22,.20,.20),vec3(1.),ao);if(!gl_FrontFacing)c*=.35;
  diffuseColor.rgb=c;${GORE}if(uCut>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.0,.007),smoothstep(1.26,1.42,y+.06*(n-.5)));}`;
function gownMaterial(U, o) {
  return paintMat({ s: 2.6, soft: 1, streak: .06, fleck: 0, rough: .42, sheen: .55, relief: .015, side: T.DoubleSide, uni: { ...U, uCo: one(lin(o.gown)), uCb: one(lin(o.dark)), uCd: one(lin(o.second || o.gown)), uLa: one(lin(o.lace || '#8f877a')), uRb: one(lin(o.ribbon || '#08070a')), uBt: one(lin(o.button || '#3a3020')), uPt: one(o.pat || 0), uSt: one(1), uTop: one(o.bare ? 1 : 0) }, vhead: CLOTH + 'uniform float uPress;', vert: 'vK=vec2(aV.x,aV.y/255.);vQ=uv;{float k=pow(clamp((1.02-position.y)/1.02,0.,1.),1.6)*step(position.y,1.02);if(transformed.z>0.)transformed.z*=1.-.52*uPress*k;}' + sway('step(position.y,1.02)*pow(clamp((1.02-position.y)/1.02,0.,1.),1.7)'), head: 'varying vec2 vK,vQ;uniform vec3 uCo,uCb,uCd,uLa,uRb,uBt;uniform float uGore,uCut,uSt,uPt,uTop,uLow;', body: SILK });
}

// What a face is doing. The game only says how far the jaw hangs, how much it grins and where it looks; the rest is what faces do by themselves.
const [BL, BR, WIDE, SQ, BIN, BUP, BDN, JAW, SMI, FRO, SNA, PUC, STR, PRS, STN, PRT] = Array.from({ length: 16 }, (_, i) => i);
export class Face {
  constructor(kind) { this.kind = kind; this.E = new Float32Array(16); this.G = new Float32Array(16); this.gz = new T.Vector4(); this.lim = kind == 'sewn' ? .16 : 1; this.fx = { open: one(0), sw: one(0), grin: one(0), gaze: one(new T.Vector2()) }; this.as = one(rnd(-.30, .30)); this.a0 = this.as.value; this.mood = {}; this.t = rnd(0, 60); this.bl = rnd(1, 4); this.sc = [0, 0, 0]; this.sy = [0, 0, 0, 0]; this.syt = 0; this.say = 0; this.shut = 0; }
  // `mood`: any of the sixteen by name of its index, added on top; `say` 0..1 while speaking; `shut` 0..1 for the dying and the dead.
  live(dt) {
    const { E, G, fx, kind: k } = this, o = cl(fx.open.value, 0, 1.6), g = fx.grin.value, gz = fx.gaze.value, r = this.t += dt, s = this.sy; G.fill(0); if (dt <= 0) dt = 1;
    this.as.value = this.a0 + .5 * cl(fx.sw.value, -1, 1);
    G[JAW] = o * .80; G[PRT] = Math.min(.5, o * 1.5); G[SMI] = Math.max(0, g) * .62; G[STR] = Math.max(0, g - .5) * .55; G[SQ] = cl(g * .35, 0, .4) * (o < .6 ? 1 : .3); G[FRO] = Math.max(0, -g) * .7; G[BUP] = cl(o - .7, 0, 1) * .5; G[WIDE] = cl(o - .6, 0, 1) * .5; G[SNA] = cl(g - .8, 0, .5) * .5;
    if (this.say > .02) { // one syllable after another, never quite the same mouth twice
      if ((this.syt -= dt) < 0) { const p = Math.random(); this.syt = rnd(.09, .21); s[0] = p < .16 ? .02 : rnd(.10, .46); s[1] = p > .16 && p < .40 ? rnd(.35, .85) : 0; s[2] = p > .62 ? rnd(.15, .55) : 0; s[3] = p < .16 ? rnd(.3, .7) : 0; }
      const w = this.say; G[JAW] = G[JAW] * (1 - w) + s[0] * w * this.lim; G[PUC] = s[1] * w * (this.lim < 1 ? .25 : 1); G[STR] += s[2] * w * .8; G[PRS] = s[3] * w; G[PRT] = Math.max(G[PRT] * (1 - w), .22 * w); G[BUP] += .20 * w * Math.max(0, Math.sin(r * 1.7) * Math.sin(r * .9)); G[BIN] += .18 * w * Math.max(0, Math.sin(r * 1.1 + 2));
    }
    if (PU.uStl.value == 4) { const q = k == 'sewn' ? .3 : 1; G[SMI] += .42 * q; G[STR] += .35 * q; G[SNA] += .16 * q; G[WIDE] += .55; } // nobody in the painting can stop smiling
    G[BIN] += .10 * Math.max(0, Math.sin(r * .31)) ; G[BDN] += .10 * Math.max(0, Math.sin(r * .23 + 1)); G[PRS] += .12 * Math.max(0, Math.sin(r * .41 + 3) - .6) * (o < .1 ? 1 : 0);
    for (const m in this.mood) G[m] += this.mood[m];
    for (let i = 2; i < 16; i++) E[i] += (G[i] - E[i]) * (1 - Math.exp(-dt * (i == JAW || i > 9 ? 17 : 6)));
    // Eyes never rest: they jump a little, and the upper lid goes with them.
    const c = this.sc; if ((c[2] -= dt) < 0) { c[2] = rnd(.25, 1.7); c[0] = rnd(-.035, .035); c[1] = rnd(-.022, .022); } const x = gz.x * .92 + c[0], y = gz.y * .92 + c[1], w = k == 'twin' ? .72 : 1; this.gz.set(x, y, x * w - (k == 'twin' ? .05 : 0), y * w);
    let b = 0; if (k != 'lidless' && k != 'hollow') { if ((this.bl -= dt) < -.17) this.bl = Math.random() < .14 ? .10 : rnd(1.6, 5.2); if (this.bl < 0) b = Math.sin(cl(-this.bl / .17, 0, 1) * Math.PI) ** .6; }
    const lid = k == 'hollow' ? 0 : k == 'lidless' ? .16 * this.shut : Math.max(b, cl(-y * .85, 0, .4), this.shut * .62); E[BL] = lid + (this.mood[BL] || 0); E[BR] = Math.max(lid, k == 'lidless' ? 0 : this.shut * .30) + (this.mood[BR] || 0); if (y > 0 && k != 'hollow') E[WIDE] += (cl(y * .5, 0, .3)) * Math.min(1, dt * 6);
  }
}
const ZERO = one(0), NONE = one(new T.Vector3());
// The uniforms one person's skin, hair and clothes have in common.
export const nerves = (F, lady, w = {}) => ({ uTab: one(TAB), uE: one(F.E), uAs: F.as, uGz: one(F.gz), uHb: one(lady ? 54 : 48), uHL: w.L || NONE, uHR: w.R || NONE, uGore: w.gore || ZERO, uCut: w.cut || ZERO, uNk: one(w.neck ?? 0), uSway: w.sway || NONE, uPress: w.press || ZERO, uVeil: one(0), uMk: one(new T.Vector4()), uLow: one(w.low ?? -9) });
export const make = { skin: (i, U, o) => [skinGeometry(i), skinMaterial(i, U, o)], hair: (i, U, c, c2, only) => [hairGeometry(i, only), hairMaterial(U, c, c2)], suit: (i, U, o) => [suitGeometry(i), suitMaterial(U, o)], gown: (i, U, o) => [gownGeometry(i), gownMaterial(U, { ...o, bare: K.folk[i].bare })] };
export const hasHair = i => !!K.folk[i].g;
// A head without a body, in head units: the king's, and the faces in the frames, who also wear something (`dress`).
export function bust(i, o = {}) {
  const f = K.folk[i], g = new T.Group(), F = g.face = new Face(f.kind), U = nerves(F, f.sex == 'lady', { neck: f.org[1] - (o.neck ?? 1.5) * f.S, cut: one(-1), low: f.org[1] - 3.55 * f.S }), put = ([a, m], q, grow = 1) => { const h = new T.Mesh(a, m); h.scale.setScalar(grow / q.S); h.position.set(...q.org).multiplyScalar(-grow / q.S); h.castShadow = true; thin(h, lighter(a)); g.add(h); return h; };
  g.skin = put(make.skin(i, U, o), f); for (const [j, only, grow] of o.hair || [[i, null, 1]]) if (hasHair(j)) put(make.hair(j, { ...U, uCut: ZERO }, o.color || K.folk[j].hair, o.color, only), K.folk[j], grow);
  if (o.dress) { const h = put((f.sex == 'lady' ? make.gown : make.suit)(i, { ...U, uCut: ZERO }, o.dress), f); h.geometry.setIndex(lighter(h.geometry)); }
  g.fx = F.fx; g.lim = F.lim; g.fine = []; g.live = dt => F.live(dt); return g;
}
export { lin, one, LIT };

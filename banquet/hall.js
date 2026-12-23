// The cathedral: clustered piers, ribbed vaults, stained glass, a wall of skulls, the blood fountain and the king.
import { MIRROR } from './mirror.js';
import { Flock } from './lod.js';
import * as T from 'three';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
import { canvas, tex, stroke, scrub, splat, paintMat, rr, pick, R, U } from './paint.js';
import { skullGeo } from './flesh.js';
import { bust } from './people.js';

export const HX = 12, HZ = 21, HY = 14.6, POOL = { x: 4.4, z0: -7, z1: 10 };
export const columns = [], tables = [], flames = [];
const STONE = ['#2b2a2e', '#3a383a', '#1f1e23', '#454143', '#26262d'], IRON = '#1a191d', BONE = '#a89d88';
const merge = L => mergeGeometries(L.map(g => { g = g.index ? g.toNonIndexed() : g; for (const k in g.attributes) if (!/^(position|normal|uv)$/.test(k)) g.deleteAttribute(k); return g; }));

// Pointed (two-centred) arch, base at y = 0.
const lancet = (w, h, P = T.Shape) => { const s = new P(), q = h - w * .866; s.moveTo(-w / 2, 0); s.lineTo(-w / 2, q); s.absarc(w / 2, q, w, Math.PI, Math.PI * 2 / 3, true); s.absarc(-w / 2, q, w, Math.PI / 3, 0, true); s.lineTo(w / 2, 0); s.closePath(); return s; };
const frame = (w, h, t, d) => { const s = lancet(w + t * 2, h + t * 1.9); s.holes.push(lancet(w, h, T.Path)); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .03, bevelThickness: .04, bevelSegments: 1, curveSegments: 6 }); };
const pane = (w, h) => { const g = new T.ShapeGeometry(lancet(w, h), 12), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h); return g; };
// Groined vault: the union of two pointed barrels in every 7 m bay.
const SPR = 8.6, RISE = 5.9, C0 = .6, arch = u => Math.sqrt(Math.max(0, 1 - Math.pow((u + C0) / (1 + C0), 2))) / Math.sqrt(1 - Math.pow(C0 / (1 + C0), 2));
const vaultY = (x, z) => { const a = Math.abs(x), u = a < 7.6 ? a / 7.6 : Math.min(1, Math.abs(a - 9.8) / 2.2), q = Math.abs(((z + 21) % 7 + 7) % 7 - 3.5) / 3.5; return SPR + RISE * Math.max(arch(u), arch(q)); };

const JEWEL = [['#0d2c8a', '#1746c4', '#0a1c5c', '#2a6ad8'], ['#8a0612', '#c40f1e', '#5a030c', '#e02a2a'], ['#0c4a3a', '#127a5a', '#083028', '#2a9a70'], ['#4a1470', '#7224a8', '#2e0a4a', '#9a40c8']];
// Dance of death: every window holds a crowned skeleton in a robe of coloured glass.
const glassTex = n => tex(canvas(384, 900, (g, w, h) => {
  const J = JEWEL[n % 4], K = JEWEL[(n + 1) % 4], cell = (x, y, s, cols) => { g.fillStyle = pick(cols); g.globalAlpha = rr(.75, 1); g.beginPath(); const m = 5, o = R() * 6; for (let i = 0; i < m; i++) g.lineTo(x + Math.cos(o + i * 6.283 / m) * s * rr(.7, 1.2), y + Math.sin(o + i * 6.283 / m) * s * rr(.7, 1.2)); g.closePath(); g.fill(); g.globalAlpha = 1; g.strokeStyle = '#020204'; g.lineWidth = 4; g.stroke(); };
  g.fillStyle = '#020204'; g.fillRect(0, 0, w, h); for (let y = 0; y < h + 30; y += 36) for (let x = 0; x < w + 30; x += 36) cell(x + rr(-8, 8), y + rr(-8, 8), 27, J);
  const cx = w / 2; for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; g.fillStyle = i % 2 ? '#e8a020' : '#b8560c'; g.beginPath(); g.moveTo(cx, 250); g.arc(cx, 250, 112, a, a + .314); g.fill(); g.strokeStyle = '#020204'; g.lineWidth = 5; g.stroke(); }
  g.save(); g.beginPath(); g.moveTo(cx - 52, 320); g.lineTo(cx + 52, 320); g.quadraticCurveTo(cx + 130, 520, cx + 112, h - 60); g.lineTo(cx - 112, h - 60); g.quadraticCurveTo(cx - 130, 520, cx - 52, 320); g.closePath(); g.clip(); for (let y = 300; y < h; y += 40) for (let x = 40; x < w; x += 40) cell(x, y, 32, K); g.restore(); g.strokeStyle = '#020204'; g.lineWidth = 9; g.stroke();
  g.fillStyle = '#e8dcc0'; g.beginPath(); g.ellipse(cx, 238, 56, 64, 0, 0, 7); g.fill(); g.fillRect(cx - 30, 280, 60, 44); g.fillStyle = '#050305'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 24, 244, 17, 20, 0, 0, 7); g.fill(); } g.beginPath(); g.moveTo(cx, 262); g.lineTo(cx + 9, 282); g.lineTo(cx - 9, 282); g.fill(); for (let x = -24; x <= 24; x += 9) g.fillRect(cx + x, 294, 3, 24);
  g.strokeStyle = '#e8dcc0'; g.lineWidth = 9; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(cx, 372 + i * 24, 52 - i * 3, 13, 0, .2, 2.94); g.stroke(); } g.lineWidth = 13; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 60, 345); g.lineTo(cx + s * 118, 450); g.lineTo(cx + s * (n % 2 ? 40 : 96), n % 2 ? 520 : 330); g.stroke(); }
  g.fillStyle = '#e8a020'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(cx + i * 22 - 11, 186); g.lineTo(cx + i * 26, 132 + Math.abs(i) * 10); g.lineTo(cx + i * 22 + 11, 186); g.fill(); g.lineWidth = 4; g.strokeStyle = '#020204'; g.stroke(); }
  g.fillStyle = '#020204'; for (const y of [h * .36, h * .56, h * .78]) g.fillRect(0, y, w, 9); g.fillRect(0, 0, 12, h); g.fillRect(w - 12, 0, 12, h);
}));
const roseTex = () => tex(canvas(1024, 1024, (g, w) => {
  const c = w / 2; g.fillStyle = '#020204'; g.fillRect(0, 0, w, w);
  for (const [r0, r1, n, P] of [[330, 500, 24, 0], [190, 322, 12, 1], [118, 182, 12, 3]]) for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = i / n * 6.283, b = a + 6.283 / n * .94, q0 = r0 + (r1 - r0) * k / 3 + 4, q1 = r0 + (r1 - r0) * (k + 1) / 3 - 4; g.fillStyle = pick(JEWEL[(P + (i % 2)) % 4]); g.beginPath(); g.arc(c, c, q1, a, b); g.arc(c, c, q0, b, a, true); g.closePath(); g.fill(); }
  g.fillStyle = '#c40f1e'; g.beginPath(); g.arc(c, c, 112, 0, 7); g.fill(); g.fillStyle = '#e8dcc0'; g.beginPath(); g.ellipse(c, c - 12, 66, 72, 0, 0, 7); g.fill(); g.fillRect(c - 36, c + 40, 72, 44); g.fillStyle = '#050305'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(c + s * 28, c, 20, 24, 0, 0, 7); g.fill(); } g.beginPath(); g.moveTo(c, c + 18); g.lineTo(c + 11, c + 42); g.lineTo(c - 11, c + 42); g.fill(); for (let x = -28; x <= 28; x += 10) g.fillRect(c + x, c + 56, 4, 26);
}));
const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d, Math.ceil(w), Math.ceil(h), Math.ceil(d)).translate(x, y, z);
const lathe = (pts, n = 28) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
const spike = (r, h, x, y, z, n = 6) => new T.ConeGeometry(r, h, n).translate(x, y + h / 2, z);

export function blobShadow(r) {
  const c = canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(0,0,3,.85)'); q.addColorStop(1, 'rgba(0,0,3,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  const m = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); m.position.y = .02; return m;
}

// Damp and soot: darker toward the floor and in long runs down the wall.
const GRIME = '{float g=smoothstep(.35,.75,texture2D(uBr,vec2((vO.x+vO.z)*.09,vO.y*.016)).g)*.45+.35*smoothstep(1.2,.0,vO.y)+.25*smoothstep(8.,14.,vO.y);diffuseColor.rgb*=1.-min(g,.75)*vec3(.75,.80,.86);}';
export function buildHall(S, M) {
  const add = (g, m, sh = 1) => { const o = new T.Mesh(g, m); o.receiveShadow = true; o.castShadow = !!sh; S.add(o); return o; };
  const mWall = paintMat({ pal: ['#c8160a', '#4a0403', '#f0601c'], pbr: 'wall', ps: .36, pn: 1.1, pg: 1.5, color: '#a9a6ab', s: .13, streak: .35, fleck: .05, rough: .95, body: GRIME }), mStone = paintMat({ pal: ['#0f8f74', '#04261f', '#e8a01c'], pbr: 'stone', ps: .55, pn: .8, pg: 1.35, color: '#8d8883', s: .3, streak: .3, fleck: .05, rough: .9, body: GRIME }), mPale = paintMat({ pal: ['#e89a18', '#5a1c04', '#17a083'], pbr: 'stone', ps: .8, pn: .55, pg: 1.9, color: '#b0a99c', s: .4, streak: .35, fleck: .05, rough: .78, body: GRIME }),
    mIron = paintMat({ color: '#3a3836', col2: '#3a1c0e', s: 1.2, streak: .8, fleck: .1, rough: .55, metal: .85, relief: 1 }), mGold = paintMat({ pal: ['#f2b01e', '#7a2c06', '#fff0a0'], pk: 2, color: '#b08a45', col2: '#2a1a0c', s: 1.1, streak: .7, fleck: .1, rough: .38, metal: 1, relief: .8 }), mBlack = paintMat({ pbr: 'stone', ps: .5, pn: .25, pg: .28, color: '#a8a0a8', s: .5, streak: .5, fleck: .02, rough: .36 }),
    mSkull = paintMat({ soft: 2, color: '#b9ab90', col2: '#4a3a26', s: 1.4, streak: .6, fleck: .05, vertexColors: true, rough: .62, relief: .8 }), mWood = paintMat({ pal: ['#d8641a', '#4a1004', '#f0c030'], pbr: 'wood', ps: .6, pn: .8, pg: 1.6, color: '#8a6a5a', s: .8, streak: .4, fleck: .02, rough: .7 });
  // Floor with the pool cut out.
  const sh = new T.Shape([[-HX, -HZ], [HX, -HZ], [HX, HZ], [-HX, HZ]].map(p => new T.Vector2(...p))), P = POOL;
  sh.holes.push(new T.Path([[-P.x, P.z0], [-P.x, P.z1], [P.x, P.z1], [P.x, P.z0]].map(p => new T.Vector2(p[0], -p[1]))));
  const mu = { g0: { value: null }, g1: { value: null }, g2: { value: null }, g3: { value: null }, gr: { value: null }, uMir: { value: 1.1 } }, floor = add(new T.ShapeGeometry(sh).rotateX(-Math.PI / 2), paintMat({ pal: ['#8fe0c8', '#0a4a40', '#f4efd8'], pbr: 'floor', ps: .34, pn: 1.2, pg: 1, turn: Math.PI / 4, color: '#ffffff', s: .3, streak: .45, fleck: .05, relief: .15, uni: mu, head: MIRROR.head, body: `{float L=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb*=mix(.10,.95,smoothstep(.10,.34,L));float w=smoothstep(.72,.35,b2.g)*(.4+.6*smoothstep(.2,.75,b1.r));oR=mix(.52,.13,w);}` + MIRROR.body }), 0);
  const zl = P.z1 - P.z0, zc = (P.z0 + P.z1) / 2;
  add(merge([box(P.x * 2, .2, zl, 0, -1.6, zc), box(.1, 1.6, zl, -P.x, -.8, zc), box(.1, 1.6, zl, P.x, -.8, zc), box(P.x * 2, 1.6, .1, 0, -.8, P.z0), box(P.x * 2, 1.6, .1, 0, -.8, P.z1)]), paintMat({ pbr: 'stone', ps: .5, pn: .25, pg: .2, color: '#8a7a7c', s: .5, streak: .5, fleck: 0, rough: .95 }), 0);
  add(merge([box(.55, .18, zl + 1.1, -P.x - .22, .05, zc), box(.55, .18, zl + 1.1, P.x + .22, .05, zc), box(P.x * 2 + .2, .18, .55, 0, .05, P.z0 - .22), box(P.x * 2 + .2, .18, .55, 0, .05, P.z1 + .22)]), mStone, 0);
  // Walls of black ashlar.
  for (const [w, x, z, r] of [[HZ * 2, -HX, 0, Math.PI / 2], [HZ * 2, HX, 0, -Math.PI / 2], [HX * 2, 0, -HZ, 0], [HX * 2, 0, HZ, Math.PI]]) { const g = new T.PlaneGeometry(w, HY, Math.ceil(w), 18), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.round(w / 6), u.getY(i) * 2.4); const o = add(g, mWall, 0); o.position.set(x, HY / 2, z); o.rotation.y = r; }
  // Vaults and their ribs, like the inside of a chest.
  { const g = new T.PlaneGeometry(HX * 2, HZ * 2, 60, 84).rotateX(Math.PI / 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { p.setY(i, vaultY(p.getX(i), p.getZ(i))); u.setXY(i, p.getX(i) / 6, p.getZ(i) / 6); } g.computeVertexNormals(); add(g, mWall, 0); }
  const ribs = [], rib = (a, b, r, n = 22) => { const L = []; for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; L.push(new T.Vector3(x, vaultY(x, z) - r * .6, z)); } ribs.push(new T.TubeGeometry(new T.CatmullRomCurve3(L), n, r, 6)); };
  const spans = [[-7.6, 7.6], [-12, -7.6], [7.6, 12]], boss = [];
  for (let k = 0; k <= 6; k++) for (const [a, b] of spans) rib([a, -21 + k * 7], [b, -21 + k * 7], b - a > 9 ? .24 : .16);
  for (let k = 0; k < 6; k++) { const z0 = -21 + k * 7, z1 = z0 + 7; for (const x of [-7.6, 7.6]) rib([x, z0], [x, z1], .2); for (const [a, b] of spans) { rib([a, z0], [b, z1], .13); rib([b, z0], [a, z1], .13); boss.push([(a + b) / 2, SPR + RISE - .35, z0 + 3.5, b - a > 9 ? .55 : .3]); } }
  add(merge(ribs), mStone, 0);
  // Clustered piers.
  const colG = [], capG = [], sk = []; let skulls;
  for (const x of [-7.6, 7.6]) for (let z = -14; z <= 14; z += 7) {
    columns.push([x, z, .78]); colG.push(new T.CylinderGeometry(.42, .44, SPR, 12, 9, true).translate(x, SPR / 2, z));
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39, r = i % 2 ? .13 : .1; colG.push(new T.CylinderGeometry(r, r, SPR, 7, 9, true).translate(x + Math.cos(a) * .5, SPR / 2, z + Math.sin(a) * .5)); }
    capG.push(lathe([[.98, 0], [.98, .26], [.90, .30], [.90, .34]], 8).translate(x, 0, z), lathe([[.90, .34], [.92, .40], [.88, .46], [.78, .50], [.80, .58], [.76, .64], [.40, .68]], 28).translate(x, 0, z), lathe([[.4, SPR - .98], [.70, SPR - .95], [.75, SPR - .87], [.70, SPR - .79], [.70, SPR - .7]], 28).translate(x, 0, z), lathe([[.72, SPR - .7], [.78, SPR - .3], [.96, SPR + .02], [.96, SPR + .16], [.5, SPR + .2]], 8).translate(x, 0, z));
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; sk.push([x + Math.cos(a) * .74, SPR - .45, z + Math.sin(a) * .74, 1.57 - a, .155]); }
  }
  add(merge(colG), mStone); add(merge(capG), mPale);
  // Ossuary: courses of skulls along both aisles, under a blind arcade.
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let z = -20.6 + (r % 2) * .19; z < 20.7; z += .385) sk.push([s * (HX - .16 - rr(0, .05)), .3 + r * .39, z, -s * 1.57 + rr(-.35, .35), rr(.185, .205)]);
  { const d = new T.Object3D(), M = sk.map(l => { d.position.set(l[0], l[1], l[2]); d.rotation.set(rr(-.2, .1), l[3], rr(-.16, .16), 'YXZ'); d.scale.setScalar(l[4]); d.updateMatrix(); return d.matrix.clone(); });
    skulls = new Flock(S, [skullGeo(20, 16), skullGeo(10, 8), skullGeo(9, 7)], [2.6, 9, 99], mSkull, M, m => { const [x, y, z] = [12, 13, 14].map(i => m.elements[i]); return y < 1.6 ? `${x < 0}${Math.floor(z / 3.5)}` : `c${Math.floor(x / 9)},${Math.floor(z / 11)}`; }); }
  // Where the ribs cross: a carved wreath of leaves round a face that looks straight down.
  { const L = [lathe([[.001, -.18], [.24, -.16], [.38, -.08], [.46, .02], [.46, .14], [.30, .26]], 18), new T.TorusGeometry(.44, .04, 5, 20).rotateX(Math.PI / 2)], f = []; for (let i = 0; i < 10; i++) L.push(new T.SphereGeometry(1, 7, 5).scale(.10, .05, .17).rotateX(-.35).translate(0, -.12, .36).rotateY(i * .628)); const one = merge(L), sk = skullGeo(14, 11).scale(.20, .235, .21).rotateX(Math.PI / 2).translate(0, -.17, .02);
    const at = (g, b) => g.clone().scale(b[3] * 1.7, b[3] * 1.7, b[3] * 1.7).translate(b[0], b[1], b[2]); add(merge(boss.map(b => at(one, b))), mStone, 0); add(mergeGeometries(boss.map(b => at(sk, b))), paintMat({ soft: 2, color: '#6f675b', col2: '#2e2822', s: 1.4, streak: .6, fleck: .05, vertexColors: true, rough: .8, relief: .8 }), 0); }
  const trim = [], arc = []; for (const s of [-1, 1]) { trim.push(box(.34, .14, HZ * 2, s * (HX - .14), 1.5, 0), box(.3, .12, HZ * 2, s * (HX - .12), .06, 0), box(.36, .16, HZ * 2, s * (HX - .16), 6.95, 0)); for (let i = 0; i < 36; i++) arc.push(frame(.82, 1.55, .13, .1).rotateY(-s * Math.PI / 2).translate(s * (HX - .02), 1.62, -20.4 + i * 1.166)); }
  add(merge(trim), mStone, 0); add(merge(arc), mPale, 0);
  // Stained glass, lit from outside.
  const glass = [], gm = [0, 1, 2, 3].map(n => { const t = glassTex(n), m = paintMat({ color: '#000000', emissive: '#ffffff', emissiveMap: t, s: 1, fleck: 0, rough: .3 }); glass.push(m); mu['g' + n].value = t; return m; }), tr = [];
  const win = (w, h, x, y, z, r, m) => { const o = new T.Mesh(pane(w, h), m); o.position.set(x, y, z); o.rotation.y = r; S.add(o); const f = merge([frame(w, h, .2, .28), box(.08, h * .93, .12, 0, h * .465, .06), new T.TorusGeometry(w * .2, .045, 5, 16).translate(0, h - w * .5, .08)]); f.applyMatrix4(o.matrix.compose(o.position, o.quaternion, o.scale)); tr.push(f); };
  let gi = 0; for (const s of [-1, 1]) for (let z = -17.5; z <= 17.5; z += 7) win(2.3, 5.5, s * (HX - .06), 7.2, z, -s * Math.PI / 2, gm[gi++ % 4]);
  for (const s of [-1, 1]) { win(2, 6.2, s * 4.9, 3.0, -HZ + .06, 0, gm[s > 0 ? 1 : 0]); win(1.6, 6, s * 9.8, 3.4, -HZ + .06, 0, gm[2]); }
  const rt = mu.gr.value = roseTex(), rm = paintMat({ color: '#000000', emissive: '#ffffff', emissiveMap: rt, s: 1, fleck: 0, rough: .3 }); glass.push(rm);
  for (const [y, z, r, ry] of [[10.9, -HZ + .06, 2.7, 0], [10.4, HZ - .06, 2.6, Math.PI]]) { const o = new T.Mesh(new T.CircleGeometry(r, 48), rm); o.position.set(0, y, z); o.rotation.y = ry; S.add(o); const L = [new T.TorusGeometry(r, .2, 8, 48), new T.TorusGeometry(r * .65, .07, 6, 40), new T.TorusGeometry(r * .36, .07, 6, 30)]; for (let i = 0; i < 12; i++) L.push(new T.BoxGeometry(.09, r * .76, .12).translate(0, r * .62, 0).rotateZ(i * .5236)); for (let i = 0; i < 12; i++) L.push(new T.TorusGeometry(r * .15, .05, 5, 14).translate(0, r * .82, 0).rotateZ((i + .5) * .5236)); const f = merge(L); f.rotateY(ry).translate(0, y, z + (ry ? -.08 : .08)); tr.push(f); }
  add(merge(tr), mIron, 0);
  // Moonlight slanting down from the left windows.
  { const P0 = [], A = [], C = [], col = [[.12, .24, .75], [.75, .06, .08], [.08, .45, .32], [.4, .15, .62]]; const quad = (a, b, d, c) => { const e = [a, b, [b[0] + d[0], b[1] + d[1], b[2] + d[2]], [a[0] + d[0], a[1] + d[1], a[2] + d[2]]]; for (const i of [0, 1, 2, 0, 2, 3]) { P0.push(...e[i]); A.push(i > 1 ? 1 : 0, i == 1 || i == 2 ? 1 : 0); C.push(...c); } };
    for (let i = 0; i < 6; i++) { const z = -17.5 + i * 7, d = [10.5, -9.2, 1.6], c = col[i % 4]; for (const y of [8.2, 9.8, 11.4]) quad([-HX + .1, y, z - 1.1], [-HX + .1, y, z + 1.1], d, c); quad([-HX + .1, 7.4, z], [-HX + .1, 12.4, z], d, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P0, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(A, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    const o = new T.Mesh(g, S.beam = new T.ShaderMaterial({ uniforms: { ...U, k: { value: 1 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'attribute vec3 color;varying vec2 v;varying vec3 c,w;void main(){v=uv;c=color;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;varying vec3 c,w;uniform float k,uT;uniform sampler2D uBr;void main(){float d=texture2D(uBr,vec2(w.x*.05-uT*.004,w.z*.06+w.y*.05+uT*.003)).g,e=texture2D(uBr,vec2(v.y*.35+c.r,.3)).g;vec3 V=normalize(cameraPosition-w),N=normalize(cross(dFdx(w),dFdy(w)));float f=smoothstep(.05,.45,abs(dot(V,N)))*smoothstep(1.,3.5,distance(cameraPosition,w));gl_FragColor=vec4(c*k*.085*pow(clamp(1.-v.x,0.,1.),1.3)*pow(max(0.,sin(3.14159*v.y)),1.5)*(.25+d*1.1)*(.35+1.3*e)*f,1.);}' })); o.frustumCulled = false; S.add(o); }
  // Statues on tombs between the piers: pale stone, weeping black.
  const norm = (o, h) => { o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), k = h / (b.max.y - b.min.y), c = b.getCenter(new T.Vector3()); const g = new T.Group(); o.position.sub(new T.Vector3(c.x, b.min.y, c.z)); g.add(o); g.scale.setScalar(k); const w = new T.Group(); w.add(g); return w; };
  const statue = (n, h) => { const o = M[n].clone(); o.traverse(q => { if (q.isMesh) { q.material = bm(n); q.castShadow = true; } }); return norm(o, h); };
  const hs = n => { M[n].updateMatrixWorld(true); const b = new T.Box3(); M[n].traverse(q => { if (q.isMesh) { q.geometry.computeBoundingBox(); b.union(q.geometry.boundingBox); } }); const d = b.getSize(new T.Vector3()); return { seated: 1.75, androm: 2.3, bust: 1.35 }[n] / Math.max(d.x, d.y, d.z); }, sMat = {}, bm = n => sMat[n] ??= paintMat({ pal: ['#17917c', '#031e1c', '#4cc7d8'], pk: 2.2 * hs(n), color: '#a8a096', col2: '#2c2824', s: 1.15 * hs(n), fleck: .05, streak: .55, rough: .55, relief: 0, side: T.DoubleSide, shadowSide: T.BackSide });
  const statues = [], portraits = [], plG = [], plT = []; let k = 0;
  for (const x of [-10.6, 10.6]) for (let z = -10.5; z <= 10.5; z += 7) {
    const n = ['seated', 'androm', 'bust', 'seated', 'bust', 'androm', 'seated', 'bust'][k++], h = { seated: 1.75, androm: 2.3, bust: 1.35 }[n], s = statue(n, h); s.position.set(x, 1.5, z); s.rotation.y = (x < 0 ? 1 : -1) * Math.PI / 2; S.add(s); statues.push(s);
    plG.push(box(1.25, 1.25, 1.5, x, .72, z)); plT.push(box(1.5, .14, 1.75, x, 1.42, z), box(1.55, .2, 1.8, x, .1, z)); for (const q of [-.42, .42]) plT.push(frame(.42, .8, .08, .05).rotateY(-Math.sign(x) * Math.PI / 2).translate(x - Math.sign(x) * .63, .25, z + q)); tables.push([x, z, .95, 1.1]);
  }
  add(merge(plG), mStone); add(merge(plT), mPale);
  // Hooded mourners guard the dais and the door.
  const mourner = (x, z, h, r) => {
    const g = lathe([[.62, 0], [.5, .25], [.44, .8], [.4, 1.2], [.46, 1.42], [.36, 1.56], [.17, 1.66], [.001, 1.7]], 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), q = 1 + (.10 * Math.sin(a * 9) + .05 * Math.sin(a * 17 + 1)) * (1 - y / 1.8); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q * .85); } g.computeVertexNormals();
    const hood = new T.SphereGeometry(.25, 22, 16), q = hood.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i), z0 = q.getZ(i), d = Math.hypot(q.getX(i) / .15, (y + .02) / .2); q.setY(i, y * 1.2 + (y > .1 ? (y - .1) * .8 : 0)); if (z0 > 0) q.setZ(i, d < 1 ? z0 - .3 * (1 - d * d) : z0 * 1.15); } hood.computeVertexNormals();
    const m = new T.Matrix4().makeRotationY(r).scale(new T.Vector3(h / 2.1, h / 2.1, h / 2.1)).setPosition(x, 0, z), put = (L, mt) => { const o = add(merge(L).applyMatrix4(m), mt); return o; };
    put([g, hood.translate(0, 1.84, .05), new T.CapsuleGeometry(.09, .42, 4, 8).rotateZ(1.15).translate(-.2, 1.16, .33), new T.CapsuleGeometry(.09, .42, 4, 8).rotateZ(-1.15).translate(.2, 1.16, .33)], mStone); put([skullGeo(20, 14).scale(.12, .15, .1).translate(0, 1.82, .1)], mPale);
    put([box(.09, 1.05, .025, 0, .55, .46), box(.42, .06, .05, 0, 1.08, .46), new T.CylinderGeometry(.022, .022, .24, 8).translate(0, 1.2, .46), new T.SphereGeometry(.045, 8, 6).translate(0, 1.34, .46)], mIron); tables.push([x, z, h * .27, h * .27]);
  };
  for (const s of [-1, 1]) { mourner(s * 9.7, -18.7, 5.2, 0); mourner(s * 5.0, 19.9, 3.9, Math.PI); }
  // Portraits of those who looked behind the king's mask.
  const FT = [2, 18, 1, 13, 17, 5, 0, 14];
  for (let i = 0; i < 8; i++) {
    const x = i < 4 ? -HX : HX, z = -10.5 + (i % 4) * 7, t = tex(canvas(512, 700, g => { scrub(g, 0, 0, 512, 700, ['#120d10', '#1e1518', '#0a0709', '#261a14'], 260, 90, 24, .6, 1.2); splat(g, 512, 700, 60); }));
    const gr = new T.Group(); gr.position.set(x + (i < 4 ? .14 : -.14), 5.0, z); gr.rotation.set(0, i < 4 ? Math.PI / 2 : -Math.PI / 2, 0); gr.rotateX(.05); gr.rotateZ(rr(-.03, .03));
    const pm = new T.Mesh(pane(2.0, 3.1).translate(0, -1.45, 0), paintMat({ map: t, s: .8, streak: .3, fleck: 0, rough: .35, relief: 1.5 })); pm.position.z = .08; gr.add(pm);
    { const h = new T.Group(), f = bust(FT[i], { tint: [.62, .50, .38], sat: .55, socket: 1.2, neck: 2.2, dress: FT[i] > 12 ? { gown: '#2a1a16', dark: '#0c0605', second: '#1c100e', lace: '#6a5c44', ribbon: '#0a0605' } : { coat: ['#1c1512', '#0a0706'], tie: [.30, .25, .17], vest: [.06, .045, .03], order: [0, 1, 2, 3][i % 4] } }); f.scale.set(.47, .47, .2); h.add(f); h.position.set(0, .3, .1); gr.add(h); portraits.push({ gr, h, f, e: 0 }); }
    const F = [frame(2.0, 3.1, .17, .2).translate(0, -1.45, 0), box(2.7, .16, .34, 0, -1.55, .12), spike(.12, .7, 0, 1.9, .12, 4)]; for (const s of [-1, 1]) F.push(box(.16, 3, .24, s * 1.24, -.1, .1), spike(.13, .8, s * 1.24, 1.4, .1, 4)); const fr = new T.Mesh(merge(F), mGold); gr.add(fr); S.add(gr);
  }
  // The west door, shut and nailed.
  { const pl = [], ir = []; for (const q of [-1, 1]) { for (let i = 0; i < 6; i++) pl.push(box(.305, 5.4, .10, q * (.17 + i * .315), 2.7, HZ - .16 - .012 * (i % 2))); for (const y of [.8, 2.7, 4.5]) { ir.push(box(1.7, .13, .05, q * 1.02, y, HZ - .25)); for (let i = 0; i < 6; i++) ir.push(new T.SphereGeometry(.036, 8, 6).translate(q * (.25 + i * .30), y, HZ - .28)); } ir.push(new T.TorusGeometry(.13, .02, 7, 22).translate(q * .26, 2.35, HZ - .27)); }
    // Boards nailed across it from the inside; the oldest are charred.
    for (const [y, r, w] of [[1.5, .16, 3.5], [2.2, -.13, 3.7], [3.2, .10, 3.6], [3.75, -.20, 3.3]]) { pl.push(box(w, .24, .06, 0, 0, 0).rotateZ(r).translate(0, y, HZ - .33)); for (const q of [-1, 1]) for (const d of [-.05, .06]) ir.push(new T.SphereGeometry(.024, 6, 5).translate(q * (w / 2 - .22) * Math.cos(r) - d * 0, y + q * (w / 2 - .22) * Math.sin(r) + d, HZ - .37)); }
    add(merge(pl), paintMat({ pbr: 'wood', ps: .5, pn: 1.2, pg: 1.5, color: '#6a4a3a', s: .8, streak: .7, fleck: .03, rough: .8, body: 'diffuseColor.rgb*=.35+.8*smoothstep(.2,3.4,vO.y+.8*b2.g);' })); add(merge(ir), mIron); }
  add(merge([...[0, 1, 2].map(i => frame(3.8 + i * .5, 7 + i * .5, .22, .22).rotateY(Math.PI).translate(0, 0, HZ - .05 - (2 - i) * .0 - .12 * i))]), mPale);
  // Candelabra, chandeliers and wax.
  const candle = (x, y, z, h, r = 0) => { const o = norm(M.candle.clone(), h); o.traverse(q => { if (q.isMesh) q.material = candle.m ??= paintMat({ map: q.material.map, color: '#a08a5c', s: 1.4, streak: .6, fleck: .05, rough: .35, metal: .8 }); }); o.position.set(x, y, z); o.rotation.y = r; S.add(o); for (const s of [-1, 0, 1]) { const off = new T.Vector3(s * .30 * h, h * (s ? .95 : 1.02), 0).applyAxisAngle(new T.Vector3(0, 1, 0), r); flames.push([x + off.x, y + off.y, z + off.z, .3 * Math.sqrt(h)]); } };
  for (const x of [-HX + .45, HX - .45]) for (let z = -14; z <= 14; z += 7) candle(x, 3.2, z, 1.3, Math.PI / 2);
  // Two chandeliers, each its own object: the one by the door will not hang there all night.
  const lustres = [-3.5, 13.8].map(z => {
    const ch = [], wax = [], f0 = flames.length, o = new T.Group(); for (const [r, y, n] of [[1.7, 0, 10], [1.0, .9, 6]]) {
      ch.push(new T.TorusGeometry(r, .06, 8, 40).rotateX(1.57).translate(0, y, 0), new T.TorusGeometry(r, .03, 6, 40).rotateX(1.57).translate(0, y - .22, 0)); for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = Math.cos(a) * r, q = Math.sin(a) * r, h = rr(.18, .4); wax.push(new T.CylinderGeometry(.035, .05, h, 9).translate(x, y + h / 2, q), new T.ConeGeometry(.025, rr(.15, .4), 6).rotateX(Math.PI).translate(x, y - .2, q)); ch.push(spike(.05, .4, x, y - .1, q), new T.CylinderGeometry(.085, .03, .05, 10).translate(x, y + .02, q)); if (i % 2 == 0) flames.push([x, 6.9 + y + h, z + q, .26]); }
      for (let i = 0; i < 3; i++) { const a = i * 2.094; ch.push(new T.CylinderGeometry(.018, .018, Math.hypot(r, 2.4), 5).rotateZ(Math.atan2(r, 2.4)).rotateY(-a).translate(Math.cos(a) * r / 2, y + 1.2, Math.sin(a) * r / 2)); }
    }
    const iron = new T.Mesh(merge(ch), mIron), wx = new T.Mesh(merge(wax), candle.w ??= paintMat({ color: '#cdbb9a', s: 4, streak: .3, emissive: '#3a2008', rough: .45 })), rope = new T.Mesh(new T.CylinderGeometry(.04, .04, HY - 9.3, 6).translate(0, (HY - 9.3) / 2 + 2.35, 0), mIron); o.add(iron, wx, rope); o.position.set(0, 6.9, z); S.add(o); return { o, rope, z, f0, f1: flames.length };
  });
  // The feast.
  for (const x of [-5.4, 5.4]) {
    const z = 14.6, L = 5; tables.push([x, z, 1.1, L / 2 + .25]);
    add(box(1.5, .1, L, x, .98, z), mIron); { const g = new T.BoxGeometry(1.7, 1.0, L + .2, 14, 5, 40).translate(x, .58, z), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 1) { const q = (1.08 - p.getY(i)), a = p.getZ(i) * 7 + p.getX(i) * 9, f = 1 + .06 * q * Math.sin(a); p.setX(i, x + (p.getX(i) - x) * f); p.setZ(i, z + (p.getZ(i) - z) * (1 + (f - 1) * .4)); if (p.getY(i) < .1) p.setY(i, .06 + .09 * Math.abs(Math.sin(a * .7))); } g.computeVertexNormals(); add(g, paintMat({ color: '#3a0a10', col2: '#140508', s: .8, streak: .5, fleck: .02, rough: .8, sheen: .6, relief: .2 })); }
    const gold = [], rot = {}, sku = [], bones = []; const goblet = (a, b, s) => gold.push(lathe([[.001, 0], [.13, 0], [.12, .02], [.025, .05], [.022, .17], [.09, .22], [.13, .32], [.12, .4], [.1, .4], [.07, .24], [.001, .23]], 8).scale(s, s * 1.2, s).translate(a, 1.08, b));
    for (let i = 0; i < 9; i++) goblet(x + rr(-.65, .65), z + rr(-2.3, 2.3), rr(.8, 1.3));
    for (const dz of [-1.5, 0, 1.5]) { gold.push(lathe([[.001, 0], [.2, 0], [.05, .08], [.05, .2], [.42, .3], [.45, .34], [.001, .3]], 20).translate(x, 1.08, z + dz)); sku.push(skullGeo(28, 20).scale(.17, .2, .19).rotateY(x < 0 ? rr(.8, 2) : rr(-2, -.8)).translate(x, 1.6, z + dz)); for (let i = 0; i < 22; i++) { const c = pick(['#4a0810', '#1c0a1c', '#6a0c10', '#2a1a10', '#120a0e']), r = rr(.05, .1), a = R() * 7, q = Math.sqrt(rr(.35, 1)) * .36; (rot[c] ??= []).push(new T.SphereGeometry(r, 9, 7).translate(x + Math.cos(a) * q, 1.44 + rr(0, .06), z + dz + Math.sin(a) * q)); } }
    for (const dz of [-.75, .8]) for (let i = 0; i < 7; i++) bones.push(new T.TorusGeometry(.2 - .012 * Math.abs(i - 3), .017, 5, 14, 2.7).rotateZ(.22).rotateX(.2).translate(x, 1.12, z + dz - .3 + i * .085)); // a carved ribcage
    add(merge(gold), mGold); { const g = mergeGeometries(sku); add(g, mSkull); } add(merge(bones), mPale); for (const c in rot) add(merge(rot[c]), paintMat({ color: c, col2: '#0a0408', s: 2.2, streak: .5, fleck: .02, rough: .22 }));
    candle(x, 1.08, z - 1.1, .95); candle(x, 1.08, z + 2.15, .95);
  }
  // Blood fountain: a drowned steeple in the pool.
  const FZ = 3.4; columns.push([0, FZ, 1.15]); { const L = [lathe([[1.2, -1.5], [1.2, -.1], [1.12, 0], [1.12, .5], [1.25, .6], [1.25, .72], [1.05, .72], [1.0, .5], [.4, .5], [.36, 1.7], [.75, 1.95], [.78, 2.05], [.62, 2.05], [.24, 1.9], [.22, 2.7], [.4, 2.8], [.4, 2.9], [.26, 2.92], [.001, 4.7]], 8)]; const hs = []; for (let i = 0; i < 8; i++) { const a = i * .7854 + .39, c = Math.cos(a), s = Math.sin(a); L.push(spike(.1, .75, c * 1.2, .7, s * 1.2, 4), spike(.07, .6, c * .36, 2.85, s * .36, 4), new T.CylinderGeometry(.07, .07, 1.3, 6).translate(c * .3, 1.1, s * .3)); hs.push(skullGeo(20, 14).scale(.15, .18, .16).rotateY(1.57 - i * .7854).translate(Math.cos(i * .7854) * .68, 1.86, Math.sin(i * .7854) * .68)); }
    add(merge(L).translate(0, 0, FZ), mStone); add(mergeGeometries(hs).translate(0, 0, FZ), mSkull); }
  // Black water that remembers every body.
  const wm = paintMat({ color: '#ffffff', s: .2, streak: 0, fleck: 0, relief: 0, rough: .06, cap: .12, uni: mu, head: MIRROR.head, body: `{vec2 p=vW.xz,q=p-vec2(0.,3.4);float r=length(q),g=texture2D(uBr,p*.07+uT*.004).g,bb=smoothstep(.0,.35,.28+uBlood*1.2-g*.7+.8*exp(-r*.40)),s1=p.x*7.+uT*1.1+2.*sin(p.y*3.1),s2=p.y*8.3-uT*.9+2.*sin(p.x*2.7),fo=1./(1.+.02*dot(vW-cameraPosition,vW-cameraPosition));diffuseColor.rgb=mix(vec3(.004,.005,.008),vec3(.050,.0008,.002),bb);
    hgt=.0035*exp(-r*.22)*sin(r*9.-uT*6.)+.0016*sin(s1)+.0014*sin(s2);vec2 wv=(.04*exp(-r*.22)*cos(r*9.-uT*6.)*q/max(r,.1)+.014*vec2(cos(s1),cos(s2)))*fo;oR=mix(.05,.10,bb);` + MIRROR.water + '}' }); add(new T.PlaneGeometry(P.x * 2, zl, 2, 2).rotateX(-Math.PI / 2).translate(0, -.12, zc), wm, 0);
  // It comes over the lip as a sheet and tears into ropes on the way down.
  const fallM = paintMat({ color: '#5a0208', s: 1, streak: 0, fleck: 0, relief: 0, rough: .2, cap: .12, side: T.DoubleSide, alphaToCoverage: true, alphaTest: .5, vhead: 'varying vec2 fQ;', vert: 'fQ=uv;', head: 'varying vec2 fQ;float fl(vec2 q){vec2 z=vec2(textureSize(uBr,2)),f;q=q*z+.5;f=fract(q);f=f*f*(3.-2.*f);return textureLod(uBr,(floor(q)+f-.5)/z,2.).r;}', body: '{float y=fQ.y,k=.62*fl(vec2(y*.20+uT*.34,fQ.x*2.+.2))+.58*fl(vec2(y*.09+uT*.24,fQ.x*5.+.6));float e=.50+.13*(1.-y);diffuseColor.a=.5+(k-e)*5.;float th=smoothstep(e,e+.22,k);diffuseColor.rgb=mix(vec3(.10,.001,.004),vec3(.030,.0004,.002),th);hgt=.008*th;}' });
  S.add(new T.Mesh(merge([lathe([[.98, .7], [.93, 1.3], [.84, 1.8], [.76, 2.04]], 40), lathe([[1.42, -.14], [1.38, .3], [1.31, .55], [1.24, .7]], 48)]).translate(0, 0, FZ), fallM));
  // Dais, throne of swords, and the king.
  const dG = [], dT = []; for (let i = 0; i < 4; i++) { dG.push(box(13 - i * .9, .25, 6.6 - i * .75, 0, .125 + i * .25, -HZ + 3.3 - i * .375)); dT.push(box(13.06 - i * .9, .05, 6.66 - i * .75, 0, .235 + i * .25, -HZ + 3.3 - i * .375)); }
  add(merge(dG), mBlack); add(merge(dT), mPale, 0);
  const king = new T.Group(); king.position.set(0, 1, -HZ + 3.1); S.add(king);
  const kg = M.wash.clone(); kg.traverse(q => { if (q.isMesh) { q.castShadow = true; q.material = paintMat({ color: '#ffffff', s: .0011, streak: .5, fleck: .03, rough: .62, sheen: .35, relief: 0, side: T.DoubleSide, body: `
    float hY=vO.y/3670.+.5;if(hY>.792&&abs(vO.x-60.)<330.&&vO.z<-300.)discard;float fo=smoothstep(.47,.50,hY+.04*(b2.g-.5));vec3 kc=mix(mix(vec3(.10,.004,.010),vec3(.12,.006,.012),smoothstep(.5,.66,b2.g)),vec3(.012,.010,.016),fo);float br=smoothstep(.35,.7,sin(hY*230.+b2.r*2.))*fo*smoothstep(330.,270.,abs(vO.x));kc=mix(kc,vec3(.42,.36,.27),max(br,smoothstep(.76,.78,hY)*step(abs(vO.x),420.)*step(hY,.82)));kc=mix(kc,vec3(.27,.22,.17)*(.35+.9*b2.r),smoothstep(505.,545.,abs(vO.x))*fo);kc=mix(vec3(.02,.018,.02),kc,smoothstep(.13,.15,hY));diffuseColor.rgb=kc;` }); } });
  const KH = 6.6, body = norm(kg, KH); king.add(body);
  const head = new T.Group(); head.position.set(.13, KH * .862, -1.04); head.scale.setScalar(.52); king.add(head); // on the statue's own neck, an eighth of a standing man
  const km = bust(10, { tint: [.86, .84, .76], sat: .28, socket: 1.25, iris: '#b9c4c4', neck: 1.75, color: '#8d877c', hair: [[2, null, 1.02]] }); km.scale.setScalar(.80); head.add(km);
  { const g = new T.RingGeometry(.44, 1.06, 160, 4).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(x, z); p.setY(i, .085 * Math.sin(a * 36) * T.MathUtils.smoothstep(r, .44, .95) - .34 * (r - .44)); } g.computeVertexNormals(); const o = new T.Mesh(g, paintMat({ color: '#b8ac96', col2: '#5a2a20', s: 2, streak: .4, fleck: .03, side: T.DoubleSide })); o.position.set(0, -1.12, -.10); o.rotation.x = .22; o.castShadow = true; head.add(o); }
  // A plain old crown, a size too small.
  const cr = [new T.CylinderGeometry(.70, .66, .20, 32, 1, true).scale(1, 1, 1.12)]; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; cr.push(new T.ConeGeometry(.085, i % 2 ? .2 : .34, 4).translate(0, .1 + (i % 2 ? .1 : .17), .70 + .08 * Math.abs(Math.cos(a))).rotateY(a), new T.SphereGeometry(.045, 7, 5).translate(0, 0, .70 + .08 * Math.abs(Math.cos(a))).rotateY(a)); }
  const crown = new T.Mesh(merge(cr), paintMat({ color: '#c09038', col2: '#3a1c08', s: 1.6, streak: .5, fleck: .03, rough: .3, metal: 1, side: T.DoubleSide })); crown.position.set(.03, .62, -.10); crown.rotation.set(-.10, 0, -.07); crown.castShadow = true; head.add(crown);
  const rays = new T.Group(); rays.position.set(.1, 5.72, -1.55); king.add(rays); const sword = [], spire = [];
  for (let i = 0; i < 23; i++) {
    const a = (i / 22 - .5) * 4.3, L = i % 2 ? 2.6 : 3.7 - .5 * Math.abs(i - 11) / 11, parts = i % 2 ? [new T.CylinderGeometry(.03, .06, 1.6, 6).translate(0, 1.5, 0), new T.OctahedronGeometry(.17).translate(0, 2.3, 0), new T.ConeGeometry(.07, .9, 4).translate(0, 2.8, 0), new T.TorusGeometry(.16, .035, 5, 12).translate(0, 1.95, 0)] : [new T.ConeGeometry(.17, L, 4).scale(1, 1, .3).translate(0, 1.55 + L / 2, 0), new T.BoxGeometry(.75, .1, .12).translate(0, 1.5, 0), new T.CylinderGeometry(.05, .05, .6, 6).translate(0, 1.2, 0), new T.SphereGeometry(.1, 8, 6).translate(0, .88, 0)];
    (i % 2 ? spire : sword).push(...parts.map(g => g.rotateZ(-a)));
  }
  for (const [g, m] of [[sword, paintMat({ color: '#a0a2a8', col2: '#4a2018', s: .7, streak: .6, rough: .3, metal: 1 })], [spire, mGold]]) { const o = new T.Mesh(merge(g), m); o.castShadow = true; rays.add(o); }
  king.add(new T.Mesh(merge([box(3.4, 5.2, .5, 0, 2.6, -1.75), frame(1.5, 6.2, .3, .3).translate(0, 0, -1.55), ...[-1, 1].flatMap(s => [box(.45, 6.4, .6, s * 1.75, 3.2, -1.6), spike(.32, 2.4, s * 1.75, 6.4, -1.6, 4), box(.35, 1.9, 2.2, s * 1.6, .95, -.5)])]), mBlack));
  // Flames and light.
  const fc = canvas(64, 128, g => { const q = g.createRadialGradient(32, 84, 2, 32, 80, 42); q.addColorStop(0, '#fff8d8'); q.addColorStop(.3, '#ffc94a'); q.addColorStop(.6, '#f0641a'); q.addColorStop(1, 'rgba(160,10,0,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(32, 2); g.quadraticCurveTo(66, 84, 32, 124); g.quadraticCurveTo(-2, 84, 32, 2); g.fill(); });
  const ft2 = new T.CanvasTexture(fc); ft2.colorSpace = T.SRGBColorSpace; const fm = new T.SpriteMaterial({ map: ft2, transparent: true, depthWrite: false, color: new T.Color(7, 4.6, 2.4) });
  const fs = flames.map(f => { const s = new T.Sprite(fm); s.position.set(f[0], f[1], f[2]); s.scale.set(f[3] * .55, f[3], 1); s.center.set(.5, .15); S.add(s); return s; });
  // Reliquaries: five skulls that still talk.
  const relics = [[0, -4.4], [-10.3, -14], [10.3, -15.2], [10.4, 7], [-10.3, 14.2]].map(([x, z]) => {
    const y = z == -4.4 ? -.78 : 0, st = [lathe([[.34, 0], [.34, .08], [.2, .14], [.07, .3], [.05, .9], [.12, 1.0], [.24, 1.08], [.24, 1.14], [.001, 1.14]], 8)]; for (let i = 0; i < 8; i++) st.push(spike(.018, .1, Math.cos(i * .785) * .23, 1.12, Math.sin(i * .785) * .23, 4)); add(merge(st).translate(x, y, z), mIron);
    tables.push([x, z, .22, .22]); const o = new T.Group(), k2 = new T.Mesh(skullGeo(44, 34), mRel); k2.scale.set(.21, .25, .23); k2.castShadow = true; o.add(k2); for (const s of [-1, 1]) { const e = new T.Mesh(eyeG, eyeM); e.position.set(s * .072, .0, .215); o.add(e); } o.position.set(x, y + 1.44, z); S.add(o); return o;
  });
  return { skulls, lustres, mir: mu.uMir, floor, glass, statues, portraits, relics, rest: head.position.clone(), king, head, km, crown, rays, fs };
}
const eyeG = new T.SphereGeometry(.022, 8, 6), eyeM = new T.MeshBasicMaterial({ color: new T.Color(3, 1.5, .3) }), mRel = paintMat({ soft: 2, color: '#d8c49a', col2: '#8a6524', s: 3, streak: .5, fleck: .03, vertexColors: true, rough: .4, emissive: '#1a0e02' });

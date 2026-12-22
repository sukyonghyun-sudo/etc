// The banquet hall: architecture, pool, goblet fountain, statues, tables, candles, ivy.
import * as T from 'three';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
import { canvas, tex, stroke, scrub, splat, paintMat, rr, pick, R, U, WARP } from './paint.js';
import { mask, headGeo, faceCanvas } from './masks.js';

export const HX = 12, HZ = 21, HY = 10.5, POOL = { x: 4.4, z0: -7, z1: 10 };
export const columns = [], tables = [], flames = [];
const RED = ['#a80d14', '#c9151a', '#8b0a12', '#d92a1c', '#74060f', '#b81218'], TEAL = ['#0c5a4e', '#117a66', '#0a4238', '#1d9a80', '#083a38'], GOLD = ['#e59a14', '#f7bd2c', '#c97610', '#ffd75a', '#a85a0c'];

const wallTex = () => tex(canvas(1024, 1024, (g, w, h) => {
  scrub(g, 0, 0, w, h, RED, 1500, 150, 26, 0, .16);
  for (let i = 0; i < 60; i++) stroke(g, R() * w, R() * h, rr(-.3, .3), rr(40, 150), rr(8, 30), pick(['#4d0510', '#ef5a2a', '#5a0f2c']), .35);
  for (let i = 0; i < 12; i++) stroke(g, R() * w, R() * h, 1.57, rr(60, 200), 5, pick(['#ef8a2a', '#3a0408']), .5);
  splat(g, w, h, 260);
}));
const friezeTex = (n = 4) => tex(canvas(1024, 256, (g, w, h) => {
  scrub(g, 0, 0, w, h, TEAL, 420, 120, 20, 0, .1);
  for (const [y, t] of [[0, 34], [h - 34, 34]]) scrub(g, 0, y, w, t, GOLD, 120, 90, 9, 0, .05);
  for (let i = 0; i < n; i++) {
    const x = (i + .5) * w / n; scrub(g, x - 34, 34, 68, h - 68, GOLD, 40, 40, 12, 1.5, .3);
    g.strokeStyle = '#3a1006'; g.lineWidth = 5; g.strokeRect(x - 34, 36, 68, h - 72); g.beginPath(); g.ellipse(x, h / 2, 20, 36, 0, 0, 7); g.stroke();
    const m = x + w / n / 2; for (let k = -3; k <= 3; k++) stroke(g, m, h / 2 + 34, -1.57 + k * .32, 66, 9, pick(GOLD), .8);
  }
  g.fillStyle = '#2a0906'; for (const y of [34, h - 38]) g.fillRect(0, y, w, 4);
  splat(g, w, h, 70);
}));
const cofferTex = () => tex(canvas(512, 512, (g, w, h) => {
  scrub(g, 0, 0, w, h, TEAL, 260, 90, 18, 0, 1.5); scrub(g, 60, 60, 392, 392, ['#4a0810', '#6d0b14', '#35060c'], 240, 80, 18, 0, 1.5);
  g.lineWidth = 11; g.strokeStyle = '#d98a18'; g.strokeRect(60, 60, 392, 392); g.lineWidth = 5; g.strokeRect(96, 96, 320, 320);
  for (let i = 0; i < 12; i++) stroke(g, 256, 256, i * Math.PI / 6, 105, 15, pick(GOLD), .8); splat(g, w, h, 60);
}), 6, 10);
const floorTex = () => tex(canvas(1024, 1024, (g, w, h) => {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) scrub(g, i * 256, j * 256, 256, 256, (i + j) % 2 ? ['#c4a27a', '#dcc49a', '#9c7448', '#cdae84'] : ['#4a0a14', '#651018', '#2c0810', '#7a1a1a'], 90, 110, 22, rr(-.5, .9), .5);
  g.strokeStyle = '#e0a02a'; g.lineWidth = 7; for (let i = 0; i <= 4; i++) { g.strokeRect(i * 256, -9, .1, h + 18); g.strokeRect(-9, i * 256, w + 18, .1); }
  splat(g, w, h, 170);
}));
const doorTex = () => tex(canvas(512, 1024, (g, w, h) => {
  scrub(g, 0, 0, w, h, GOLD, 520, 150, 26, 1.57, .12);
  for (const q of [22, 58]) { g.strokeStyle = '#7d1c0a'; g.lineWidth = 12; g.strokeRect(q, q, w - 2 * q, h - 2 * q); g.strokeStyle = '#0d5a4a'; g.lineWidth = 5; g.strokeRect(q + 13, q + 13, w - 2 * q - 26, h - 2 * q - 26); }
  g.lineWidth = 16; g.strokeStyle = '#4a0e08'; g.beginPath(); g.ellipse(256, 380, 130, 74, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(256, 380, 46, 0, 7); g.fillStyle = '#0d6a5a'; g.fill(); g.stroke();
  for (let i = 0; i < 13; i++) stroke(g, 256 + Math.cos(-.35 - i * .2) * 150, 380 + Math.sin(-.35 - i * .2) * 110, -.35 - i * .2, 70, 9, '#6d1408', .95);
  g.beginPath(); g.moveTo(256, 480); g.lineTo(256, 800); g.moveTo(196, 800); g.lineTo(316, 800); g.stroke(); splat(g, w, h, 120);
}));
const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d, Math.ceil(w), Math.ceil(h), Math.ceil(d)).translate(x, y, z);
const lathe = (pts, n = 28) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);

export function blobShadow(r) {
  const c = canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(20,0,10,.75)'); q.addColorStop(1, 'rgba(20,0,10,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  const m = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); m.position.y = .02; return m;
}

export function buildHall(S, M) {
  const add = (g, m, sh = 1) => { const o = new T.Mesh(g, m); o.receiveShadow = true; o.castShadow = !!sh; S.add(o); return o; };
  const mWall = paintMat({ map: wallTex(), s: .32, streak: .55, ink: 0, col2: '#5a0714' }), mGold = paintMat({ color: '#f0a51e', col2: '#c2410c', s: .9, ink: .6, emissive: '#3a1a02' }),
    mTeal = paintMat({ color: '#118069', col2: '#0a2f45', s: .6 }), mBronze = paintMat({ color: '#1c6f66', col2: '#7a3a16', s: 1.1, fleck: .9, streak: 1 }), mStone = paintMat({ color: '#b7a58a', col2: '#40685f', s: .7, streak: 1 }),
    mDark = paintMat({ color: '#331015', col2: '#0d4a42', s: .6 });
  // Floor with the pool cut out.
  const sh = new T.Shape([[-HX, -HZ], [HX, -HZ], [HX, HZ], [-HX, HZ]].map(p => new T.Vector2(...p))), P = POOL;
  sh.holes.push(new T.Path([[-P.x, P.z0], [-P.x, P.z1], [P.x, P.z1], [P.x, P.z0]].map(p => new T.Vector2(p[0], -p[1]))));
  const ft = floorTex(); ft.repeat.set(.17, .17); add(new T.ShapeGeometry(sh).rotateX(-Math.PI / 2), paintMat({ map: ft, s: .3, streak: .6, ink: 0 }), 0);
  const zl = P.z1 - P.z0, zc = (P.z0 + P.z1) / 2;
  add(mergeGeometries([box(P.x * 2, .2, zl, 0, -1.6, zc), box(.1, 1.6, zl, -P.x, -.8, zc), box(.1, 1.6, zl, P.x, -.8, zc), box(P.x * 2, 1.6, .1, 0, -.8, P.z0), box(P.x * 2, 1.6, .1, 0, -.8, P.z1)]), paintMat({ color: '#0f6f78', col2: '#0a3550', s: .5 }), 0);
  add(mergeGeometries([box(.5, .16, zl + 1, -P.x - .2, .05, zc), box(.5, .16, zl + 1, P.x + .2, .05, zc), box(P.x * 2 + .2, .16, .5, 0, .05, P.z0 - .2), box(P.x * 2 + .2, .16, .5, 0, .05, P.z1 + .2)]), mGold, 0);
  // Walls in painted panels, three friezes, cornice.
  const wall = (w, x, z, r) => {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = r; S.add(g);
    const put = (geo, m, y, d = 0) => { const o = new T.Mesh(geo, m); o.position.set(0, y, d); o.receiveShadow = true; g.add(o); return o; };
    const pg = new T.PlaneGeometry(w, HY, Math.ceil(w), 14); const u = pg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 7, u.getY(i) * 1.5); put(pg, mWall, HY / 2);
    for (const [y, h] of [[2.75, .7], [7.1, .9], [HY - .3, .6]]) { const t = friezeTex(); t.repeat.set(Math.round(w / 5), 1); const m = paintMat({ map: t, s: .5, streak: .4, ink: 0 }); const W = Math.ceil(w); put(new T.PlaneGeometry(w, h, W, 1), m, y, .13); put(new T.BoxGeometry(w, .1, .34, W, 1, 1), mGold, y - h / 2, .1); put(new T.BoxGeometry(w, .1, .4, W, 1, 1), mGold, y + h / 2, .12); }
    put(new T.BoxGeometry(w, .9, .16), mDark, .45, .06); put(new T.BoxGeometry(w, .1, .22), mGold, .92, .08);
  };
  wall(HZ * 2, -HX, 0, Math.PI / 2); wall(HZ * 2, HX, 0, -Math.PI / 2); wall(HX * 2, 0, -HZ, 0); wall(HX * 2, 0, HZ, Math.PI);
  add(new T.PlaneGeometry(HX * 2, HZ * 2, 24, 42).rotateX(Math.PI / 2).translate(0, HY, 0), paintMat({ map: cofferTex(), s: .4, streak: .6, ink: 0, emissive: '#180306' }), 0);
  const beams = []; for (let z = -HZ; z <= HZ; z += 7) beams.push(box(HX * 2, .55, .5, 0, HY - .25, z)); for (const x of [-7.6, 7.6]) beams.push(box(.6, .6, HZ * 2, x, HY - .3, 0)); add(mergeGeometries(beams), mTeal, 0);
  // Columns wrapped in ivy.
  const colG = [], capG = [], leaves = [], fl = [];
  for (const x of [-7.6, 7.6]) for (let z = -14; z <= 14; z += 7) {
    columns.push([x, z, .75]);
    colG.push(lathe([[.52, .5], [.5, 1.2], [.49, 2.5], [.48, 3.8], [.47, 5], [.455, 6.2], [.44, 7.4], [.42, 8.5], [.41, HY - 1.2]]).translate(x, 0, z));
    capG.push(lathe([[.72, 0], [.72, .22], [.6, .3], [.66, .42], [.54, .52]]).translate(x, 0, z), lathe([[.42, HY - 1.25], [.6, HY - 1.1], [.5, HY - .95], [.78, HY - .6], [.78, HY - .5]]).translate(x, 0, z));
    for (let i = 0; i < 300; i++) { const y = Math.pow(R(), .75) * 9.6 + .5, a = y * 1.5 + (i % 2) * 3.14 + rr(-.55, .55); leaves.push([x + Math.cos(a) * rr(.5, .72), y, z + Math.sin(a) * rr(.5, .72), a, rr(.14, .3)]); }
    for (let i = 0; i < 16; i++) { const y = rr(1.4, 9.5), a = y * 1.5 + (i % 2) * 3.14 + rr(-.3, .3); fl.push([x + Math.cos(a) * .72, y, z + Math.sin(a) * .72, a, rr(.13, .24)]); }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 1500; i++) { const z = rr(-HZ, HZ), hang = 1.1 + .9 * Math.sin(z * .9) + .6 * Math.sin(z * 2.3 + s); leaves.push([s * (7.6 + rr(-.35, .35)), HY - .5 - Math.pow(R(), 1.4) * hang, z, rr(0, 6.28), rr(.14, .32)]); if (i % 26 == 0) fl.push([s * 7.25, HY - .6 - R() * hang, z, s > 0 ? 3.14 : 0, rr(.14, .28)]); }
  add(mergeGeometries(colG), mStone); add(mergeGeometries(capG), mGold);
  const leaf = new T.CircleGeometry(1, 5).scale(.6, 1, 1); leaf.attributes.position.setZ(0, .25);
  const inst = (g, m, L, cols) => { const o = new T.InstancedMesh(g, m, L.length), d = new T.Object3D(), c = new T.Color(); L.forEach((l, i) => { d.position.set(l[0], l[1], l[2]); d.rotation.set(rr(-.6, .6), Math.PI / 2 - l[3] + rr(-.5, .5), rr(-.8, .8)); d.scale.setScalar(l[4]); d.updateMatrix(); o.setMatrixAt(i, d.matrix); o.setColorAt(i, c.set(pick(cols))); }); o.frustumCulled = false; S.add(o); return o; };
  inst(leaf, paintMat({ color: '#ffffff', side: T.DoubleSide, s: .7, ink: 0, emissive: '#04140a' }), leaves, ['#1f6b2c', '#0f4a2c', '#3a8a2a', '#0e5a48', '#7a6a1a']);
  const pet = []; for (let i = 0; i < 7; i++) pet.push(new T.CircleGeometry(.5, 6).translate(0, .55, 0).rotateX(-.5).rotateZ(i * .9)); inst(mergeGeometries(pet), paintMat({ color: '#fff', side: T.DoubleSide, s: 1.2, ink: 0, emissive: '#3a1400' }), fl, ['#f5a21a', '#ffc63a', '#e8641a', '#f28a5a', '#2a7ab8']);
  // Statues on plinths between the columns.
  const norm = (o, h) => { o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), k = h / (b.max.y - b.min.y), c = b.getCenter(new T.Vector3()); const g = new T.Group(); o.position.sub(new T.Vector3(c.x, b.min.y, c.z)); g.add(o); g.scale.setScalar(k); const w = new T.Group(); w.add(g); return w; };
  const statue = (n, h, mat = mBronze) => { const o = M[n].clone(); o.traverse(q => { if (q.isMesh) { q.material = mat(n) ?? mat; q.castShadow = true; } }); return norm(o, h); };
  const sMat = {}, bm = n => sMat[n] ??= paintMat({ color: '#218074', col2: '#7a3a16', s: { androm: .0022, bust: 2.2, seated: 1.6 }[n], fleck: .7, streak: 1, side: T.DoubleSide });
  const statues = [], portraits = []; const plG = [], plT = []; let k = 0;
  for (const x of [-10.6, 10.6]) for (let z = -10.5; z <= 10.5; z += 7) {
    const n = ['seated', 'androm', 'bust', 'seated', 'bust', 'androm', 'seated', 'bust'][k++], h = { seated: 1.75, androm: 2.3, bust: 1.35 }[n], s = statue(n, h, bm); s.position.set(x, 1.5, z); s.rotation.y = (x < 0 ? 1 : -1) * Math.PI / 2; S.add(s); statues.push(s);
    plG.push(box(1.25, 1.25, 1.5, x, .72, z)); plT.push(box(1.5, .14, 1.75, x, 1.42, z), box(1.55, .2, 1.8, x, .1, z)); tables.push([x, z, .95, 1.1]);
  }
  add(mergeGeometries(plG), paintMat({ color: '#d98a16', col2: '#8a1c12', s: .8 })); add(mergeGeometries(plT), mTeal);
  // Portraits of those who looked behind the king's mask.
  const pal = [['#7fd0c0', '#4aa79a', '#b8e8d8', '#2d7a78'], ['#f3dcc6', '#fff3e2', '#e9b79f', '#d98d78'], ['#f0c05a', '#ffdf8a', '#d98a2a', '#e8a53a'], ['#d8b6e0', '#f0d8f0', '#a878b8', '#c090c8']];
  for (let i = 0; i < 8; i++) {
    const x = i < 4 ? -HX : HX, z = -10.5 + (i % 4) * 7, t = tex(canvas(512, 640, g => { scrub(g, 0, 0, 512, 640, pick([['#0c3a4a', '#125a60', '#08242e'], ['#3a0a3a', '#5a1450', '#1e0620'], ['#0c4a34', '#14704a', '#083020']]), 260, 90, 24, .6, 1.2); scrub(g, 96, 470, 320, 170, ['#1c0c14', '#3a1020', '#120810'], 90, 80, 16, 1.4, .5); for (let q = 0; q < 14; q++) stroke(g, 256 + rr(-60, 60), 470, 1.57 + rr(-.5, .5), 70, 14, '#f4ead0'); g.save(); g.beginPath(); g.ellipse(256, 275, 148, 205, 0, 0, 7); g.clip(); g.drawImage(faceCanvas({ skin: pal[i % 4], iris: pick(['#d02020', '#2389c9', '#e8b020']) }), 70, 60, 372, 430); g.restore(); splat(g, 512, 640, 90); }));
    const gr = new T.Group(); gr.position.set(x + (i < 4 ? .2 : -.2), 5.0, z); gr.rotation.set(0, i < 4 ? Math.PI / 2 : -Math.PI / 2, 0); gr.rotateX(.08); gr.rotateZ(rr(-.05, .05));
    const pm = new T.Mesh(new T.PlaneGeometry(1.9, 2.4), paintMat({ map: t, s: .8, streak: .3, ink: 0, emissive: '#0c0606' })); pm.position.z = .1; gr.add(pm);
    { const h = new T.Group(), f = mask({ skin: pal[i % 4], iris: pick(['#d02020', '#2389c9', '#e8b020']), nose: rr(.8, 1.6), chin: rr(.6, 1.6) }), nk = new T.Mesh(new T.CylinderGeometry(.24, .38, 1, 14, 6, true).translate(0, .5, 0).rotateX(Math.PI / 2), paintMat({ color: pal[i % 4][0], col2: pal[i % 4][3], s: 2, streak: 1 })); f.scale.set(.6, .72, .5); f.castShadow = true; h.add(f); h.position.set(0, .17, .1); nk.position.set(0, .05, .1); gr.add(h, nk); portraits.push({ gr, h, f, nk, e: 0 }); }
    const fr = new T.Mesh(mergeGeometries([box(2.4, .28, .2, 0, 1.3, .08), box(2.4, .28, .2, 0, -1.3, .08), box(.28, 2.6, .2, -1.06, 0, .08), box(.28, 2.6, .2, 1.06, 0, .08), ...[-1, 1].flatMap(a => [-1, 1].map(b => new T.SphereGeometry(.24, 10, 8).translate(a * 1.1, b * 1.32, .14)))]), mGold); gr.add(fr); S.add(gr);
  }
  // Doors at the entrance, giant and shut.
  for (const x of [-1.55, 1.55]) { const o = add(new T.PlaneGeometry(3, 6, 3, 6).rotateY(Math.PI).translate(x, 3, HZ - .32), paintMat({ map: doorTex(), s: .5, streak: .4, ink: 0, emissive: '#2a1200' })); }
  add(mergeGeometries([box(.6, 6.4, .6, -3.4, 3.2, HZ - .3), box(.6, 6.4, .6, 3.4, 3.2, HZ - .3), box(7.8, .7, .8, 0, 6.5, HZ - .3)]), mTeal);
  // Candles.
  const candle = (x, y, z, h, r = 0) => { const o = norm(M.candle.clone(), h); o.traverse(q => { if (q.isMesh) q.material = candle.m ??= paintMat({ map: q.material.map, color: '#ffe0a0', s: 1.4, streak: .5, emissive: '#3a2004' }); }); o.position.set(x, y, z); o.rotation.y = r; S.add(o); for (const s of [-1, 0, 1]) { const off = new T.Vector3(s * .30 * h, h * (s ? .95 : 1.02), 0).applyAxisAngle(new T.Vector3(0, 1, 0), r); flames.push([x + off.x, y + off.y, z + off.z, .3 * Math.sqrt(h)]); } };
  for (const x of [-HX + .45, HX - .45]) for (let z = -14; z <= 14; z += 7) candle(x, 3.2, z, 1.3, Math.PI / 2);
  // Banquet tables.
  for (const x of [-5.4, 5.4]) {
    const z = 14.6, L = 5; tables.push([x, z, 1.1, L / 2 + .25]);
    add(box(1.5, .1, L, x, .98, z), mGold); add(mergeGeometries([box(1.7, .06, L + .2, x, 1.05, z), box(1.66, .62, L + .16, x, .74, z)]), paintMat({ color: '#efe0c2', col2: '#c9566a', s: .8, streak: .9 }));
    const gold = [], fr = {}; const goblet = (a, b, s) => gold.push(lathe([[.001, 0], [.13, 0], [.12, .02], [.025, .05], [.022, .17], [.09, .22], [.13, .32], [.12, .4], [.1, .4], [.07, .24], [.001, .23]], 14).scale(s, s, s).translate(a, 1.08, b));
    for (let i = 0; i < 9; i++) goblet(x + rr(-.65, .65), z + rr(-2.3, 2.3), rr(.8, 1.3));
    for (const dz of [-1.5, 0, 1.5]) { gold.push(lathe([[.001, 0], [.2, 0], [.05, .08], [.05, .2], [.42, .3], [.45, .34], [.001, .3]], 20).translate(x, 1.08, z + dz)); for (let i = 0; i < 26; i++) { const c = pick(['#d41a24', '#f0981a', '#6a1a6a', '#9ac22a', '#f4d03a']), r = rr(.07, .13), a = R() * 7, q = Math.sqrt(R()) * .33; (fr[c] ??= []).push(new T.SphereGeometry(r, 9, 7).translate(x + Math.cos(a) * q, 1.46 + (.36 - q) * rr(.2, 1.1), z + dz + Math.sin(a) * q)); } }
    add(mergeGeometries(gold), mGold); for (const c in fr) add(mergeGeometries(fr[c]), paintMat({ color: c, col2: '#3a0a20', s: 2.2, emissive: new T.Color(c).multiplyScalar(.08) }));
    candle(x, 1.08, z - .75, .95); candle(x, 1.08, z + .75, .95);
  }
  // Giant tilted goblet pouring into the pool.
  const gob = new T.Group(); gob.position.set(0, 7.3, 1); const gp = [[.001, -1.7], [.8, -1.7], [.75, -1.55], [.16, -1.3], [.14, -.7], [.3, -.6], [.14, -.5], [.6, -.25], [1.05, .3], [1.2, 1], [1.12, 1.35], [1.02, 1.32], [1.08, 1], [.9, .3], [.001, -.1]];
  const gm = new T.Mesh(lathe(gp, 40), paintMat({ color: '#f5ad22', col2: '#b8340f', s: .8, emissive: '#4a2204', side: T.DoubleSide })); gm.castShadow = true; gob.add(gm); gob.rotation.x = 1.95; S.add(gob);
  for (const s of [-1, 1]) { const ch = []; for (let i = 0; i < 22; i++) ch.push(new T.TorusGeometry(.11, .035, 6, 10).rotateY(i % 2 * 1.57).translate(s * 1.15, 7.2 + i * .16, 1.2)); add(mergeGeometries(ch), mGold, 0); }
  // Water.
  const wm = new T.ShaderMaterial({ uniforms: { ...U, col: { value: 1 } }, transparent: true, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);p.y+=.03*sin(p.x*2.+p.z*1.3);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform sampler2D uBr;uniform vec2 uBoil;uniform float uT,uDecay,uBlood;void main(){float T2=uT;vec2 p=w.xz;
      float a=texture2D(uBr,p*vec2(.16,.38)+vec2(T2*.02,T2*.045)).r,b=texture2D(uBr,p.yx*vec2(.12,.30)+vec2(-T2*.03,T2*.02)).r,g=texture2D(uBr,p*.07+T2*.008).g;
      float r=length(p-vec2(0.,3.4));float ring=.5+.5*sin(r*5.-T2*6.);ring*=exp(-r*.35);
      float k=a*b*2.2+ring*.35;vec3 c=mix(vec3(.004,.10,.13),vec3(.03,.50,.46),smoothstep(.25,.75,k));c=mix(c,vec3(.35,.95,.80),smoothstep(.78,1.15,k));c=mix(c,vec3(.02,.05,.20),smoothstep(.6,.8,g)*.5);
      c+=vec3(.7,.95,.85)*exp(-r*2.2)*(.5+a);{float bb=smoothstep(.0,.25,uBlood*1.45-.15-g*.55+.35*exp(-r*.4)*uBlood);c=mix(c,vec3(.55,.012,.02)*(.12+1.25*k*k),bb);}c+=vec3(.35,.05,.03)*smoothstep(3.6,4.6,abs(p.x))*.5;c=mix(c,vec3(.66,.58,.42)*(.5+.6*a),smoothstep(.25,.95,uDecay+g*.25-.1));
      gl_FragColor=vec4(c*.8,.92);}` });
  const water = new T.Mesh(new T.PlaneGeometry(P.x * 2, zl, 24, 40).rotateX(-Math.PI / 2).translate(0, -.12, zc), wm); S.add(water);
  const fallM = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: WARP + 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*vec4(warp((modelMatrix*vec4(position,1.)).xyz),1.);}',
    fragmentShader: `varying vec2 v;uniform sampler2D uBr;uniform float uT,uDecay,uBlood;void main(){float T2=uT;float a=texture2D(uBr,vec2(v.y*.5+T2*.55,v.x*1.+.2)).r,b=texture2D(uBr,vec2(v.y*.25+T2*.35,v.x*2.)).r;
      float k=a*.6+b*.6;vec3 c=mix(vec3(.01,.22,.24),vec3(.16,.80,.68),smoothstep(.42,.95,k));c*=.55+.75*sin(3.14*fract(v.x*2.));c=mix(c,vec3(.62,.01,.02)*(.25+1.1*k*k),smoothstep(.12,.5,uBlood));c=mix(c,vec3(.6,.52,.38),uDecay*.9);gl_FragColor=vec4(c,smoothstep(.22,.55,k)*.95);}` });
  const fp = []; for (let i = 0; i <= 26; i++) { const t = i / 26; fp.push(new T.Vector3(0, 6.75 - 6.95 * Math.pow(t, 1.7), 2.25 + 1.2 * Math.pow(t, .55))); }
  const fg = new T.TubeGeometry(new T.CatmullRomCurve3(fp), 40, .42, 14); { const u = fg.attributes.uv; for (let i = 0; i < u.count; i++) { const a = u.getX(i), b = u.getY(i); u.setXY(i, b, 1 - a); } } S.add(new T.Mesh(fg, fallM));
  // Dais, throne halo of giant cutlery, curtains, and the king.
  const dG = [], dT = []; for (let i = 0; i < 4; i++) { dG.push(box(13 - i * .9, .25, 6.6 - i * .75, 0, .125 + i * .25, -HZ + 3.3 - i * .375)); dT.push(box(13.06 - i * .9, .05, 6.66 - i * .75, 0, .235 + i * .25, -HZ + 3.3 - i * .375)); }
  add(mergeGeometries(dG), paintMat({ color: '#8f0f16', col2: '#3a0614', s: .5 })); add(mergeGeometries(dT), mGold, 0);
  const king = new T.Group(); king.position.set(0, 1, -HZ + 3.1); S.add(king);
  const kg = M.wash.clone(); kg.traverse(q => { if (q.isMesh) { q.castShadow = true; q.material = paintMat({ color: '#ffffff', s: .0011, streak: .8, fleck: .8, side: T.DoubleSide, emissive: '#140a02', body: `
    float hY=vO.y/3670.+.5;float fo=smoothstep(.47,.50,hY+.04*(b2.g-.5));vec3 kc=mix(mix(vec3(.42,.01,.02),vec3(.75,.30,.03),smoothstep(.55,.62,b2.g)),vec3(.015,.06,.34),fo);float br=smoothstep(.35,.7,sin(hY*230.+b2.r*2.))*fo*smoothstep(330.,270.,abs(vO.x));kc=mix(kc,vec3(1.,.55,.05),max(br,smoothstep(.76,.78,hY)*step(abs(vO.x),420.)*step(hY,.82)));kc=mix(kc,vec3(.9,.62,.5),step(520.,abs(vO.x))*fo*step(.5,b2.r));kc=mix(vec3(.01,.22,.18),kc,smoothstep(.13,.15,hY));diffuseColor.rgb=kc;` }); } });
  const KH = 6.6, body = norm(kg, KH); king.add(body);
  const head = new T.Group(); head.position.set(-.02, KH * .90, .5); king.add(head);
  const km = mask({ nose: 1.5, chin: 1.5, brow: 1.4, cheek: 1.4, s: 1.6, skin: ['#f6e2c8', '#fff6e6', '#f0b8a0', '#e08a78'] }); km.scale.setScalar(.72); km.castShadow = true; head.add(km);
  const eyeT = tex(canvas(256, 256, g => { scrub(g, 0, 0, 256, 256, ['#fffbee', '#f4e6d0'], 40, 40, 9, 0, 3); g.save(); g.translate(64, 128); for (const [r, c] of [[34, '#0c1a3a'], [30, '#1c86d8'], [22, '#4ac0f0'], [14, '#05060a']]) { g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, r * .55, r, 0, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(-7, -13, 5, 0, 7); g.fill(); g.restore(); g.strokeStyle = '#c02030'; g.lineWidth = 1.2; for (let i = 0; i < 26; i++) { g.beginPath(); g.moveTo(pick([10, 118]), rr(60, 190)); g.lineTo(64 + pick([-30, 30]), 128 + rr(-26, 26)); g.stroke(); } }));
  const eyes = [-1, 1].map(s => { const e = new T.Mesh(new T.SphereGeometry(.115, 20, 16).rotateY(0), paintMat({ map: eyeT, s: 1, streak: .1, fleck: 0, ink: .6, emissive: '#2a2622' })); e.geometry.rotateY(-Math.PI / 2 + Math.PI); e.position.set(s * .215, .115, .47); head.add(e); return e; });
  const lids = [-1, 1].map(s => { const e = new T.Mesh(new T.SphereGeometry(.128, 18, 10, 0, 6.3, 0, 1.6), paintMat({ color: '#a8586a', s: 3, ink: .4 })); e.position.set(s * .215, .115, .465); head.add(e); return e; });
  const cr = []; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; cr.push(new T.ConeGeometry(.11, i % 2 ? .5 : .85, 5).translate(0, i % 2 ? .5 : .66, 0).rotateX(.18).translate(0, 0, .5).rotateY(a), new T.SphereGeometry(.075, 8, 6).translate(0, .28, .56).rotateY(a)); }
  cr.push(new T.CylinderGeometry(.53, .5, .3, 28, 1, true).translate(0, .27, 0)); const crown = new T.Mesh(mergeGeometries(cr.map(g => g.index ? g : g)), paintMat({ color: '#ffb81e', col2: '#d8290f', s: 1.6, emissive: '#4a2604', side: T.DoubleSide })); crown.position.set(0, .48, -.08); crown.rotation.x = -.12; crown.castShadow = true; head.add(crown);
  const wig = []; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) wig.push(new T.SphereGeometry(.2, 12, 9).scale(1, .75, 1).translate(s * (.56 + .07 * Math.sin(i)), .38 - i * .23, -.12 - .02 * i)); wig.push(new T.SphereGeometry(.68, 20, 14).scale(.95, .95, .8).translate(0, .12, -.28)); const wm2 = new T.Mesh(mergeGeometries(wig), paintMat({ color: '#e8e2d8', col2: '#6a9ab0', s: 2.2, streak: 1 })); wm2.castShadow = true; head.add(wm2);
  const beads = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), paintMat({ color: '#e8b49a', col2: '#8a1420', s: .9, streak: 1, fleck: .4 }), 64); beads.castShadow = true; beads.frustumCulled = false; beads.count = 0; king.add(beads);
  const rays = new T.Group(); rays.position.set(0, 6.1, -1.55); king.add(rays); const fork = [], knife = [];
  for (let i = 0; i < 19; i++) {
    const a = (i / 18 - .5) * 4.0, big = i % 2, parts = big ? [box(.17, 2.1, .07, 0, 1.9, 0), box(.5, .16, .07, 0, 2.95, 0), ...[-.2, -.067, .067, .2].map(x => box(.075, .85, .06, x, 3.4, 0))] : [box(.16, 1.5, .08, 0, 1.6, 0), new T.CylinderGeometry(.03, .2, 2, 8).scale(1, 1, .25).translate(.05, 3.3, 0)];
    (big ? fork : knife).push(...parts.map(g => g.index ? g : g).map(g => g.rotateZ(-a)));
  }
  for (const [g, c, d] of [[fork, '#ffc227', '#d2420c'], [knife, '#f28a14', '#8a0f14']]) { const o = new T.Mesh(mergeGeometries(g), paintMat({ color: c, col2: d, s: .7, emissive: '#3a1a02' })); o.castShadow = true; rays.add(o); }
  const cur = []; for (const s of [-1, 1]) { const g = new T.PlaneGeometry(4.6, 9.6, 40, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), n = (y + 4.8) / 9.6, pin = 1 - .62 * Math.exp(-Math.pow((n - .38) / .22, 2)); p.setXYZ(i, (x + 2.3) * pin * s + -s * 0, y, Math.sin(x * 7) * .16 * pin + .2); } g.computeVertexNormals(); cur.push(g.translate(-s * 7.6 + (s > 0 ? 0 : 0), 4.9, -HZ + .4)); }
  add(mergeGeometries(cur), paintMat({ color: '#5a0f5e', col2: '#c21a4a', s: .5, side: T.DoubleSide }));
  // Flames and light.
  const fc = canvas(64, 128, g => { const q = g.createRadialGradient(32, 84, 2, 32, 80, 42); q.addColorStop(0, '#fff8d8'); q.addColorStop(.3, '#ffc94a'); q.addColorStop(.6, '#f0641a'); q.addColorStop(1, 'rgba(160,10,0,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(32, 2); g.quadraticCurveTo(66, 84, 32, 124); g.quadraticCurveTo(-2, 84, 32, 2); g.fill(); });
  const ft2 = new T.CanvasTexture(fc); ft2.colorSpace = T.SRGBColorSpace; const fm = new T.SpriteMaterial({ map: ft2, transparent: true, depthWrite: false, color: new T.Color(2.4, 2, 1.6) });
  const fs = flames.map(f => { const s = new T.Sprite(fm); s.position.set(f[0], f[1], f[2]); s.scale.set(f[3] * .55, f[3], 1); s.center.set(.5, .15); S.add(s); return s; });
  return { statues, portraits, beads, rest: head.position.clone(), king, head, km, eyes, lids, crown, rays, gob, fs, eyeWhite: null };
}

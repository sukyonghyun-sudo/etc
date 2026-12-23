// Guests: gentlemen in tailcoats, ladies in evening gowns, two uninvited men, and the never-ending waltz.
import { thin } from './lod.js';
import { cloakGeometry, cloakMaterial } from './cloak.js';
import * as T from 'three';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
import { paintMat, rr } from './paint.js';
import { shroud, halfMask } from './flesh.js';
import { LORDS, LADIES } from './case.js';
import { blobShadow, POOL } from './hall.js';
import { Rig, waltz } from './motion.js';
import { make, nerves, Face, folk, grips, headForm, lighter, hasHair, throat, front, one } from './people.js';

// Every suspect has a readable headdress, mask and coat; no two share all three.
const COATC = [['#16286a', '#081026'], ['#650b14', '#230409'], ['#16401f', '#081a0e'], ['#3c1a58', '#140820'], ['#6e6b67', '#322f2c']];
const CAST = [['tall', 0, 0], ['bowl', 1, 1], ['long', 2, 2], ['bare', 3, 3], ['tall', 1, 4], ['bowl', 0, 3], ['long', 3, 0], ['bare', 2, 1], ['tall', 2, 3], ['bowl', 3, 2]];
// The ladies, by the same three things: how the hair is worn, the mask, the colour of the gown.
const DAMES = [['bun', 1, 0], ['long', 0, 1], ['bun', 3, 4], ['long', 1, 3], ['bun', 0, 2], ['bun', 2, 4], ['bare', 2, 0], ['tall', 3, 1]];
// The man under the hat, mask and coat: complexion, how much colour is left in it, eyes, bow tie, flower, order worn (0 none 1 watch chain 2 sash and star 3 medals), blood on the linen.
// Hat, mask and coat are the clues; everything here only keeps two people from being taken for one.
const MEN = [
  { beard: 1.8, tint: [.98, .95, .92], sat: .70, iris: '#5b7078', tie: 'white', rose: '#5c0408', order: 1, stain: 0 }, // 모르칸트
  { beard: 3, tint: [1.0, .90, .84], sat: .90, iris: '#5a4322', tie: 'black', order: 0, stain: .5 }, // 벨그라브
  { beard: 2, tint: [.90, .93, .92], sat: .55, iris: '#93a9b2', tie: 'white', order: 2, stain: 0 }, // 오스테르
  { tint: [1.0, .94, .89], tint2: [.72, .78, .78], sat: .80, iris: '#3f5a3a', tie: 'wine', rose: '#c9bfae', order: 0, stain: .6 }, // 루비네
  { beard: 4, tint: [.95, .87, .78], sat: .85, tie: 'black', order: 0, stain: 1 }, // 카스팔
  { beard: 1, tint: [1.02, .88, .82], sat: .95, iris: '#7d8f98', tie: 'black', order: 3, stain: .4 }, // 드레몽
  { tint: [.95, .94, .88], sat: .62, iris: '#6c7a80', tie: 'white', order: 0, stain: 0 }, // 발타자르
  { beard: 4.45, tint: [.60, .43, .33], sat: .95, socket: .35, iris: '#2a1a0e', tie: 'black', order: 1, stain: .7 }, // 녹스
  { beard: 3.7, tint: [1.02, .92, .87], sat: .85, iris: '#4a3a22', tie: 'white', rose: '#5c0408', order: 1, stain: .3 }, // 페로
  { tint: [.96, .92, .88], sat: .70, tie: 'wine', rose: '#2a2226', order: 0, stain: .5 }, // 실뱅
  { tint: [.66, .70, .70], sat: .45, socket: .9, iris: '#a9b8bc', tie: 'black', order: 0, stain: 1 }, { tint: [.70, .72, .70], sat: .45, socket: 1.0, iris: '#b4c0c2', tie: 'black', order: 0, stain: 1 },
  { beard: 4.25, tint: [1.0, .94, .88], sat: .85, iris: '#4b3a24', tie: 'black', order: 0, stain: 0, burn: 1 }]; // 당신
// Complexion, eyes, hair dressed how, gown, its shadow, a second cloth, lace, ribbon, buttons, gloves (and how high), pattern (0 satin 1 stripes 2 beads 3 lace), necklace.
const WOMEN = [
  { tint: [.92, .92, .92], sat: .60, gown: '#15265f', dark: '#070d22', second: '#0d1740', lace: '#2a2f48', button: '#3a3a44', pat: 0, neck: 'jet' }, // 이졸데
  { tint: [1.0, .93, .89], sat: .80, iris: '#4f5b3a', gown: '#7a0d18', dark: '#200308', second: '#4c0710', lace: '#1a0c0e', glove: '#0b0a0c', top: .232, pat: 0, neck: 'none' }, // 클로에
  { tint: [.97, .94, .89], sat: .70, iris: '#5c6a70', dress: 'veil', gown: '#8f8c88', dark: '#3c3a3a', lace: '#b9b6b0', ribbon: '#2a2426', glove: '#8f877c', pat: 3, neck: 'key' }, // 베아트리체
  { tint: [1.0, .91, .85], sat: .85, iris: '#6f8a72', dress: 'plume', gown: '#3b1c54', dark: '#0f0718', pat: 1, glove: '#0b0a0c', neck: 'jet' }, // 로잘리
  { tint: [.98, .93, .88], tint2: [.74, .78, .76], sat: .72, iris: '#4a6470', gown: '#1a4a26', dark: '#08160c', second: '#12341c', lace: '#a59d8e', ribbon: '#0c1814', pat: 0, neck: 'cameo' }, // 오필리
  { tint: [1.0, .93, .88], sat: .70, iris: '#6a5636', gown: '#6b6866', dark: '#262424', second: '#45423f', lace: '#a8a39a', ribbon: '#1c1a1a', button: '#3a3430', pat: 3, neck: 'rows' }, // 마르고
  { tint: [.60, .43, .33], sat: .95, socket: .35, iris: '#2c1c10', dress: 'band', gown: '#132a5c', dark: '#050a16', second: '#0c1a3c', lace: '#30406a', glove: '#0b0a0c', top: .232, pat: 2, neck: 'garnet' }, // 셀레스트
  { tint: [.93, .93, .94], sat: .55, gown: '#74121f', dark: '#22060b', second: '#5c0e19', lace: '#a89490', button: '#1c0a0c', pat: 1, glove: '#1a0c0e', neck: 'cameo' }, // 비비안
  { tint: [1.0, .94, .90], sat: .85, iris: '#5a7078', dress: 'wreath', gown: '#6c5c20', dark: '#221b08', second: '#4a3f14', lace: '#c9bd9a', ribbon: '#2a2008', glove: '#a59d8e', top: .232, pat: 0, neck: 'pearl' }]; // 아델
const lathe = (P, n = 40) => new T.LatheGeometry(P.map(p => new T.Vector2(...p)), n);

// Hats in units of the head they were made for.
const felt = c => paintMat({ color: c, col2: '#2c2022', s: .5, streak: .4, fleck: .02, rough: .66, sheen: .4, relief: .03, side: T.DoubleSide }), band = c => paintMat({ color: c, s: 1, streak: .3, fleck: 0, rough: .36, relief: .03, side: T.DoubleSide });
const brim = (g, up) => { const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), r = Math.hypot(x, z); if (r > .98) p.setY(k, p.getY(k) + up * (r - .98) * Math.pow(Math.sin(Math.atan2(x, z)), 2) * 2 - .1 * (r - .98)); } g.scale(.86, 1, 1.05).computeVertexNormals(); return g; };
const hats = {
  tall() { const o = new T.Group(); o.add(new T.Mesh(brim(lathe([[.95, .02], [1.38, .02], [1.41, .05], [1.38, .08], [1.0, .09], [.96, .3], [.95, .8], [.99, 1.3], [1.03, 1.42], [1.0, 1.46], [.001, 1.48]], 56), .5), felt('#131217')), new T.Mesh(lathe([[1.0, .1], [.975, .34]], 56).scale(.86, 1, 1.05), band('#3a3338'))); return o; },
  bowl() { const o = new T.Group(); o.add(new T.Mesh(brim(lathe([[.95, .02], [1.30, .03], [1.35, .09], [1.30, .1], [1.0, .08], [1.0, .35], [.97, .52], [.90, .68], [.78, .81], [.60, .90], [.36, .955], [.001, .975]], 56), .55), felt('#1d1715')), new T.Mesh(lathe([[1.02, .09], [1.02, .27]], 56).scale(.86, 1, 1.05), band('#0c0a0c'))); return o; },
};
// `r`: [middle, half width, half depth] of the skull where the hat sits; `a` how much hair or cloth lies between.
const hatFor = (k, r, a) => { const h = hats[k] ? hats[k]() : new T.Group(); h.scale.set((r[1] + a) / .817, 1, (r[2] + a) / .9975); h.scale.y = (h.scale.x + h.scale.z) * .51; h.position.set(0, .40, r[0]); h.rotation.x = -.10; h.traverse(o => { if (o.isMesh) o.castShadow = true; }); return h; };

// One figure on its bones: skin, hair and clothes, and a stiff group for whatever is worn on the head.
class Guest extends Rig {
  constructor(n, o) {
    const f = folk(n), lady = f.sex == 'lady'; super(f.sex); this.n = n; this.S = f.S; this.org = f.org; const b = this.b;
    this.gore = one(0); this.cut = one(0); this.sway = one(new T.Vector3()); this.press = one(0); this.grasp = { L: one(new T.Vector3()), R: one(new T.Vector3()) }; this.want = { L: [0, 0, 0], R: [0, 0, 0] }; this.neckY = lady ? 1.452 : 1.572;
    const hd = this.joint('hd'); this.face = new T.Group(); this.face.position.set(...f.org).sub(hd); b.hd.add(this.face); this.wear = new T.Group(); this.wear.scale.setScalar(f.S); this.face.add(this.wear);
    this.fc = new Face(f.kind); this.mask = new T.Object3D(); this.face.add(this.mask); Object.assign(this.mask, { fx: this.fc.fx, lim: this.fc.lim, fine: [] });
    this.U = nerves(this.fc, lady, { L: this.grasp.L, R: this.grasp.R, gore: this.gore, cut: this.cut, neck: this.neckY, sway: this.sway, press: this.press });
    this.flesh = [this.hang(make.skin(n, this.U, { ...o, brim: /tall|bowl/.test(f.hat) ? 1 : 0 }))]; if (hasHair(n) && !o.bald) this.flesh.push(this.hang(make.hair(n, this.U, f.hair, o.brow || f.hair)));
    this.hands = [b.rh, b.lh, b.hd]; this.sh = blobShadow(this.lord ? .5 : .62); this.o.add(this.sh);
  }
  joint(k) { return new T.Vector3().setFromMatrixPosition(this.sk.boneInverses[this.sk.bones.indexOf(this.b[k])]).negate(); }
  hang([g, mat]) { const m = new T.SkinnedMesh(g, mat); m.bind(this.sk, new T.Matrix4()); m.castShadow = m.receiveShadow = true; m.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 2.4); thin(m, lighter(g)); this.o.add(m); return m; }
  pose(kind, t, look, dt = .016) {
    super.pose(kind, t, look, dt); const w = kind == 'waltz' ? this.hold : 0; this.press.value = w;
    if (w > .5 && !this.palm) { this.palm = 1; this.want.L = this.lord ? [.52, 0, 0] : [.12, 0, .10]; this.want.R = this.lord ? [.10, .15, 0] : [.42, 0, 0]; } else if (w < .3 && this.palm) { this.palm = 0; this.want.L = [0, 0, 0]; this.want.R = [0, 0, 0]; this.grab(); if (this.blade?.visible) this.arms(true); } // his left closes round her right; his other lies flat on her back
    this.alive(dt);
  }
  // Fingers close and faces move a little after the arms do.
  alive(dt) { const k = dt >= 1 || dt <= 0 ? 1 : 1 - Math.exp(-dt * 12); for (const s of ['L', 'R']) { const v = this.grasp[s].value, w = this.want[s]; v.x += (w[0] - v.x) * k; v.y += (w[1] - v.y) * k; v.z += (w[2] - v.z) * k; } this.fc.live(dt); }
  // A body without its head: the neck ends in a cut, and nothing above it is drawn.
  behead(on) { this.cut.value = on ? 1 : 0; this.face.visible = !on; if (this.flesh[1]) this.flesh[1].visible = !on; }
  // Close or open a hand; `open` spreads the fingers, `point` stretches one.
  fist(right, on, open = 0, point = 0) { this.want[right ? 'R' : 'L'] = [on ? 1 : 0, open, point]; }
  // Lay `o` in a closed hand, its own +y along the grip: toward the thumb, or out past the little finger when `under`.
  put(o, right, under = false, at = 0) {
    const { at: c, ax: a } = grips(!this.lord, right), y = new T.Vector3(...a).multiplyScalar(under ? -1 : 1), x = new T.Vector3(0, -1, 0).addScaledVector(y, y.y).normalize(), z = new T.Vector3().crossVectors(x, y); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); o.position.set(...c).addScaledVector(y, -at); this.b[right ? 'rh' : 'lh'].add(o);
  }
  arms(on) { if (this.blade) { this.blade.visible = on; if (on && this.cup) this.cup.visible = false; this.fist(true, on || !!(this.cup?.visible && this.hand)); } }
  // A coupe of something dark, held in whichever hand the case says they use.
  glass() { const g = this.cup = new T.Group(), [a, b, c, d] = VESSEL(); for (const [q, m] of [[a, b], [c, d]]) { const o = new T.Mesh(q, m); o.castShadow = q == c; g.add(o); } this.grab(); }
  grab() { if (!this.cup) return; const g = this.cup; g.scale.setScalar(1); this.put(g, !!this.hand, false, .046); this.fist(true, !!this.hand); this.fist(false, !this.hand); }
  // The head as a thing of its own: the same skin, hair and mask on bones that no longer belong to anybody. It goes on looking.
  sever() {
    if (!this.off) {
      const p = this.off = new T.Group(), inv = this.sk.boneInverses, o = new T.Vector3(...this.org), sk = new T.Skeleton(inv.map(m => { const b = new T.Bone(); b.position.setFromMatrixPosition(m).negate().sub(o); p.add(b); return b; }), inv), W = this.wear.clone(); p.add(W);
      this.flesh.forEach((m, i) => { const w = { ...this.U, uCut: one(-1) }, q = new T.SkinnedMesh(m.geometry, i ? make.hair(this.n, w, folk(this.n).hair, this.look0?.brow || folk(this.n).hair)[1] : make.skin(this.n, w, this.look0)[1]); q.bind(sk, new T.Matrix4()); q.castShadow = true; q.boundingSphere = new T.Sphere(new T.Vector3(), .6); p.add(q); });
    }
    this.off.scale.setScalar(this.o.scale.y); this.lie = (this.org[1] - this.neckY) * this.o.scale.y + .062; return this.off;
  }
}
// A wine glass: it only adds light, along its edges, and two thirds of it is a red that is black where it is deep.
let CUP; const VESSEL = () => CUP ??= [lathe([[.001, 0], [.031, .0015], [.033, .003], [.012, .006], [.0045, .012], [.0036, .030], [.0036, .078], [.0052, .086], [.018, .092], [.031, .104], [.038, .120], [.0395, .136], [.036, .156], [.0325, .168], [.0318, .1685], [.0345, .156], [.038, .136], [.0365, .120], [.030, .106], [.018, .095], [.001, .092]], 36),
  paintMat({ color: '#ffffff', s: 6, streak: 0, fleck: 0, rough: .05, relief: 0, side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, cap: 1.6, body: '{float f=1.-abs(dot(normalize(vViewPosition),normalize(vNormal)));diffuseColor=vec4(vec3(.36,.38,.39)*(.03+pow(f,3.2)),1.);}' }),
  lathe([[.001, .0935], [.0175, .0965], [.0292, .1075], [.0352, .121], [.0365, .134], [.0364, .1385], [.0345, .1392], [.001, .1390]], 32), paintMat({ color: '#2a0208', s: 6, streak: 0, fleck: 0, rough: .07, relief: 0, side: T.DoubleSide, cap: .9, body: '{float f=pow(1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),1.6);diffuseColor.rgb=mix(vec3(.010,.0004,.0012),vec3(.17,.004,.011),f);}' })];
const TIE = { black: [.012, .011, .015], white: [.60, .57, .50], wine: [.13, .006, .014] }, VEST = { black: [.019, .018, .023], white: [.52, .50, .45], wine: [.060, .012, .018] };
const dye = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => c[i % 3]), 3)); return g; }, GOLD = [.62, .44, .15];
// A flower in the buttonhole, a watch chain, a star or a row of medals, pinned to the chest of the coat as it was cut for this man.
function trinkets(n, o) {
  const L = [], at = (x, y, d = 0) => [x, y, front(n, x, y) + d];
  if (o.rose) { const [x, y, z] = at(.088, 1.405, .006), c = new T.Color(o.rose), C = k => [c.r * k, c.g * k, c.b * k]; for (let k = 0; k < 13; k++) { const a = k * 2.4, r = .0022 + .0011 * k, g = new T.SphereGeometry(.0068 + .00045 * k, 8, 6, 0, 6.283, 0, 1.75).scale(1, 1, .55).rotateX(-.9 + .055 * k).rotateZ(a).translate(-Math.sin(a) * r, Math.cos(a) * r, .0085 - .00055 * k); L.push(dye(g.translate(x, y, z), C(1.9 - .11 * k))); } for (const s of [-1, 1]) L.push(dye(new T.SphereGeometry(.010, 8, 5).scale(.55, 1.5, .16).rotateZ(s * .9 + 2.6).translate(x + s * .011, y - .013, z - .002), [.02, .055, .022])); }
  if (o.order == 1) { const P = []; for (let k = 0; k <= 20; k++) { const t = k / 20, x = -.006 + .088 * t, y = 1.150 + .004 * t - .030 * 4 * t * (1 - t); P.push(new T.Vector3(...at(x, y, .004))); } const c = new T.CatmullRomCurve3(P); for (let k = 0; k < 34; k++) { const p = c.getPointAt(k / 33), d = c.getTangentAt(k / 33), g = new T.TorusGeometry(.0026, .0008, 5, 9).scale(1.35, 1, 1); if (k % 2) g.rotateX(1.57); L.push(dye(g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), d)).translate(p.x, p.y, p.z), GOLD)); } }
  if (o.order == 2) { const [x, y, z] = at(.098, 1.285, .004); for (let k = 0; k < 8; k++) for (const s of [0, 1]) L.push(dye(new T.ConeGeometry(s ? .0042 : .0062, s ? .021 : .030, 4).scale(1, 1, .4).translate(0, s ? .011 : .015, 0).rotateZ((k + s * .5) * .7854).translate(x, y, z), s ? [.50, .50, .48] : GOLD)); L.push(dye(new T.SphereGeometry(.0085, 12, 8).scale(1, 1, .5).translate(x, y, z + .003), [.26, .010, .018])); }
  if (o.order == 3) for (let k = 0; k < 3; k++) { const x = .066 + .024 * k, [, y, z] = at(x, 1.372 - .004 * k, .004), R = [[.26, .016, .024], [.040, .060, .18], [.30, .27, .20]][k]; L.push(dye(new T.BoxGeometry(.017, .030, .0016).translate(x, y, z), R), dye(new T.BoxGeometry(.005, .0302, .002).translate(x, y, z), [.42, .38, .28]), dye(new T.CylinderGeometry(.0105, .0105, .0022, 18).rotateX(1.571).translate(x, y - .026, z + .001), GOLD), dye(new T.SphereGeometry(.0055, 10, 7).scale(1, 1, .4).translate(x, y - .026, z + .003), [.40, .28, .10])); }
  if (!L.length) return null; const m = new T.Mesh(mergeGeometries(L), trinkets.m ??= paintMat({ color: '#ffffff', vertexColors: true, s: 9, streak: .15, fleck: 0, rough: .5, relief: 0, side: T.DoubleSide, body: '{float g=step(diffuseColor.b*2.6,diffuseColor.r)*step(.36,diffuseColor.r)+step(.47,diffuseColor.b);oM=g;oR=mix(.62,.26,g);}' })); m.castShadow = true; return m;
}
export class Lord extends Guest {
  constructor(i, you) {
    const n = you ? 12 : i > 9 ? i - 2 : i, o = MEN[n], beast = !you && i > 9; super(n, o); this.look0 = o; const [hatN, faceN, coatN] = this.id = you || beast ? ['bare', null, 4] : CAST[i], f = folk(n);
    this.hang(make.suit(n, this.U, { coat: beast ? ['#0e0d11', '#050507'] : you ? ['#18171c', '#0a0a0c'] : COATC[coatN], tie: TIE[o.tie], vest: VEST[o.tie], order: o.order, stain: o.stain }));
    if (!you && !beast) { const h = headForm(n); this.half = halfMask(h, faceN, this.gore, hats[hatN] ? .37 : 1); this.U.uMk.value.set(...f.org, f.S); this.wear.add(this.half); this.mask.stiff = 1; }
    this.hat = hatFor(hatN, f.ring, .045); this.wear.add(this.hat); const t = trinkets(n, o); if (t) { t.position.copy(this.joint('sp')).negate(); this.b.sp.add(t); }
  }
}
// The killer at work: grave linen corded over the mask, and over everything a hooded cloak to the floor. The figure inside is always the same one, so nothing about it can be told apart: not a man from a woman, not one guest from another.
const hi = new T.Vector3(), lo = new T.Vector3();
export class Shade extends Guest {
  constructor() {
    const o = { tint: [.80, .78, .74], sat: .5, socket: 1.1, iris: '#a7b6ba', glove: '#17110e', top: 0, bald: 1 }; super(12, o); this.look0 = o; this.hang(make.suit(12, this.U, { coat: ['#19181e', '#08080b'], tie: TIE.black, vest: VEST.black, stain: 1 })); this.sh.visible = false; this.gore.value = .5;
    const f = folk(12), h = headForm(12); this.cloth = shroud(h, this.gore); this.wear.add(this.cloth); this.U.uVeil.value = 1; this.fist(true, true);
    this.slid = new T.Vector2(); this.hang([cloakGeometry(k => this.joint(k), k => this.sk.bones.indexOf(this.b[k])), cloakMaterial(this.U, one(this.slid))]);
    // Whoever he is tonight, he is the same black shape: no hat, no hair, no colour. Light only catches his edge from behind; the linen shows once he is near enough to touch.
    this.far = { value: new T.Vector2(1.25, 2.9) }; this.rim = { value: new T.Color(.17, .23, .36) }; this.o.traverse(m => { if (m.isMesh) shadowed(m.material, this.far, this.rim); });
  }
  // A wide sleeve falls to the elbow when the arm is lifted.
  pose(kind, t, look, dt = .016) {
    super.pose(kind, t, look, dt); if (!this.slid) return; const b = this.b, k = dt >= 1 || dt <= 0 ? 1 : 1 - Math.exp(-dt * 9), up = (f, h) => T.MathUtils.smoothstep((b[h].getWorldPosition(hi).y - b[f].getWorldPosition(lo).y) / .30, -.2, .75);
    this.slid.x += (up('lf', 'lh') - this.slid.x) * k; this.slid.y += (up('rf', 'rh') - this.slid.y) * k;
  }
}
// Turns a finished material into a silhouette between two distances from the eye.
function shadowed(m, far, rim) {
  if (!m.onBeforeCompile || m.userData.shadowed) return; m.userData.shadowed = 1; const f = m.onBeforeCompile, k = m.customProgramCacheKey?.bind(m); m.customProgramCacheKey = () => (k?.() ?? '') + 'shadowed';
  m.onBeforeCompile = (sh, r) => { f.call(m, sh, r); sh.uniforms.uFar = far; sh.uniforms.uRim = rim; sh.fragmentShader = 'uniform vec2 uFar;uniform vec3 uRim;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `{float q=smoothstep(uFar.x,uFar.y,length(vViewPosition)),e;vec3 sn=normalize(vNormal)*faceDirection;e=max(0.,dot(sn,normalize(vec3(-.42,.62,-.66))));outgoingLight=mix(outgoingLight,min(outgoingLight*.035,vec3(.02))+uRim*(e*e*3.+.05*pow(1.-abs(dot(sn,normalize(vViewPosition))),3.))*(gl_FrontFacing?1.:.16),q);}
#include <opaque_fragment>`); };
}
// Jewels. On a bare neck they lie on the skin; over a high collar, on the cloth. `r(a, y)`: how far out the skin is; `f(x, y)`: how far forward the cloth.
const strand = (r, n, w, y, sag) => Array.from({ length: n }, (_, k) => { const a = k / n * 6.283, h = y - sag * (.5 + .5 * Math.cos(a)) ** 2 + .008 * (.5 - .5 * Math.cos(a)), [q, z] = r(a, h); return new T.SphereGeometry(w, 9, 7).translate(Math.sin(a) * (q + w * .75), h, z + Math.cos(a) * (q + w * .75)); });
const hung = (f, n, w, x0, y0, y1, k = 1) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1) * 2 - 1, x = x0 * Math.sin(u * 1.5708), y = y1 + (y0 - y1) * Math.abs(u) ** (2.2 * k); return new T.SphereGeometry(w, 7, 6).translate(x, y, f(x, y) + w * .7); });
const brooch = (f, y) => { const z = f(0, y); return [new T.SphereGeometry(.0135, 18, 12).scale(1, 1.3, .38).translate(0, y, z + .004), new T.TorusGeometry(.0145, .0022, 6, 26).scale(1, 1.3, 1).translate(0, y, z + .004)]; };
const NECK = { // [shapes, colour, shine, metal]
  pearl: r => [[...strand(r, 34, .0048, 1.482, .006), ...strand(r, 34, .0048, 1.472, .008), ...strand(r, 34, .0050, 1.462, .010)], '#d8cdb8', .18, 0], garnet: r => [[...strand(r, 34, .0046, 1.478, .006), ...strand(r, 34, .0054, 1.466, .010)], '#5c030d', .08, 0],
  cameo: (r, f) => [brooch(f, 1.432), '#9a8f7c', .3, .2], jet: (r, f) => [brooch(f, 1.434), '#0c090c', .16, 0], rows: (r, f) => [[...hung(f, 44, .0046, .066, 1.418, 1.335), ...hung(f, 54, .0046, .070, 1.416, 1.285)], '#d8cdb8', .18, 0],
  key: (r, f) => { const Y = 1.262, Z = f(0, Y) + .007; return [[...hung(f, 70, .0021, .060, 1.424, Y + .018, .8), new T.TorusGeometry(.0105, .0028, 7, 18).translate(0, Y, Z), new T.CylinderGeometry(.0030, .0030, .050, 9).translate(0, Y - .036, Z), new T.BoxGeometry(.0145, .0052, .0038).translate(.0078, Y - .056, Z), new T.BoxGeometry(.0115, .0052, .0038).translate(.0062, Y - .046, Z)], '#a2713c', .30, .85]; },
};
export class Lady extends Guest {
  constructor(i) {
    const n = 13 + i, o = WOMEN[i]; super(n, o); this.look0 = o; this.hang(make.gown(n, this.U, o)); const f = folk(n), R = f.ring;
    const add = (L, m) => { const q = new T.Mesh(mergeGeometries(L.map(g => g.index ? g.toNonIndexed() : g)), m); q.castShadow = true; this.wear.add(q); return q; }, cloth = c => paintMat({ color: c, col2: '#0a0709', s: 2, streak: .5, fleck: .02, rough: .6, sheen: .3, side: T.DoubleSide });
    // A short net veil that hides nothing, black plumes, a jewelled band, or a wreath of dead roses.
    if (o.dress == 'veil') { const v = new T.SphereGeometry(1, 32, 22, .55, Math.PI - 1.1, .50, 1.32).scale(R[1] + .16, 1.14, R[2] + .16).translate(0, .02, R[0]); this.wear.add(new T.Mesh(v, paintMat({ color: '#08070a', s: 1, streak: 0, fleck: 0, side: T.DoubleSide, body: '{vec2 q=vec2(atan(vO.x,vO.z)*11.,vO.y*10.);vec2 a=abs(fract(vec2(q.x+q.y,q.x-q.y))-.5);float w=min(a.x,a.y),k=smoothstep(.13,.05,length(a));if(w>.050&&k<.5&&vO.y>-.42+.03*sin(vO.x*30.))discard;}' }))); }
    if (o.dress == 'plume') add([-.34, 0, .3].map((q, k) => { const h = .98 + .13 * k, g = new T.PlaneGeometry(.36, h, 8, 16), p = g.attributes.position; for (let n = 0; n < p.count; n++) { const u = p.getY(n) / h + .5, x = p.getX(n) * Math.sin(3.1416 * Math.min(1, .12 + .86 * u) ** 1.2) * (1 + .12 * Math.sin(u * 70)); p.setXYZ(n, x + .42 * u * u, u * h * (1 - .18 * u), -.9 * x * x - .12 * u); } g.computeVertexNormals(); return g.rotateZ(-.18 + q * .9).translate(R[1] * .72, .80, R[0] - .18 - .07 * k); }), cloth('#0b090d'));
    if (o.dress == 'band') add([new T.TorusGeometry(1, .035, 6, 52).scale(R[1] + .10, R[2] + .12, 1.4).rotateX(1.42).translate(0, .52, R[0]), new T.SphereGeometry(.08, 12, 9).scale(1, 1.3, .6).translate(0, .66, R[0] + R[2] + .12)], paintMat({ color: '#8f7a42', s: 5, streak: .3, fleck: 0, rough: .28, metal: .75, relief: 0 }));
    if (o.dress == 'wreath') { const L = []; for (let k = 0; k < 15; k++) { const a = -2.1 + k * .3, x = Math.sin(a) * (R[1] + .10), z = R[0] + Math.cos(a) * (R[2] + .06), y = .62 + .10 * Math.cos(a); for (let q = 0; q < 3; q++) L.push(new T.SphereGeometry(.092 - .022 * q, 8, 5, 0, 6.283, 0, 1.9).rotateX(.5 + q).rotateY(a + q * 2).translate(x * (1 + .05 * q), y + .02 * q, z * (1 + .05 * q))); } add(L, cloth('#5a1016')); }
    // A mask of her own, and for one of them a riding hat, so that a lady can be known by the same traces as a gentleman.
    if (DAMES[i]) { const [k, c] = this.id = DAMES[i]; this.half = halfMask(headForm(n), c, this.gore, hats[k] ? .40 : 1, 1); this.wear.add(this.half); if (hats[k]) { this.hat = hatFor(k, R, .055); this.hat.scale.multiplyScalar(.90); this.hat.position.y += .07; this.hat.rotation.set(.02, 0, -.10); this.wear.add(this.hat); } }
    if (NECK[o.neck]) { const [L, c, sh, mt] = NECK[o.neck](throat(n), (x, y) => front(n, x, y)), j = new T.Mesh(mergeGeometries(L.map(g => g.index ? g.toNonIndexed() : g)), paintMat({ color: c, s: 9, streak: .1, fleck: 0, rough: sh, metal: mt, relief: 0, side: T.DoubleSide })); j.position.copy(this.joint('sp')).negate(); this.b.sp.add(j); }
  }
}

export function buildGuests(S) {
  let nl = 0, nd = 0; const G = []; let li = 0, la = 0; const lord = () => new Lord(li++), lady = () => new Lady(la++);
  const add = (a, kind, f) => { S.add(a.o); a.kind = kind; a.f = f; a.i = a.id_ = G.length; a.name = a.lord ? LORDS[nl++] : LADIES[nd++]; a.head = a.face; a.dancing = kind == 'waltz'; if (a.lord && /toast|laugh/.test(kind)) a.glass(); G.push(a); return a; };
  // Couples orbit the pool on a rounded track.
  const X = POOL.x + 1.5, Z0 = POOL.z0 - 1.6, Z1 = POOL.z1 + .9, zc = (Z0 + Z1) / 2, hz = (Z1 - Z0) / 2;
  const track = a => { const c = Math.cos(a), s = Math.sin(a), n = Math.pow(Math.pow(Math.abs(c), 6) + Math.pow(Math.abs(s), 6), -1 / 6); return [c * n * X, zc + s * n * hz]; };
  const N = 6; for (let i = 0; i < N; i++) {
    const L = lord(), D = lady(), cp = waltz(track, i, i / N * 6.283 + .35); L.couple = D.couple = i; L.mate = D; D.mate = L; L.cp = D.cp = cp;
    add(L, 'waltz', (t, tr) => cp.at(t, tr, true)); add(D, 'waltz', (t, tr) => cp.at(t, tr, false));
  }
  const still = (a, kind, x, y, z, r) => add(a, kind, () => [x, y, z, r]);
  still(lord(), 'toast', -1.9, -.72, 6.6, .5); still(lord(), 'laugh', 2.4, -.72, -2.6, -.6); still(lord(), 'toast', -2.6, -.72, -4.2, .9); still(lady(), 'x', 2.5, -.55, 7.4, -.5);
  const [k1, k2] = [lady(), lord()]; still(k1, 'x', -4.6, .75, -16.2, .7); still(k2, 'laugh', 4.5, .75, -16.3, -.7); k2.o.scale.setScalar(1.06);
  still(lady(), 'x', 7.0, 0, 16.2, -2.2);
  // Two bareheaded men nobody invited. They are not suspects; they only stand nearer each time.
  for (const s of [-1, 1]) { const f = new Lord(s < 0 ? 12 : 13); f.beast = true; f.o.scale.set(.96, 1.12, .96); f.b.lf.scale.setScalar(1.18); f.b.rf.scale.setScalar(1.18); add(f, 'stalk', () => [s * 9.4, 0, s * 9, s > 0 ? Math.PI : 0]); }
  // The player's own body, seen only once.
  G.you = new Lord(18, true); G.you.name = '당신'; G.you.i = 40; G.you.head = G.you.face; G.you.o.visible = false; S.add(G.you.o);
  return G;
}

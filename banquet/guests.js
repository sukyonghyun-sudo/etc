// Guests: cloaked lords, veiled ladies, two uninvited men who only follow, and the never-ending waltz.
import * as T from 'three';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
import { clone } from './vendor/utils/SkeletonUtils.js';
import { paintMat, rr, pick, R } from './paint.js';
import { head, hands, TONES } from './flesh.js';
import { LORDS, LADIES } from './case.js';
import { blobShadow, POOL } from './hall.js';

const BONES = { lu: 'L_Upperarm', lf: 'L_Forearm_', ru: 'R_Upperarm', rf: 'R_Forearm_', lt: 'L_Thigh_', lc: 'L_Calf_', rt: 'R_Thigh_', rc: 'R_Calf_', wa: 'Waist', sp: 'Spine02', hd: 'Head' };
const q1 = new T.Quaternion(), q2 = new T.Quaternion(), e1 = new T.Euler(), v1 = new T.Vector3();
// Every suspect has a readable hat, mask and coat; no two share all three.
const COATC = [['#1c3a9c', '#080e2c'], ['#9c0f1a', '#26040a'], ['#2a6a34', '#0a1c10'], ['#5c2490', '#180828'], ['#8d8a86', '#2c2a2c']];
const CAST = [['tall', 0, 0], ['thorn', 1, 1], ['raven', 2, 2], ['mitre', 3, 3], ['tall', 1, 4], ['thorn', 0, 3], ['raven', 3, 0], ['mitre', 2, 1], ['tall', 2, 3], ['thorn', 3, 2], ['raven', 0, 1], ['mitre', 1, 0]];
// What was done to each face: [alteration, woman/man/fat blend, complexion, hair].
const MEN = [['smile', [0, 1, 0], 0, '#2a2422'], ['sewn', [.2, .1, .7], 3, '#6b6660'], ['lidless', [.35, .65, 0], 1, '#15110f'], ['twin', [0, 1, 0], 0, '#4a3a30'], ['hollow', [0, .5, .5], 2, '#8d8880'], ['smile', [.6, .4, 0], 4, '#14100f'], ['plain', [0, 0, 1], 1, '#5a4a40'], ['sewn', [.1, .9, 0], 5, '#1a1614'], ['lidless', [0, .3, .7], 0, '#77726a'], ['twin', [0, 1, 0], 3, '#241c1a'], ['smile', [.3, 0, .7], 2, '#3a322c'], ['hollow', [.3, .7, 0], 1, '#0f0c0c'], ['smile', [.2, .8, 0], 3, null], ['lidless', [.5, .5, 0], 1, null]];
const WOMEN = [['hollow', 1], ['smile', 0], ['sewn', 3], ['lidless', 1], ['twin', 0], ['plain', 2], ['smile', 1], ['sewn', 0], ['lidless', 3]];
const merge = L => mergeGeometries(L.map(g => g.index ? g.toNonIndexed() : g));
const gold = () => gold.m ??= paintMat({ color: '#94702c', col2: '#2a1608', s: 3, emissive: '#120a02', side: T.DoubleSide });

function bulge(geo, f) {
  const g = geo.clone(), p = g.attributes.position = geo.attributes.position.clone();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), x = p.getX(i), k = f * Math.exp(-Math.pow((y - .56) / .13, 2)) * (1 - T.MathUtils.smoothstep(Math.abs(z), .13, .17)); p.setX(i, x * (1 + k * (x > 0 ? 1.5 : .7))); p.setZ(i, z * (1 + k * .7)); }
  g.computeVertexNormals(); return g;
}
const tube = (pts, r, n = 12) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, 6);
const hats = {
  tall() { const o = new T.Group(), P = [[.001, .60], [.105, .60], [.115, .585], [.165, .12], [.172, .09], [.33, .075], [.345, .085], [.33, .062], [.17, .068], [.16, .05]].map(p => new T.Vector2(...p)), g = new T.LatheGeometry(P.reverse(), 30), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), r = Math.hypot(x, z); if (r > .2) p.setY(k, y + .05 * Math.cos(Math.atan2(x, z) * 2) * -1); else if (y > .2) p.setXYZ(k, x + .05 * (y - .2) * Math.sin(y * 9), y, z - .22 * (y - .2) * (y - .2)); } g.computeVertexNormals(); o.add(new T.Mesh(g, paintMat({ color: '#100e13', col2: '#2c1c1c', s: 3.4, streak: 1, fleck: .1, side: T.DoubleSide })), new T.Mesh(new T.CylinderGeometry(.160, .170, .07, 26, 1, true).translate(0, .125, 0), paintMat({ color: '#6a0a12', col2: '#200206', s: 5, side: T.DoubleSide })), new T.Mesh(new T.TorusGeometry(.042, .011, 4, 4).rotateZ(.785).translate(0, .125, .172), paintMat({ color: '#a8a8a4', col2: '#4a4444', s: 6 }))); return o; },
  thorn() { const L = []; for (let k = 0; k < 4; k++) { const P = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.283, w = Math.sin(a * 4 + k * 1.57); P.push([Math.sin(a) * (.172 + .012 * w), .13 + .022 * Math.cos(a * 4 + k * 1.57), Math.cos(a) * (.172 + .012 * w) - .02]); } L.push(tube(P, .011, 40)); } for (let i = 0; i < 40; i++) { const a = i * 2.4, up = i % 4 == 0; L.push(new T.ConeGeometry(up ? .014 : .009, up ? rr(.24, .42) : rr(.08, .15), 5).translate(0, up ? .17 : .06, 0).rotateX(up ? rr(.1, .4) : rr(.7, 1.9)).translate(0, .13, .17).rotateY(a).translate(0, 0, -.02)); } return new T.Mesh(merge(L), paintMat({ color: '#2c2320', col2: '#6a2a14', s: 5, streak: 1, fleck: .3, side: T.DoubleSide })); },
  mitre() { const o = new T.Group(), sh = new T.Shape(); sh.moveTo(-.15, 0); sh.quadraticCurveTo(-.22, .3, 0, .62); sh.quadraticCurveTo(.22, .3, .15, 0); sh.closePath(); const eg = { depth: .035, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1, curveSegments: 10 }; o.add(new T.Mesh(merge([new T.ExtrudeGeometry(sh, eg).rotateX(.1).translate(0, .1, .07), new T.ExtrudeGeometry(sh, eg).rotateX(-.16).translate(0, .1, -.13)]), paintMat({ color: '#a79c88', col2: '#4a0a12', s: 4, streak: 1, fleck: .3 })), new T.Mesh(merge([new T.CylinderGeometry(.175, .172, .07, 20, 1, true).translate(0, .12, -.02), new T.BoxGeometry(.03, .4, .03).translate(0, .33, .14), new T.TorusGeometry(.055, .012, 6, 16).translate(0, .42, .15), new T.ConeGeometry(.02, .12, 5).translate(0, .77, 0)]), gold()), new T.Mesh(new T.SphereGeometry(.035, 10, 8).scale(.6, 1.2, .5).translate(0, .42, .155), paintMat({ color: '#a00c14', s: 5, emissive: '#3a0204' }))); return o; },
  raven() { const o = new T.Group(), L = []; for (let r = 0; r < 2; r++) for (let i = 0; i < 13; i++) { const a = (i / 12 - .5) * (3.5 - r * .7); L.push(new T.SphereGeometry(1, 7, 8).scale(.034, .23 - r * .05, .01).translate(0, .25, 0).rotateX(.12 + r * .3).rotateZ(-a).translate(0, .08, -.10 + r * .05)); } o.add(new T.Mesh(merge(L), paintMat({ color: '#0b0a10', col2: '#1c2a4a', s: 6, streak: 1, fleck: .1 })), new T.Mesh(merge([new T.SphereGeometry(.055, 12, 9).scale(.8, .8, 1.1).translate(0, .22, .1), new T.ConeGeometry(.026, .15, 7).rotateX(1.85).translate(0, .205, .21)]), paintMat({ color: '#b3a383', col2: '#4a3420', s: 6 }))); return o; },
};
// Long cloak in the wearer's colour: a high collar, deep folds, a rotten hem.
function cloakGeo() {
  const g = new T.LatheGeometry([[.21, 1.68], [.15, 1.56], [.12, 1.49], [.21, 1.43], [.27, 1.3], [.27, 1.0], [.31, .7], [.38, .4], [.46, .12]].map(p => new T.Vector2(...p)), 44, 1.12, 6.283 - 2.24), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), d = Math.max(0, 1.4 - y), q = 1 + .10 * d * Math.sin(a * 13) + .05 * d * Math.sin(a * 7 + 2); p.setXYZ(i, x * q * (y > 1.5 ? 1.05 : 1), y < .2 ? y + .16 * Math.pow(Math.abs(Math.sin(a * 9.5)), .6) + .08 * Math.sin(a * 23) : y > 1.6 ? y + .05 * Math.cos(a) : y, z * q * .8 - .02); } g.computeVertexNormals(); return g;
}

export class Lord {
  constructor(src, i) {
    const [hatN, faceN, coatN] = this.id = CAST[i % 12]; this.lord = true;
    this.o = new T.Group(); this.in = new T.Group(); this.o.add(this.in); this.in.rotation.y = -Math.PI / 2; this.t = R() * 9;
    const m = clone(src); this.in.add(m); this.b = {}; this.rest = {};
    const coat = COATC[coatN];
    const mat = paintMat({ s: 3.2, streak: .8, fleck: .2, uni: { uGore: this.gore = { value: 0 }, uCut: this.cut = { value: 0 }, uCo: { value: new T.Color(coat[0]) }, uCb: { value: new T.Color(coat[1]) }, uSk: { value: new T.Color(TONES[MEN[i % MEN.length][2]]) }, uPa: { value: new T.Color(pick(['#1a171c', '#2a0a0e', '#3a342e'])) } }, head: 'uniform vec3 uCo,uCb,uPa,uSk;uniform float uGore,uCut;', body: `
      float lu=dot(diffuseColor.rgb,vec3(.33));float cm=(1.-smoothstep(.10,.24,lu))*step(vO.y,.86);
      vec3 cc=mix(uCo,uCb,smoothstep(.45,.75,b2.g))*(.45+7.*lu);diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.62,.58,.56),cc,cm);
      if(vO.y<.29&&vO.y>.045)diffuseColor.rgb=mix(uPa,vec3(.10,.09,.09),step(vO.y,.2))*(.6+.5*b1.r);
      {float hn=step(vO.y,.512)*step(.40,vO.y)*step(.188,abs(vO.z));diffuseColor.rgb=mix(diffuseColor.rgb,uSk*(.35+.9*smoothstep(.0,.4,lu)+.25*b1.r),hn);}
      float fr=smoothstep(-.01,.02,vO.x);float az=abs(vO.z);float tr=smoothstep(.009,.004,abs(az-.034-.05*max(0.,.6-vO.y)))*fr*step(.32,vO.y)*step(vO.y,.8);
      float bt=smoothstep(.0085,.006,length(vec2(az-.056,mod(vO.y,.05)-.025)))*fr*step(.4,vO.y)*step(vO.y,.78);
      float ep=smoothstep(.772,.782,vO.y+.02*(b1.r-.5))*smoothstep(.062,.07,az)*step(az,.14);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.20,.15)*(.6+.7*b1.r),clamp(tr+bt+ep,0.,1.));
      float gz=smoothstep(.0,.05,uGore*.62-.98+b2.g*.8+.3*(b1.r-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.002,.012)*(.4+.9*b1.r),gz);if(vO.y>.862)discard;if(uCut>.5){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.0,.01),smoothstep(.79,.83,vO.y+.03*(b1.r-.5)));}` });
    const g = Lord.geo[i % 3]; let old;
    m.traverse(o => { if (o.isSkinnedMesh) { mat.map = old = o.material.map; o.geometry = g; o.material = mat; o.castShadow = true; o.frustumCulled = false; } for (const k in BONES) if (o.isBone && !this.b[k] && o.name.startsWith(BONES[k])) this.b[k] = o; });
    this.in.updateMatrixWorld(true); const root = this.in.getWorldQuaternion(new T.Quaternion()).invert();
    for (const k in this.b) { const b = this.b[k]; this.rest[k] = { p: root.clone().multiply(b.parent.getWorldQuaternion(new T.Quaternion())), q: b.quaternion.clone() }; this.rest[k].pi = this.rest[k].p.clone().invert(); }
    const h = this.face = new T.Group(); h.rotation.y = Math.PI / 2; h.position.set(.012, 1.618, 0); this.in.add(h);
    const N = MEN[i % MEN.length], f = head({ kind: N[0], mix: N[1], tone: N[2], hair: N[3], half: i > 11 && i < 14 ? null : faceN, gore: this.gore }); f.scale.setScalar(.146); h.add(f); this.half = f.half;
    const hat = hats[hatN](); hat.position.set(0, -.012, -.022); this.mask = f; this.hat = hat; hat.scale.setScalar(.86); h.add(hat);
    const ck = this.cloak = new T.Mesh(Lord.ck ??= cloakGeo(), paintMat({ color: coat[0], col2: coat[1], s: 2.2, streak: 1, fleck: .15, side: T.DoubleSide, uni: { uGore: this.gore }, head: 'uniform float uGore;', body: `diffuseColor.rgb*=gl_FrontFacing?1.:.35;{float gz=smoothstep(.0,.05,uGore*.62-.98+b2.g*.8+.3*(b1.r-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.002,.010)*(.4+.9*b1.r),gz);}` })); ck.castShadow = true; ck.rotation.y = Math.PI / 2; this.in.add(ck);
    this.o.updateMatrixWorld(true); this.b.sp.attach(ck); this.b.hd.attach(h); this.b.lf.scale.setScalar(1.12); this.b.rf.scale.setScalar(1.12); this.ease = 1;
    this.sh = blobShadow(.55); this.o.add(this.sh);
  }
  // Ease a bone toward a rotation about model axes: x = forward, y = up, z = the figure's right.
  set(k, x, y, z) { const r = this.rest[k]; q2.copy(r.pi).multiply(q1.setFromEuler(e1.set(x, y, z, 'YZX'))).multiply(r.p).multiply(r.q); this.b[k].quaternion.slerp(q2, this.ease); }
  pose(kind, t, look, dt = .016) {
    this.ease = 1 - Math.exp(-dt * (kind == 'die' ? 7 : 5)); const s = Math.sin, w = t * 2.5 + this.t, slow = s(t * .31 + this.t * 3), st = s(w), late = s(w - .7), later = s(w - 1.5);
    // The spine moves as one long wave; the hands arrive last.
    const dip = Math.pow(Math.max(0, s(t * .62 + (this.couple || 0))), 6); if (kind == 'waltz') { this.set('lu', .95 + .14 * st, 0, .35 + .1 * late); this.set('lf', .2 + .25 * later, 0, .3 + .2 * late); this.set('ru', -.45 - .1 * late, 0, .85 + .12 * st); this.set('rf', -.2 * later, .5, .9 + .2 * late); this.set('lt', .1 * late, 0, .42 * st); this.set('rt', -.1 * late, 0, -.42 * st); this.set('lc', 0, 0, -.7 * Math.max(0, -late)); this.set('rc', 0, 0, -.7 * Math.max(0, late)); this.set('wa', .2 * s(w * .5), .15 * late, -.12 - .16 * Math.max(0, slow) - .5 * dip); this.set('sp', .2 * s(w * .5 - .8), 0, -.1 * slow - .35 * dip); }
    else if (kind == 'toast') { this.set('ru', -2.1 + .3 * s(w * .5), 0, .5 + .2 * late); this.set('rf', -.4 + .4 * later, 0, .5 + .35 * late); this.set('lu', 1.2 + .8 * s(w * .37), 0, .3); this.set('lf', .5 + .5 * s(w * .37 - .9), 0, .9 + .5 * s(w * .6)); this.set('wa', .3 * s(w * .5), .5 * s(w * .23), .28 * s(w * .31)); this.set('sp', .28 * s(w * .5 - .9), .2 * late, -.15); this.set('lt', .05, 0, .1 * st); this.set('rt', -.05, 0, -.1 * st); }
    else if (kind == 'laugh') { const h = Math.pow(Math.abs(s(w * .45)), 2); this.set('lu', .35, 0, .5 + .2 * late); this.set('lf', .5, 0, 1.6 + .2 * later); this.set('ru', -.35, 0, .5 + .2 * st); this.set('rf', -.5, 0, 1.6 + .2 * late); this.set('wa', .1 * slow, 0, .5 * h - .2); this.set('sp', .15 * late, 0, .35 * h - .1); this.set('lt', 0, 0, .08 * st); this.set('rt', 0, 0, .05 * late); }
    else if (kind == 'die') { const c = Math.exp(-t * .55), p = t % 7.3, tw = c + .28 * Math.exp(-p * 2.2) * (t > 5 ? 1 : 0), j = s(t * 17 + this.t) * tw, j2 = s(t * 13.3) * tw; this.set('lu', 1.1 + .5 * j, 0, .5 + .4 * j2); this.set('ru', -1.5 + .5 * j2, 0, .9 * c + .2 + .4 * j); this.set('lf', .5 * j2, .4, .7 + .5 * j); this.set('rf', -.9, 0, .4 + .5 * j2); this.set('lt', .35, 0, .5 * c + .3 * j); this.set('rt', -.25, 0, .25 + .35 * j2); this.set('lc', 0, 0, -.9 + .3 * j); this.set('rc', 0, 0, -.35 + .3 * j2); this.set('wa', .15 * j, .3, -.55 * c - .15 * j2); this.set('sp', 0, -.3, -.35 * c); this.set('hd', .9, .6 + .2 * j, -.6); this.neck(.15); return; }
    else if (kind == 'puppet') { const q = t * 2.6 + this.t, a = s(q), b = s(q - .9); this.ease = 1 - Math.exp(-dt * 6); this.set('lu', 1.9 + .55 * a, 0, .3 + .3 * b); this.set('ru', -1.9 + .55 * a, 0, .3 - .3 * b); this.set('lf', -.5 + .4 * b, 0, .2); this.set('rf', .5 + .4 * b, 0, .2); this.set('wa', .3 * b, .3 * a, -.25); this.set('sp', -.3 * a, 0, -.3); this.set('lt', .15 + .25 * b, 0, .3 * a); this.set('rt', -.15 + .25 * b, 0, -.3 * a); this.set('lc', 0, 0, -.4 + .3 * b); this.set('rc', 0, 0, -.4 - .3 * b); this.set('hd', .7 + .3 * b, .5 * a, -.75); this.neck(.5); return; }
    else if (kind == 'unison') { const q = t * 3.1, a = Math.pow(Math.abs(s(q * .5)), .35) * Math.sign(s(q * .5)), b = Math.sign(s(q)) * Math.pow(Math.abs(s(q)), .4); this.ease = 1 - Math.exp(-dt * 9); this.set('lu', 1.5 + .9 * a, 0, .3); this.set('ru', -1.5 + .9 * a, 0, .3); this.set('lf', .9 * b, 0, .3); this.set('rf', .9 * b, 0, .3); this.set('wa', .45 * a, 0, .1 * b); this.set('sp', -.4 * a, .3 * b, -.1); this.set('lt', .3 + .3 * a, 0, .35); this.set('rt', -.3 + .3 * a, 0, .35); this.set('lc', 0, 0, -.7); this.set('rc', 0, 0, -.7); }
    else if (kind == 'reach') { this.set('lu', .25 + .1 * s(w), .2, 1.65 + .12 * late); this.set('ru', -.25 - .1 * late, -.2, 1.65 + .12 * s(w)); this.set('lf', 0, 0, .15 + .2 * later); this.set('rf', 0, 0, .15 + .2 * late); this.set('wa', .1 * slow, 0, -.45); this.set('sp', 0, 0, -.2); this.set('lt', .05, 0, .35); this.set('rt', -.05, 0, -.25); this.set('lc', 0, 0, -.2); this.set('rc', 0, 0, -.5); }
    else if (kind == 'stalk') { const q = t * 1.9 + this.t, a = s(q), b = s(q - .8), T = s(this.t * 7) > 0 ? 1 : -1; this.set('lu', .10 + .04 * b, 0, .10 + .06 * a); this.set('ru', -.10 + .04 * b, 0, .10 - .06 * a); this.set('lf', 0, .6, .12); this.set('rf', 0, -.6, .12); this.set('lt', 0, 0, .20 * a); this.set('rt', 0, 0, -.20 * a); this.set('lc', 0, 0, -.30 * Math.max(0, -b)); this.set('rc', 0, 0, -.30 * Math.max(0, b)); this.set('wa', .05 * a, 0, -.10); this.set('sp', .06 * b, 0, -.14); this.set('hd', T * (.62 + .05 * b), look || 0, .10); this.neck(.3); return; }
    else if (kind == 'bow') { this.ease = 1 - Math.exp(-dt * 3); this.set('lu', .15, 0, .95); this.set('ru', -.15, 0, .95); this.set('lf', 0, .2, .3); this.set('rf', 0, -.2, .3); this.set('wa', 0, 0, -.85); this.set('sp', 0, 0, -.45); this.set('lt', .04, 0, .45); this.set('rt', -.04, 0, .25); this.set('lc', 0, 0, -.45); this.set('rc', 0, 0, -.35); this.set('hd', look != null ? .5 * s(this.t * 7) : 0, look || 0, look != null ? .95 : -.4); this.neck(.2); return; }
    else if (kind == 'march') { const m = t * 5.2 + this.t, a = s(m), b = s(m - .7); this.set('lt', 0, 0, .5 * a); this.set('rt', 0, 0, -.5 * a); this.set('lc', 0, 0, -.75 * Math.max(0, -b)); this.set('rc', 0, 0, -.75 * Math.max(0, b)); this.set('ru', -.35, 0, 2.3 + .15 * b); this.set('rf', 0, 0, .5); this.set('lu', .3, 0, .9 + .2 * a); this.set('lf', 0, 0, .5); this.set('wa', .12 * a, 0, -.25); this.set('sp', .1 * b, 0, -.1); }
    else if (kind == 'stab') { this.ease = 1 - Math.exp(-dt * 16); const u = this.up ?? 1, lo = this.low || 0; this.set('ru', -.2, 0, .75 + 2.0 * u - .3 * lo); this.set('rf', 0, 0, .25 + .85 * u); this.set('lu', .35, 0, 1.2 - .3 * u); this.set('lf', 0, 0, .5); this.set('wa', .12 * s(this.t * 5), .25 * (u - .5), .18 * u - .32 * (1 - u) - .75 * lo); this.set('sp', 0, .2 * (u - .5), .15 * u - .3 * (1 - u) - .35 * lo); this.set('lt', 0, 0, .4 + .7 * lo); this.set('lc', 0, 0, -.5 - .7 * lo); this.set('rt', 0, 0, -.3 + .5 * lo); this.set('rc', 0, 0, -.25 - .6 * lo); }
    else if (kind == 'torn') { const j = this.jolt || 0, a = s(t * 9 + this.t), b = s(t * 7.3); this.ease = 1 - Math.exp(-dt * 13); this.set('lu', 1.3 + .5 * a, 0, .7 + .5 * b); this.set('ru', -1.3 - .5 * b, 0, .7 + .5 * a); this.set('lf', .5 * a, 0, 1); this.set('rf', .5 * b, 0, 1); this.set('wa', .35 * j * a, .5 * j * b, .3 - .75 * j); this.set('sp', .3 * j * b, 0, .3 - .4 * j); this.set('lt', .1, 0, .25 + .3 * j); this.set('rt', -.1, 0, -.1); this.set('lc', 0, 0, -.35 - .5 * j); this.set('rc', 0, 0, -.3 - .5 * j); this.set('hd', .5 * a * j, .4 * b, .7 - 1.0 * j); this.neck(.5); return; }
    // Heads loll, stretch, and turn further than necks allow.
    if (look != null) { this.set('hd', .55 * s(this.t * 7) * Math.min(1, Math.abs(look)), look, .05); this.neck(.9); }
    else { this.set('hd', .65 * slow + .15 * late, .5 * s(w * .21), kind == 'laugh' ? .55 : .15 + .2 * later); this.neck(.12 + .22 * Math.max(0, s(t * .5 + this.t))); }
  }
  neck(v) { this.nk = (this.nk || 0) + (v - (this.nk || 0)) * this.ease * .6; const b = this.b.hd; b.p0 ??= b.position.clone(); b.position.copy(b.p0).multiplyScalar(1 + this.nk * .4); }
}
export class Lady {
  constructor(src, i) {
    this.o = new T.Group(); this.sw = new T.Group(); this.o.add(this.sw); this.t = R() * 9;
    const c = [['#3a3542', '#0c0a10'], ['#7a0f1a', '#1e0408'], ['#8e867c', '#3a3236'], ['#43205c', '#0e0814'], ['#24443a', '#080e0c'], ['#7a6654', '#2a0a0c']][i % 6];
    const G0 = { value: 0 }, d = src.clone(); d.traverse(o => { if (o.isMesh) { o.material = paintMat({ map: o.material.map, s: 2.2, streak: .9, fleck: .2, side: T.DoubleSide, uni: { uGore: G0, uCut: this.cut = { value: 0 }, uCo: { value: new T.Color(c[0]) }, uCb: { value: new T.Color(c[1]) } }, head: 'uniform vec3 uCo,uCb;uniform float uGore,uCut;', body: `
      float lu=dot(diffuseColor.rgb,vec3(.33)),sa=diffuseColor.r-diffuseColor.b;vec3 cc=mix(uCo,uCb,smoothstep(.45,.8,b2.g))*(.3+4.2*lu);cc=mix(cc,vec3(.46,.42,.37),smoothstep(.3,.42,lu)*.35);cc*=.45+.75*smoothstep(-.1,.9,vO.y);cc=mix(cc,vec3(.16,.002,.008),smoothstep(.32,.0,vO.y+.25*(b2.g-.5))*.8);diffuseColor.rgb=cc;float gz=smoothstep(.0,.05,uGore*.62-.98+b2.g*.8+.3*(b1.r-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.002,.012)*(.4+.9*b1.r),gz);` }); o.castShadow = true; } });
    d.position.set(.05, 0, .03); d.scale.set(1.08, 1.02, 1.08); this.sw.add(d);
    const N = WOMEN[i % 9], skin = paintMat({ color: TONES[N[1]], col2: '#3a2028', s: 4, ink: .7, fleck: .1, streak: .4 });
    const sk = new T.Mesh(hands([.205, 1.06, .07], [-.10, .20 + .08 * Math.sin(i * 2), 1], .55), skin); sk.castShadow = true; this.sw.add(sk);
    const h = this.hd = new T.Group(); h.position.set(0, 1.56, .02); this.sw.add(h);
    const f = head({ kind: N[0], mix: [1, 0, 0].map((v, j) => v * .8 + [[.2, 0, 0], [0, .2, 0], [0, 0, .2]][i % 3][j]), tone: N[1], hair: ['#120d0c', '#4a423c', '#241410'][i % 3], hairN: 46, fall: rr(.7, 1.2), gaunt: rr(.5, 1.2), gore: this.gore = G0 }); f.scale.setScalar(.138); h.add(f); this.mask = f; const wear = new T.Group(); wear.scale.setScalar(.80); wear.position.set(0, -.012, -.012); h.add(wear);
    // Mourning veil, and above it horns, a halo of needles, or a crown of burning candles.
    const vg = new T.LatheGeometry([[.03, .3], [.13, .24], [.17, .1], [.175, -.08], [.2, -.28], [.27, -.5], [.36, -.8]].map(p => new T.Vector2(...p)), 26, .82, 6.283 - 1.64), vp = vg.attributes.position; for (let j = 0; j < vp.count; j++) { const x = vp.getX(j), y = vp.getY(j), z = vp.getZ(j), a = Math.atan2(x, z), d = Math.max(0, .1 - y), q = 1 + .14 * d * Math.sin(a * 12 + i); vp.setXYZ(j, x * q, y < -.7 ? y + .1 * Math.abs(Math.sin(a * 8)) : y, z * q * .9 - .03); } vg.computeVertexNormals();
    const ve = new T.Mesh(vg, paintMat({ color: i % 3 == 2 ? '#5a5552' : '#0d0b10', col2: '#26181e', s: 4, streak: 1, fleck: .1, side: T.DoubleSide })); ve.castShadow = true; wear.add(ve); const top = [], iron = paintMat({ color: '#28252a', col2: '#6a4a1c', s: 5, streak: 1, fleck: .2, side: T.DoubleSide });
    if (i % 3 == 0) { const g = new T.CylinderGeometry(.022, .150, .62, 22, 8, true).translate(0, .31, 0), hp = g.attributes.position; for (let j = 0; j < hp.count; j++) hp.setZ(j, hp.getZ(j) - .30 * hp.getY(j) * hp.getY(j)); g.rotateX(-.42).translate(0, .10, -.05); g.computeVertexNormals(); const o = new T.Mesh(g, paintMat({ color: '#3a0a14', col2: '#0c0608', s: 5, streak: 1, side: T.DoubleSide })), bd = new T.Mesh(new T.TorusGeometry(.150, .016, 6, 26).rotateX(1.15).translate(0, .10, -.05), gold()); o.castShadow = true; wear.add(o, bd); }
    else if (i % 3 == 1) { for (let k = 0; k < 25; k++) { const a = (k / 24 - .5) * 4.1, L = k % 2 ? .2 : .42; top.push(new T.ConeGeometry(.009, L, 4).translate(0, .2 + L / 2, 0).rotateZ(-a).translate(0, .08, -.09)); } top.push(new T.TorusGeometry(.2, .012, 6, 30, 4.3).rotateZ(-.58).translate(0, .08, -.09), new T.TorusGeometry(.27, .007, 5, 30, 4.3).rotateZ(-.58).translate(0, .08, -.09)); const o = new T.Mesh(merge(top), gold()); o.castShadow = true; wear.add(o); }
    else { const wx = [], fl = []; top.push(new T.CylinderGeometry(.165, .155, .05, 18, 1, true).translate(0, .19, -.03)); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, H = rr(.13, .34), x = Math.sin(a) * .15, z = Math.cos(a) * .15 - .03; wx.push(new T.CylinderGeometry(.017, .025, H, 7).translate(x, .2 + H / 2, z), new T.ConeGeometry(.012, rr(.06, .16), 5).rotateX(Math.PI).translate(x * 1.12, .16, z * 1.1)); fl.push(new T.SphereGeometry(1, 7, 6).scale(.013, .036, .013).translate(x, .24 + H, z)); } wear.add(new T.Mesh(merge(top), iron), new T.Mesh(merge(wx), paintMat({ color: '#b3a284', col2: '#5a4030', s: 5, emissive: '#1a1006' })), new T.Mesh(merge(fl), Lady.fl ??= new T.MeshBasicMaterial({ color: new T.Color(3.2, 1.7, .5) }))); }
    this.sh = blobShadow(.8); this.o.add(this.sh);
  }
  pose(k, t, look, dt = .016) {
    const e = 1 - Math.exp(-dt * 5), s = Math.sin, w = t * 2.5 + this.t, R = this.sw.rotation, H = this.hd.rotation; let a, b;
    if (k == 'puppet') { const q = t * 2.6 + this.t; a = [.25 * s(q), .4 * s(q * .5), .3 * s(q - .8)]; b = [.8, .4 * s(q), .7 * s(q - .6)]; }
    else if (k == 'unison') { const q = t * 3.1, z = Math.pow(Math.abs(s(q * .5)), .35) * Math.sign(s(q * .5)); a = [.1, 0, .34 * z]; b = look != null ? [0, look, -.7 * z] : [0, 0, -.7 * z]; R.z += (a[2] - R.z) * e * 1.5; }
    else if (k == 'reach') { a = [.38, 0, .08 * s(w)]; b = [-.2, look || 0, .6 * s(this.t * 7)]; }
    else if (k == 'stalk') { a = [.03, 0, .03 * s(w)]; b = [.12, look || 0, s(this.t * 7) > 0 ? .5 : -.5]; }
    else if (k == 'bow') { a = [.5, 0, 0]; b = look != null ? [-.75, look, .4 * s(this.t * 7)] : [.4, 0, 0]; }
    else if (k == 'die') { const c = Math.exp(-t * .55), j = s(t * 16) * c; a = [.12 * j, 0, .1 * j]; b = [-.5, .7 + .3 * j, .7]; }
    else if (k == 'march' || k == 'stab') { const u = k == 'stab' ? this.up ?? 1 : .8, lo = k == 'stab' ? this.low || 0 : 0; a = [.42 - .55 * u + .5 * lo, .3 * (u - .5), .06 * s(w)]; b = look != null ? [0, look, .5 * s(this.t * 7)] : [.25, 0, .3 * s(w)]; R.x += (a[0] - R.x) * e * 1.6; }
    else { a = [.1 * s(w * .5) - .12 * Math.max(0, s(t * .37 + this.t)), .12 * s(w * .5 - .6), .13 * s(w * .5 - .3)]; b = look != null ? [.05, look, .5 * s(this.t * 7) * Math.min(1, Math.abs(look))] : [-.15 + .25 * s(w * .5 - 1.2), .6 * s(t * .4 + this.t), .55 * s(t * .33 + this.t * 2)]; }
    R.x += (a[0] - R.x) * e; R.y += (a[1] - R.y) * e; R.z += (a[2] - R.z) * e; H.x += (b[0] - H.x) * e; H.y += (b[1] - H.y) * e; H.z += (b[2] - H.z) * e;
    this.nk = (this.nk || 0) + ((look != null ? .05 : .015) - (this.nk || 0)) * e * .6; this.hd.position.y = 1.56 + this.nk; this.sw.position.y = .03 + .03 * s(w);
  }
}

export function buildGuests(S, M) {
  M.lord.traverse(o => { if (o.isSkinnedMesh) Lord.geo = [bulge(o.geometry, -.08), bulge(o.geometry, .3), bulge(o.geometry, -.16)]; });
  let nl = 0, nd = 0; const G = []; let li = 0, la = 0; const lord = () => new Lord(M.lord, li++), lady = () => new Lady(M.dress, la++);
  const add = (a, kind, f) => { S.add(a.o); a.kind = kind; a.f = f; a.i = a.id_ = G.length; a.name = a.lord ? LORDS[nl++] : LADIES[nd++]; a.head = a.lord ? a.face : a.hd; a.dancing = kind == 'waltz'; G.push(a); return a; };
  // Couples orbit the pool on a rounded track.
  const X = POOL.x + 1.5, Z0 = POOL.z0 - 1.6, Z1 = POOL.z1 + .9, zc = (Z0 + Z1) / 2, hz = (Z1 - Z0) / 2;
  const track = a => { const c = Math.cos(a), s = Math.sin(a), n = Math.pow(Math.pow(Math.abs(c), 6) + Math.pow(Math.abs(s), 6), -1 / 6); return [c * n * X, zc + s * n * hz]; };
  const N = 6; for (let i = 0; i < N; i++) {
    const spd = .075, a0 = i / N * 6.283 + .35; const L = lord(), D = lady(); L.couple = D.couple = i;
    const at = (t, s) => { const [x, z] = track(a0 + t * spd), r = -t * 1.15 + i + .75 * Math.sin(t * .62 + i); return [x + Math.sin(r) * .36 * s, 0, z + Math.cos(r) * .36 * s, s > 0 ? r + Math.PI : r]; };
    add(L, 'waltz', t => at(t, 1)); add(D, 'waltz', t => at(t, -1));
  }
  const still = (a, kind, x, y, z, r) => add(a, kind, t => [x, y + (y < -.1 ? .05 * Math.sin(t * 2 + x) : 0), z, r + .15 * Math.sin(t * .4 + z)]);
  still(lord(), 'toast', -1.9, -.72, 6.6, .5); still(lord(), 'laugh', 2.4, -.72, -2.6, -.6); still(lord(), 'toast', -2.6, -.72, -4.2, .9); still(lady(), 'x', 2.5, -.55, 7.4, -.5);
  const [k1, k2] = [lady(), lord()]; still(k1, 'x', -4.6, .25, -16.2, .7); still(k2, 'laugh', 4.5, .25, -16.3, -.7); k2.o.scale.setScalar(1.12);
  still(lady(), 'x', 7.0, 0, 16.2, -2.2);
  // Two bareheaded men nobody invited. They are not suspects; they only stand nearer each time.
  for (const s of [-1, 1]) { const f = lord(); f.beast = true; f.hat.visible = f.cloak.visible = false; f.o.scale.set(1, 1.1, 1); add(f, 'stalk', () => [s * 9.4, 0, s * 9, s > 0 ? Math.PI : 0]); }
  // The player's own body, seen only once.
  G.you = new Lord(M.lord, 18); G.you.name = '당신'; G.you.i = 40; G.you.head = G.you.face; G.you.o.visible = false; S.add(G.you.o);
  return G;
}

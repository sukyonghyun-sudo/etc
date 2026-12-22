// Guests: rigged lords, rococo ladies, their masks and the never-ending waltz.
import * as T from 'three';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
import { clone } from './vendor/utils/SkeletonUtils.js';
import { paintMat, rr, pick, R } from './paint.js';
import { mask } from './masks.js';
import { LORDS, LADIES } from './case.js';
import { blobShadow, POOL } from './hall.js';

const BONES = { lu: 'L_Upperarm', lf: 'L_Forearm_', ru: 'R_Upperarm', rf: 'R_Forearm_', lt: 'L_Thigh_', lc: 'L_Calf_', rt: 'R_Thigh_', rc: 'R_Calf_', wa: 'Waist', sp: 'Spine02', hd: 'Head' };
const q1 = new T.Quaternion(), q2 = new T.Quaternion(), e1 = new T.Euler(), v1 = new T.Vector3();
// Every suspect has a readable hat, mask and coat; no two share all three.
const COATC = [['#1a34b8', '#0a1040'], ['#c01420', '#4a0618'], ['#0d8a78', '#0a2a3a'], ['#5a1a86', '#2a0a40'], ['#e8800f', '#9a2410']];
const CAST = [['bicorne', 0, 0], ['crown', 1, 1], ['plume', 2, 2], ['laurel', 3, 3], ['bicorne', 1, 4], ['crown', 0, 3], ['plume', 3, 0], ['laurel', 2, 1], ['bicorne', 2, 3], ['crown', 3, 2], ['plume', 0, 1], ['laurel', 1, 0]];
const SKIN = [['#f3dcc6', '#fff3e2', '#e9b79f', '#d98d78'], ['#8fd4c4', '#c4efe2', '#4fa595', '#2f7f7c'], ['#f2bd5a', '#ffe09a', '#d98a2a', '#e06a2a'], ['#f0b0b8', '#ffd8d8', '#d8707c', '#c04a60'], ['#fff6ea', '#f2e8dc', '#d8ccc4', '#c8a8a8']];
const gold = () => gold.m ??= paintMat({ color: '#ffb31e', col2: '#c8330f', s: 3, emissive: '#3a1c02', side: T.DoubleSide });

function bulge(geo, f) {
  const g = geo.clone(), p = g.attributes.position = geo.attributes.position.clone();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), x = p.getX(i), k = f * Math.exp(-Math.pow((y - .56) / .13, 2)) * (1 - T.MathUtils.smoothstep(Math.abs(z), .13, .17)); p.setX(i, x * (1 + k * (x > 0 ? 1.5 : .7))); p.setZ(i, z * (1 + k * .7)); }
  g.computeVertexNormals(); return g;
}
const hats = {
  bicorne() { const s = new T.Shape(); s.moveTo(-.36, 0); s.quadraticCurveTo(-.2, .06, -.13, .16); s.quadraticCurveTo(0, .27, .13, .16); s.quadraticCurveTo(.2, .06, .36, 0); s.quadraticCurveTo(0, -.08, -.36, 0); const g = new T.ExtrudeGeometry(s, { depth: .17, bevelEnabled: true, bevelSize: .025, bevelThickness: .03, bevelSegments: 2 }).translate(0, .13, -.12); const o = new T.Group(); o.add(new T.Mesh(g, paintMat({ color: '#141420', col2: '#12505a', s: 3, fleck: 1 }))); const t = []; for (let i = 0; i < 18; i++) { const a = i / 17 * 2 - 1; t.push(new T.SphereGeometry(.026, 7, 5).translate(a * .35, .14 + .235 * Math.exp(-a * a * 5), .1)); } t.push(new T.SphereGeometry(.055, 10, 8).translate(.12, .24, .1)); o.add(new T.Mesh(mergeGeometries(t), gold())); return o; },
  crown() { const t = [new T.CylinderGeometry(.155, .145, .08, 20, 1, true).translate(0, .17, -.03)]; for (let i = 0; i < 9; i++) t.push(new T.ConeGeometry(.035, .16, 5).translate(0, .28, .15).rotateY(i * .698).translate(0, 0, -.03)); return new T.Mesh(mergeGeometries(t), gold()); },
  laurel() { const t = []; for (let i = 0; i < 22; i++) t.push(new T.SphereGeometry(.05, 6, 4).scale(.45, 1, .3).rotateZ(i % 2 ? .6 : -.6).translate(0, .15, .165).rotateY(i / 22 * 6.28).translate(0, 0, -.03)); return new T.Mesh(mergeGeometries(t), gold()); },
  plume() { const o = new T.Group(); const t = []; for (let i = 0; i < 7; i++) t.push(new T.SphereGeometry(1, 8, 6).scale(.045, .2, .02).translate(0, .22, 0).rotateZ((i - 3) * .32).translate(0, .15, -.02)); o.add(new T.Mesh(mergeGeometries(t), paintMat({ color: pick(['#e8261c', '#f5b01e', '#23a89a']), col2: '#5a0a3a', s: 4 }))); o.add(hats.crown()); return o; },
};

export class Lord {
  constructor(src, i) {
    const [hatN, faceN, coatN] = this.id = CAST[i % 12]; this.lord = true;
    this.o = new T.Group(); this.in = new T.Group(); this.o.add(this.in); this.in.rotation.y = -Math.PI / 2; this.t = R() * 9;
    const m = clone(src); this.in.add(m); this.b = {}; this.rest = {};
    const coat = COATC[coatN];
    const mat = paintMat({ s: 3.2, streak: .7, fleck: 1, uni: { uGore: this.gore = { value: 0 }, uCut: this.cut = { value: 0 }, uCo: { value: new T.Color(coat[0]) }, uCb: { value: new T.Color(coat[1]) }, uPa: { value: new T.Color(pick(['#e8a020', '#d8491a', '#e8dcc0'])) } }, head: 'uniform vec3 uCo,uCb,uPa;uniform float uGore,uCut;', body: `
      float lu=dot(diffuseColor.rgb,vec3(.33));float cm=(1.-smoothstep(.10,.24,lu))*step(vO.y,.86);
      vec3 cc=mix(uCo,uCb,smoothstep(.45,.75,b2.g))*(.45+7.*lu);diffuseColor.rgb=mix(diffuseColor.rgb*1.25,cc,cm);
      if(vO.y<.29&&vO.y>.045)diffuseColor.rgb=mix(uPa,vec3(.9,.85,.7),step(vO.y,.2))*(.6+.5*b1.r);
      float fr=smoothstep(-.01,.02,vO.x);float az=abs(vO.z);float tr=smoothstep(.009,.004,abs(az-.034-.05*max(0.,.6-vO.y)))*fr*step(.32,vO.y)*step(vO.y,.8);
      float bt=smoothstep(.0085,.006,length(vec2(az-.056,mod(vO.y,.05)-.025)))*fr*step(.4,vO.y)*step(vO.y,.78);
      float ep=smoothstep(.772,.782,vO.y+.02*(b1.r-.5))*smoothstep(.062,.07,az)*step(az,.14);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.55,.06)*(.6+.7*b1.r),clamp(tr+bt+ep,0.,1.));
      float gz=smoothstep(.0,.05,uGore*.62-.98+b2.g*.8+.3*(b1.r-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.002,.012)*(.4+.9*b1.r),gz);if(uCut>.5){if(vO.y>.862)discard;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.0,.01),smoothstep(.79,.83,vO.y+.03*(b1.r-.5)));}` });
    const g = Lord.geo[i % 3]; let old;
    m.traverse(o => { if (o.isSkinnedMesh) { mat.map = old = o.material.map; o.geometry = g; o.material = mat; o.castShadow = true; o.frustumCulled = false; } for (const k in BONES) if (o.isBone && !this.b[k] && o.name.startsWith(BONES[k])) this.b[k] = o; });
    this.in.updateMatrixWorld(true); const root = this.in.getWorldQuaternion(new T.Quaternion()).invert();
    for (const k in this.b) { const b = this.b[k]; this.rest[k] = { p: root.clone().multiply(b.parent.getWorldQuaternion(new T.Quaternion())), q: b.quaternion.clone() }; this.rest[k].pi = this.rest[k].p.clone().invert(); }
    const h = this.face = new T.Group(); h.rotation.y = Math.PI / 2; h.position.set(.055, 1.605, 0); this.in.add(h);
    const f = mask({ nose: rr(.7, 1.7), chin: rr(.5, 1.7), brow: rr(.6, 1.5), cheek: rr(.7, 1.5), skin: SKIN[faceN], iris: pick(['#2389c9', '#d8a010', '#28a060', '#c02828']) }); f.scale.set(.172, .185, .165); f.castShadow = true; h.add(f);
    const hat = hats[hatN](); hat.position.set(0, 0, -.05); this.mask = f; this.hat = hat; hat.scale.setScalar(1.08); h.add(hat);
    this.o.updateMatrixWorld(true); this.b.hd.attach(h); this.b.lf.scale.setScalar(1.22); this.b.rf.scale.setScalar(1.22); this.ease = 1;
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
    else if (kind == 'fly') { this.set('lu', 1.2 + .8 * s(w * .5), 0, .4); this.set('ru', -1.2 - .8 * s(w * .5), 0, .4); this.set('lf', .6 * s(w * .5 - .8), 0, .3); this.set('rf', -.6 * s(w * .5 - .8), 0, .3); this.set('lt', .1, 0, .5 * s(w * .6)); this.set('rt', -.1, 0, -.5 * s(w * .6)); this.set('lc', 0, 0, -.6 + .4 * late); this.set('rc', 0, 0, -.6 - .4 * late); this.set('wa', .2 * late, 0, .3); this.set('sp', .2 * later, 0, .2); }
    else if (kind == 'die') { const c = Math.exp(-t * .55), p = t % 7.3, tw = c + .28 * Math.exp(-p * 2.2) * (t > 5 ? 1 : 0), j = s(t * 17 + this.t) * tw, j2 = s(t * 13.3) * tw; this.set('lu', 1.1 + .5 * j, 0, .5 + .4 * j2); this.set('ru', -1.5 + .5 * j2, 0, .9 * c + .2 + .4 * j); this.set('lf', .5 * j2, .4, .7 + .5 * j); this.set('rf', -.9, 0, .4 + .5 * j2); this.set('lt', .35, 0, .5 * c + .3 * j); this.set('rt', -.25, 0, .25 + .35 * j2); this.set('lc', 0, 0, -.9 + .3 * j); this.set('rc', 0, 0, -.35 + .3 * j2); this.set('wa', .15 * j, .3, -.55 * c - .15 * j2); this.set('sp', 0, -.3, -.35 * c); this.set('hd', .9, .6 + .2 * j, -.6); this.neck(.15); return; }
    else if (kind == 'puppet') { const q = t * 2.6 + this.t, a = s(q), b = s(q - .9); this.ease = 1 - Math.exp(-dt * 6); this.set('lu', 1.9 + .55 * a, 0, .3 + .3 * b); this.set('ru', -1.9 + .55 * a, 0, .3 - .3 * b); this.set('lf', -.5 + .4 * b, 0, .2); this.set('rf', .5 + .4 * b, 0, .2); this.set('wa', .3 * b, .3 * a, -.25); this.set('sp', -.3 * a, 0, -.3); this.set('lt', .15 + .25 * b, 0, .3 * a); this.set('rt', -.15 + .25 * b, 0, -.3 * a); this.set('lc', 0, 0, -.4 + .3 * b); this.set('rc', 0, 0, -.4 - .3 * b); this.set('hd', .7 + .3 * b, .5 * a, -.75); this.neck(.5); return; }
    else if (kind == 'unison') { const q = t * 3.1, a = Math.pow(Math.abs(s(q * .5)), .35) * Math.sign(s(q * .5)), b = Math.sign(s(q)) * Math.pow(Math.abs(s(q)), .4); this.ease = 1 - Math.exp(-dt * 9); this.set('lu', 1.5 + .9 * a, 0, .3); this.set('ru', -1.5 + .9 * a, 0, .3); this.set('lf', .9 * b, 0, .3); this.set('rf', .9 * b, 0, .3); this.set('wa', .45 * a, 0, .1 * b); this.set('sp', -.4 * a, .3 * b, -.1); this.set('lt', .3 + .3 * a, 0, .35); this.set('rt', -.3 + .3 * a, 0, .35); this.set('lc', 0, 0, -.7); this.set('rc', 0, 0, -.7); }
    else if (kind == 'reach') { this.set('lu', .25 + .1 * s(w), .2, 1.65 + .12 * late); this.set('ru', -.25 - .1 * late, -.2, 1.65 + .12 * s(w)); this.set('lf', 0, 0, .15 + .2 * later); this.set('rf', 0, 0, .15 + .2 * late); this.set('wa', .1 * slow, 0, -.45); this.set('sp', 0, 0, -.2); this.set('lt', .05, 0, .35); this.set('rt', -.05, 0, -.25); this.set('lc', 0, 0, -.2); this.set('rc', 0, 0, -.5); }
    else if (kind == 'crawl') { const q = t * 4.2, a = s(q), b = s(q + 1.57); this.set('lu', .75 + .35 * a, 0, 1.25 + .3 * b); this.set('ru', -.75 + .35 * a, 0, 1.25 - .3 * b); this.set('lf', -.3, 0, .9); this.set('rf', .3, 0, .9); this.set('lt', .75 - .3 * a, 0, 1.45 - .25 * b); this.set('rt', -.75 - .3 * a, 0, 1.45 + .25 * b); this.set('lc', 0, 0, -1.75); this.set('rc', 0, 0, -1.75); this.set('wa', .22 * a, .2 * b, .1); this.set('sp', -.25 * a, 0, -.25); }
    else if (kind == 'march') { const m = t * 5.2 + this.t, a = s(m), b = s(m - .7); this.set('lt', 0, 0, .5 * a); this.set('rt', 0, 0, -.5 * a); this.set('lc', 0, 0, -.75 * Math.max(0, -b)); this.set('rc', 0, 0, -.75 * Math.max(0, b)); this.set('ru', -.35, 0, 2.3 + .15 * b); this.set('rf', 0, 0, .5); this.set('lu', .3, 0, .9 + .2 * a); this.set('lf', 0, 0, .5); this.set('wa', .12 * a, 0, -.25); this.set('sp', .1 * b, 0, -.1); }
    else if (kind == 'stab') { this.ease = 1 - Math.exp(-dt * 16); const u = this.up ?? 1, lo = this.low || 0; this.set('ru', -.2, 0, .75 + 2.0 * u - .3 * lo); this.set('rf', 0, 0, .25 + .85 * u); this.set('lu', .35, 0, 1.2 - .3 * u); this.set('lf', 0, 0, .5); this.set('wa', .12 * s(this.t * 5), .25 * (u - .5), .18 * u - .32 * (1 - u) - .75 * lo); this.set('sp', 0, .2 * (u - .5), .15 * u - .3 * (1 - u) - .35 * lo); this.set('lt', 0, 0, .4 + .7 * lo); this.set('lc', 0, 0, -.5 - .7 * lo); this.set('rt', 0, 0, -.3 + .5 * lo); this.set('rc', 0, 0, -.25 - .6 * lo); }
    else if (kind == 'torn') { const j = this.jolt || 0, a = s(t * 9 + this.t), b = s(t * 7.3); this.ease = 1 - Math.exp(-dt * 13); this.set('lu', 1.3 + .5 * a, 0, .7 + .5 * b); this.set('ru', -1.3 - .5 * b, 0, .7 + .5 * a); this.set('lf', .5 * a, 0, 1); this.set('rf', .5 * b, 0, 1); this.set('wa', .35 * j * a, .5 * j * b, .3 - .75 * j); this.set('sp', .3 * j * b, 0, .3 - .4 * j); this.set('lt', .1, 0, .25 + .3 * j); this.set('rt', -.1, 0, -.1); this.set('lc', 0, 0, -.35 - .5 * j); this.set('rc', 0, 0, -.3 - .5 * j); this.set('hd', .5 * a * j, .4 * b, .7 - 1.0 * j); this.neck(.5); return; }
    // Heads loll, stretch, and turn further than necks allow.
    if (look != null) { this.set('hd', .55 * s(this.t * 7) * Math.min(1, Math.abs(look)), look, .05); this.neck(.9); }
    else { this.set('hd', .65 * slow + .15 * late, .5 * s(w * .21), kind == 'laugh' ? .55 : .15 + .2 * later); this.neck(.12 + .22 * Math.max(0, s(t * .5 + this.t))); }
  }
  neck(v) { this.nk = (this.nk || 0) + (v - (this.nk || 0)) * this.ease * .6; const b = this.b.hd; b.p0 ??= b.position.clone(); b.position.copy(b.p0).multiplyScalar(1 + this.nk * 1.6); }
}
export class Lady {
  constructor(src, i) {
    this.o = new T.Group(); this.sw = new T.Group(); this.o.add(this.sw); this.t = R() * 9;
    const c = [['#f2c21e', '#d8420f'], ['#e85a8a', '#8a1450'], ['#22b8a4', '#0a4a7a'], ['#f4ead0', '#e88a5a'], ['#d8201c', '#5a0a3a'], ['#8a4ac8', '#2a1a7a']][i % 6];
    const d = src.clone(); d.traverse(o => { if (o.isMesh) { o.material = paintMat({ map: o.material.map, s: 2.2, streak: .8, fleck: 1, side: T.DoubleSide, uni: { uGore: this.gore = { value: 0 }, uCut: this.cut = { value: 0 }, uCo: { value: new T.Color(c[0]) }, uCb: { value: new T.Color(c[1]) } }, head: 'uniform vec3 uCo,uCb;uniform float uGore,uCut;', body: `
      float lu=dot(diffuseColor.rgb,vec3(.33)),sa=diffuseColor.r-diffuseColor.b;vec3 cc=mix(uCo,uCb,smoothstep(.45,.8,b2.g))*(.3+4.2*lu);cc=mix(cc,vec3(1.,.93,.8),smoothstep(.3,.42,lu)*.6);diffuseColor.rgb=cc;float gz=smoothstep(.0,.05,uGore*.62-.98+b2.g*.8+.3*(b1.r-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.002,.012)*(.4+.9*b1.r),gz);` }); o.castShadow = true; } });
    d.position.set(.05, 0, .03); d.scale.set(1.08, 1.02, 1.08); this.sw.add(d);
    const skin = paintMat({ color: SKIN[(i + 1) % 5][0], col2: SKIN[(i + 1) % 5][3], s: 4, ink: .6 });
    const arm = s => { const a = new T.Vector3(s * .2, 1.24, 0), b = new T.Vector3(s * .33, 1.02, .16), c2 = new T.Vector3(s * .2, 1.14, .46); return [new T.TubeGeometry(new T.CatmullRomCurve3([a, b, c2]), 12, .036, 8), new T.SphereGeometry(.05, 9, 7).scale(.8, .6, 1.3).translate(c2.x, c2.y, c2.z)]; };
    const nk = new T.LatheGeometry([[.001, 1.18], [.17, 1.2], [.14, 1.28], [.062, 1.34], [.055, 1.5], [.001, 1.5]].map(p => new T.Vector2(...p)), 16).scale(1, 1, .75);
    const sk = new T.Mesh(mergeGeometries([nk, ...arm(1), ...arm(-1)]), skin); sk.castShadow = true; this.sw.add(sk);
    const h = this.hd = new T.Group(); h.position.set(0, 1.56, .02); this.sw.add(h);
    const f = mask({ nose: rr(.6, 1.2), chin: rr(.4, 1.1), brow: rr(.4, 1), cheek: rr(1, 1.6), skin: SKIN[(i + 1) % 5], lip: '#e01030', iris: pick(['#2389c9', '#28a060', '#d8a010']) }); f.scale.set(.155, .175, .15); f.castShadow = true; h.add(f); this.mask = f;
    h.add(new T.Mesh(new T.CylinderGeometry(.05, .062, .34, 12).translate(0, -.26, -.01), skin)); const wg = [], H = rr(.24, .42); wg.push(new T.SphereGeometry(1, 14, 12).scale(.15, H, .135).translate(0, .09 + H * .55, -.075)); const RN = Math.round(H / .06) + 1; for (let y = 0; y < RN; y++) { const u = y / RN, rad = .165 * Math.sqrt(1 - u * u * .85), n = 9 - Math.round(u * 3); for (let k = 0; k < n; k++) { const a = (k + y % 2 * .5) / n * 6.283; wg.push(new T.TorusGeometry(.034, .021, 6, 9).scale(1.15, 1, 1.4).rotateY(a).translate(Math.sin(a) * rad, .08 + u * H * 1.5, Math.cos(a) * rad - .075)); } } for (const s of [-1, 1]) for (let k = 0; k < 4; k++) wg.push(new T.SphereGeometry(.055, 9, 7).scale(1.25, .75, 1).translate(s * (.165 - k * .008), .08 - k * .085, -.05));
    const w = new T.Mesh(mergeGeometries(wg), paintMat({ color: pick(['#f0e8e0', '#f2a8b8', '#a8dcd8', '#f0d8a0']), col2: '#a05a8a', s: 5, streak: 1 })); w.castShadow = true; h.add(w);
    const or = []; for (let k = 0; k < 9; k++) { const a = rr(-1.4, 1.4), y = rr(.12, .1 + H * 1.2); or.push(new T.SphereGeometry(rr(.02, .042), 7, 5).translate(Math.sin(a) * .18, y, Math.cos(a) * .165 - .075)); } or.push(new T.TorusGeometry(.075, .014, 6, 18).rotateX(1.35).translate(0, -.17, 0)); h.add(new T.Mesh(mergeGeometries(or), gold()));
    this.sh = blobShadow(.8); this.o.add(this.sh);
  }
  pose(k, t, look, dt = .016) {
    const e = 1 - Math.exp(-dt * 5), s = Math.sin, w = t * 2.5 + this.t, R = this.sw.rotation, H = this.hd.rotation; let a, b;
    if (k == 'puppet') { const q = t * 2.6 + this.t; a = [.25 * s(q), .4 * s(q * .5), .3 * s(q - .8)]; b = [.8, .4 * s(q), .7 * s(q - .6)]; }
    else if (k == 'unison') { const q = t * 3.1, z = Math.pow(Math.abs(s(q * .5)), .35) * Math.sign(s(q * .5)); a = [.1, 0, .34 * z]; b = look != null ? [0, look, -.7 * z] : [0, 0, -.7 * z]; R.z += (a[2] - R.z) * e * 1.5; }
    else if (k == 'reach') { a = [.38, 0, .08 * s(w)]; b = [-.2, look || 0, .6 * s(this.t * 7)]; }
    else if (k == 'die') { const c = Math.exp(-t * .55), j = s(t * 16) * c; a = [.12 * j, 0, .1 * j]; b = [-.5, .7 + .3 * j, .7]; }
    else if (k == 'march' || k == 'stab') { const u = k == 'stab' ? this.up ?? 1 : .8, lo = k == 'stab' ? this.low || 0 : 0; a = [.42 - .55 * u + .5 * lo, .3 * (u - .5), .06 * s(w)]; b = look != null ? [0, look, .5 * s(this.t * 7)] : [.25, 0, .3 * s(w)]; R.x += (a[0] - R.x) * e * 1.6; }
    else { a = [.1 * s(w * .5) - .12 * Math.max(0, s(t * .37 + this.t)), .12 * s(w * .5 - .6), .13 * s(w * .5 - .3)]; b = look != null ? [.05, look, .5 * s(this.t * 7) * Math.min(1, Math.abs(look))] : [-.15 + .25 * s(w * .5 - 1.2), .6 * s(t * .4 + this.t), .55 * s(t * .33 + this.t * 2)]; }
    R.x += (a[0] - R.x) * e; R.y += (a[1] - R.y) * e; R.z += (a[2] - R.z) * e; H.x += (b[0] - H.x) * e; H.y += (b[1] - H.y) * e; H.z += (b[2] - H.z) * e;
    this.nk = (this.nk || 0) + ((look != null ? .2 : k == 'die' ? 0 : .05 + .05 * s(t * .5 + this.t)) - (this.nk || 0)) * e * .6; this.hd.position.y = 1.56 + this.nk; this.sw.position.y = .03 + .03 * s(w);
  }
}

export function buildGuests(S, M) {
  M.lord.traverse(o => { if (o.isSkinnedMesh) Lord.geo = [bulge(o.geometry, .28), bulge(o.geometry, .75), bulge(o.geometry, .1)]; });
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
  for (const s of [0, 1]) { const f = lord(); f.sh.visible = false; f.fly = true; add(f, 'fly', t => { const a = t * .22 + s * 3.4; if (s) f.crawl = true; return [Math.cos(a) * 5.2, 5.0 + s * .9 + .5 * Math.sin(t * .7 + s), 1 + Math.sin(a) * 9, -a, 1.15]; }); }
  // The player's own body, seen only once.
  G.you = new Lord(M.lord, 5); G.you.name = '당신'; G.you.i = 40; G.you.head = G.you.face; G.you.o.visible = false; S.add(G.you.o);
  return G;
}

// Guests: rigged lords, rococo ladies, their masks and the never-ending waltz.
import * as T from 'three';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
import { clone } from './vendor/utils/SkeletonUtils.js';
import { paintMat, rr, pick, R } from './paint.js';
import { mask } from './masks.js';
import { blobShadow, POOL } from './hall.js';

const BONES = { lu: 'L_Upperarm', lf: 'L_Forearm_', ru: 'R_Upperarm', rf: 'R_Forearm_', lt: 'L_Thigh_', lc: 'L_Calf_', rt: 'R_Thigh_', rc: 'R_Calf_', wa: 'Waist', sp: 'Spine02', hd: 'Head' };
const q1 = new T.Quaternion(), q2 = new T.Quaternion(), e1 = new T.Euler(), v1 = new T.Vector3();
// Every suspect has a readable hat, mask and coat; no two share all three.
export const HAT = { bicorne: '검은 이각모', crown: '금관', laurel: '월계관', plume: '깃털 관' };
export const FACE = ['흰', '옥색', '금빛', '분홍'], COAT = ['파란', '붉은', '청록색', '보라색', '주황색'];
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
    const mat = paintMat({ s: 3.2, streak: .7, fleck: 1, uni: { uCo: { value: new T.Color(coat[0]) }, uCb: { value: new T.Color(coat[1]) }, uPa: { value: new T.Color(pick(['#e8a020', '#d8491a', '#e8dcc0'])) } }, head: 'uniform vec3 uCo,uCb,uPa;', body: `
      float lu=dot(diffuseColor.rgb,vec3(.33));float cm=(1.-smoothstep(.10,.24,lu))*step(vO.y,.86);
      vec3 cc=mix(uCo,uCb,smoothstep(.45,.75,b2.g))*(.45+7.*lu);diffuseColor.rgb=mix(diffuseColor.rgb*1.25,cc,cm);
      if(vO.y<.29&&vO.y>.045)diffuseColor.rgb=mix(uPa,vec3(.9,.85,.7),step(vO.y,.2))*(.6+.5*b1.r);
      float fr=smoothstep(-.01,.02,vO.x);float az=abs(vO.z);float tr=smoothstep(.009,.004,abs(az-.034-.05*max(0.,.6-vO.y)))*fr*step(.32,vO.y)*step(vO.y,.8);
      float bt=smoothstep(.0085,.006,length(vec2(az-.056,mod(vO.y,.05)-.025)))*fr*step(.4,vO.y)*step(vO.y,.78);
      float ep=smoothstep(.772,.782,vO.y+.02*(b1.r-.5))*smoothstep(.062,.07,az)*step(az,.14);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.55,.06)*(.6+.7*b1.r),clamp(tr+bt+ep,0.,1.));` });
    const g = Lord.geo[i % 3]; let old;
    m.traverse(o => { if (o.isSkinnedMesh) { mat.map = old = o.material.map; o.geometry = g; o.material = mat; o.castShadow = true; o.frustumCulled = false; } for (const k in BONES) if (o.isBone && !this.b[k] && o.name.startsWith(BONES[k])) this.b[k] = o; });
    this.in.updateMatrixWorld(true); const root = this.in.getWorldQuaternion(new T.Quaternion()).invert();
    for (const k in this.b) { const b = this.b[k]; this.rest[k] = { p: root.clone().multiply(b.parent.getWorldQuaternion(new T.Quaternion())), q: b.quaternion.clone() }; this.rest[k].pi = this.rest[k].p.clone().invert(); }
    const h = this.face = new T.Group(); h.rotation.y = Math.PI / 2; h.position.set(.055, 1.605, 0); this.in.add(h);
    const f = mask({ nose: rr(.7, 1.7), chin: rr(.5, 1.7), brow: rr(.6, 1.5), cheek: rr(.7, 1.5), skin: SKIN[faceN], iris: pick(['#2389c9', '#d8a010', '#28a060', '#c02828']) }); f.scale.set(.172, .185, .165); f.castShadow = true; h.add(f);
    const hat = hats[hatN](); hat.position.set(0, 0, -.05); this.mask = f; this.hat = hat; hat.scale.setScalar(1.08); h.add(hat);
    this.o.updateMatrixWorld(true); this.b.hd.attach(h);
    this.sh = blobShadow(.55); this.o.add(this.sh);
  }
  // Rotate a bone about model axes: x = forward, y = up, z = the figure's right.
  set(k, x, y, z) { const r = this.rest[k]; this.b[k].quaternion.copy(r.pi).multiply(q1.setFromEuler(e1.set(x, y, z, 'YZX'))).multiply(r.p).multiply(r.q); }
  pose(kind, t, look) {
    const s = Math.sin, w = t * 4.6 + this.t, st = s(w);
    if (kind == 'waltz') { this.set('lu', .95 + .1 * st, 0, .35); this.set('lf', .2, 0, .3); this.set('ru', -.45, 0, .85 + .08 * st); this.set('rf', 0, .5, .9); this.set('lt', 0, 0, .38 * st); this.set('rt', 0, 0, -.38 * st); this.set('lc', 0, 0, -.5 * Math.max(0, -st)); this.set('rc', 0, 0, -.5 * Math.max(0, st)); this.set('wa', .08 * s(w * .5), 0, -.08); }
    else if (kind == 'toast') { this.set('ru', -1.9 + .25 * s(w * .5), 0, .5); this.set('rf', -.3, 0, .5 + .2 * st); this.set('lu', .7 + .3 * s(w * .37), 0, .3); this.set('lf', .3, 0, .9 + .3 * s(w * .6)); this.set('wa', .12 * s(w * .5), .25 * s(w * .23), .1 * s(w * .31)); this.set('lt', .05, 0, .06 * st); this.set('rt', -.05, 0, -.06 * st); }
    else if (kind == 'laugh') { this.set('lu', .3, 0, .5 + .1 * st); this.set('lf', .5, 0, 1.6); this.set('ru', -.3, 0, .5 + .1 * st); this.set('rf', -.5, 0, 1.6); this.set('wa', 0, 0, .18 * Math.abs(s(w * .9))); }
    else if (kind == 'fly') { this.set('lu', 1.2 + .7 * s(w * .5), 0, .4); this.set('ru', -1.2 - .7 * s(w * .5), 0, .4); this.set('lf', .4 * st, 0, .3); this.set('rf', -.4 * st, 0, .3); this.set('lt', .1, 0, .5 * s(w * .6)); this.set('rt', -.1, 0, -.5 * s(w * .6)); this.set('lc', 0, 0, -.6); this.set('rc', 0, 0, -.6); this.set('wa', 0, 0, .3); }
    if (look != null) this.set('hd', 0, look, 0); else this.set('hd', .16 * s(w * .5), .3 * s(w * .21), kind == 'laugh' ? .3 + .1 * st : .1 + .08 * s(w * .8));
  }
}
export class Lady {
  constructor(src, i) {
    this.o = new T.Group(); this.sw = new T.Group(); this.o.add(this.sw); this.t = R() * 9;
    const c = [['#f2c21e', '#d8420f'], ['#e85a8a', '#8a1450'], ['#22b8a4', '#0a4a7a'], ['#f4ead0', '#e88a5a'], ['#d8201c', '#5a0a3a'], ['#8a4ac8', '#2a1a7a']][i % 6];
    const d = src.clone(); d.traverse(o => { if (o.isMesh) { o.material = paintMat({ map: o.material.map, s: 2.2, streak: .8, fleck: 1, side: T.DoubleSide, uni: { uCo: { value: new T.Color(c[0]) }, uCb: { value: new T.Color(c[1]) } }, head: 'uniform vec3 uCo,uCb;', body: `
      float lu=dot(diffuseColor.rgb,vec3(.33)),sa=diffuseColor.r-diffuseColor.b;vec3 cc=mix(uCo,uCb,smoothstep(.45,.8,b2.g))*(.3+4.2*lu);cc=mix(cc,vec3(1.,.93,.8),smoothstep(.3,.42,lu)*.6);diffuseColor.rgb=cc;` }); o.castShadow = true; } });
    d.position.set(.05, 0, .03); d.scale.set(1.08, 1.02, 1.08); this.sw.add(d);
    const skin = paintMat({ color: SKIN[(i + 1) % 5][0], col2: SKIN[(i + 1) % 5][3], s: 4, ink: .6 });
    const arm = s => { const a = new T.Vector3(s * .2, 1.24, 0), b = new T.Vector3(s * .33, 1.02, .16), c2 = new T.Vector3(s * .2, 1.14, .46); return [new T.TubeGeometry(new T.CatmullRomCurve3([a, b, c2]), 12, .036, 8), new T.SphereGeometry(.05, 9, 7).scale(.8, .6, 1.3).translate(c2.x, c2.y, c2.z)]; };
    const nk = new T.LatheGeometry([[.001, 1.18], [.17, 1.2], [.14, 1.28], [.062, 1.34], [.055, 1.5], [.001, 1.5]].map(p => new T.Vector2(...p)), 16).scale(1, 1, .75);
    const sk = new T.Mesh(mergeGeometries([nk, ...arm(1), ...arm(-1)]), skin); sk.castShadow = true; this.sw.add(sk);
    const h = this.hd = new T.Group(); h.position.set(0, 1.56, .02); this.sw.add(h);
    const f = mask({ nose: rr(.6, 1.2), chin: rr(.4, 1.1), brow: rr(.4, 1), cheek: rr(1, 1.6), skin: SKIN[(i + 1) % 5], lip: '#e01030', iris: pick(['#2389c9', '#28a060', '#d8a010']) }); f.scale.set(.155, .175, .15); f.castShadow = true; h.add(f);
    const wg = [], H = rr(.24, .42); wg.push(new T.SphereGeometry(1, 14, 12).scale(.15, H, .135).translate(0, .09 + H * .55, -.075)); const RN = Math.round(H / .06) + 1; for (let y = 0; y < RN; y++) { const u = y / RN, rad = .165 * Math.sqrt(1 - u * u * .85), n = 9 - Math.round(u * 3); for (let k = 0; k < n; k++) { const a = (k + y % 2 * .5) / n * 6.283; wg.push(new T.TorusGeometry(.034, .021, 6, 9).scale(1.15, 1, 1.4).rotateY(a).translate(Math.sin(a) * rad, .08 + u * H * 1.5, Math.cos(a) * rad - .075)); } } for (const s of [-1, 1]) for (let k = 0; k < 4; k++) wg.push(new T.SphereGeometry(.055, 9, 7).scale(1.25, .75, 1).translate(s * (.165 - k * .008), .08 - k * .085, -.05));
    const w = new T.Mesh(mergeGeometries(wg), paintMat({ color: pick(['#f0e8e0', '#f2a8b8', '#a8dcd8', '#f0d8a0']), col2: '#a05a8a', s: 5, streak: 1 })); w.castShadow = true; h.add(w);
    const or = []; for (let k = 0; k < 9; k++) { const a = rr(-1.4, 1.4), y = rr(.12, .1 + H * 1.2); or.push(new T.SphereGeometry(rr(.02, .042), 7, 5).translate(Math.sin(a) * .18, y, Math.cos(a) * .165 - .075)); } or.push(new T.TorusGeometry(.075, .014, 6, 18).rotateX(1.35).translate(0, -.17, 0)); h.add(new T.Mesh(mergeGeometries(or), gold()));
    this.sh = blobShadow(.8); this.o.add(this.sh);
  }
  pose(k, t, look) { const w = t * 4.6 + this.t; this.sw.rotation.set(.05 * Math.sin(w), 0, .07 * Math.sin(w * .5)); this.sw.position.y = .03 * Math.abs(Math.sin(w)); if (look != null) this.hd.rotation.set(0, look, 0); else this.hd.rotation.set(-.1 + .1 * Math.sin(w * .8), .4 * Math.sin(w * .23), .14 * Math.sin(w * .5)); }
}

export function buildGuests(S, M) {
  M.lord.traverse(o => { if (o.isSkinnedMesh) Lord.geo = [bulge(o.geometry, .28), bulge(o.geometry, .75), bulge(o.geometry, .1)]; });
  const G = []; let li = 0, la = 0; const lord = () => new Lord(M.lord, li++), lady = () => new Lady(M.dress, la++);
  const add = (a, kind, f) => { S.add(a.o); a.kind = kind; a.f = f; a.i = G.length; G.push(a); return a; };
  // Couples orbit the pool on a rounded track.
  const X = POOL.x + 1.5, Z0 = POOL.z0 - 1.6, Z1 = POOL.z1 + .9, zc = (Z0 + Z1) / 2, hz = (Z1 - Z0) / 2;
  const track = a => { const c = Math.cos(a), s = Math.sin(a), n = Math.pow(Math.pow(Math.abs(c), 6) + Math.pow(Math.abs(s), 6), -1 / 6); return [c * n * X, zc + s * n * hz]; };
  const N = 6; for (let i = 0; i < N; i++) {
    const spd = .075, a0 = i / N * 6.283 + .35; const L = lord(), D = lady(); L.couple = D.couple = i;
    const at = (t, s) => { const [x, z] = track(a0 + t * spd), r = -t * 1.5 + i; return [x + Math.sin(r) * .36 * s, 0, z + Math.cos(r) * .36 * s, s > 0 ? r + Math.PI : r]; };
    add(L, 'waltz', t => at(t, 1)); add(D, 'waltz', t => at(t, -1));
  }
  const still = (a, kind, x, y, z, r) => add(a, kind, t => [x, y + (y < -.1 ? .05 * Math.sin(t * 2 + x) : 0), z, r + .15 * Math.sin(t * .4 + z)]);
  still(lord(), 'toast', -1.9, -.72, 6.6, .5); still(lord(), 'laugh', 2.4, -.72, -2.6, -.6); still(lord(), 'toast', -2.6, -.72, -4.2, .9); still(lady(), 'x', 2.5, -.55, 7.4, -.5);
  const [k1, k2] = [lady(), lord()]; still(k1, 'x', -4.6, .25, -16.2, .7); still(k2, 'laugh', 4.5, .25, -16.3, -.7); k2.o.scale.setScalar(1.12);
  still(lady(), 'x', 7.0, 0, 16.2, -2.2);
  for (const s of [0, 1]) { const f = lord(); f.sh.visible = false; f.fly = true; add(f, 'fly', t => { const a = t * .22 + s * 3.4; return [Math.cos(a) * 5.2, 5.0 + s * .9 + .5 * Math.sin(t * .7 + s), 1 + Math.sin(a) * 9, -a, 1.15]; }); }
  return G;
}

// What the player holds: a lantern hung from the left fist, swinging as they move, and a right hand that comes up only to fight.
import * as T from 'three';
import { paintMat } from './paint.js';

const near = (a, b, k) => a + (b - a) * Math.min(1, k), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), M = new T.Matrix4(), e = new T.Euler();
// Aim a hand: `x` where the knuckles point, `y` toward the index finger of the right one, the little finger of the left (the right is the left in a mirror).
const aim = (o, x, y) => { X.set(...x).normalize(); Y.set(...y); Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X); o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); };

export class Hands {
  constructor(S, cam, gl, touch) {
    this.cam = cam; S.add(cam); const geo = gl.hand.getObjectByProperty('isMesh', true), g0 = geo.geometry, g1 = g0.clone(); g1.setAttribute('position', g0.attributes._grip); g1.setAttribute('normal', g0.attributes._gnor);
    // Old burns run over the back of both hands.
    const skin = paintMat({ map: geo.material.map, color: '#d9b8a8', s: 9, streak: .15, fleck: 0, rough: .52, flesh: 1, relief: .5, side: T.DoubleSide, uni: { uBl: this.bl = { value: 0 } }, head: 'uniform float uBl;', body: `{float q=smoothstep(.42,.62,b2.g+.35*smoothstep(.06,-.09,vO.x)-.05);vec3 sc=mix(vec3(.36,.10,.07),vec3(.62,.40,.33),smoothstep(.3,.75,b1.r));diffuseColor.rgb=mix(diffuseColor.rgb,sc,q*.75);hgt=q*.0016*b1.r;oR=mix(.52,.30,q*b1.r);float bl=smoothstep(.0,.06,uBl*1.1-b2.g+.2*(b1.r-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.002,.005),bl);oR=mix(oR,.12,bl);}` });
    const wool = paintMat({ color: '#15141a', s: 9, streak: .4, fleck: .02, rough: .85, sheen: .8, relief: 1, side: T.DoubleSide }), linen = paintMat({ color: '#cfc8ba', col2: '#5a1010', s: 7, streak: .3, fleck: 0, rough: .7, side: T.DoubleSide }), brass = paintMat({ color: '#b08a45', s: 5, streak: .3, fleck: 0, rough: .3, metal: 1 });
    const sleeve = d => { const o = new T.Group(), tube = (P, m) => { const q = new T.Mesh(new T.LatheGeometry(P.map(p => new T.Vector2(...p)), 28).scale(1, 1, .86), m); o.add(q); return q; }; tube([[.034, .055], [.038, .052], [.040, .10], [.040, .14]], linen); tube([[.036, .078], [.0445, .074], [.047, .13], [.054, .22], [.062, .34], [.070, .50]], wool); for (let i = 0; i < 3; i++) o.add(new T.Mesh(new T.SphereGeometry(.0058, 10, 7).translate(.012 - .012, .092 + i * .016, .0415 + i * .001), brass)); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...d).normalize()); return o; };
    const L = this.L = new T.Group(), R = this.R = new T.Group(); cam.add(L, R);
    // The left wrist is straightened, so that the back of the hand faces the eye and the arm still comes from the left.
    const gl0 = g0.clone(), bend = -.60; for (const k of ['position', 'normal']) { const A = gl0.attributes[k] = g0.attributes[k].clone(), B = g0.attributes.position; for (let i = 0; i < A.count; i++) { const a = bend * T.MathUtils.smoothstep(-B.getX(i), -.012, .05), x = A.getX(i), y = A.getY(i); A.setXY(i, x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)); } }
    L.add(new T.Mesh(gl0, skin), sleeve([-.235 * Math.cos(bend) + .115 * Math.sin(bend), -.235 * Math.sin(bend) - .115 * Math.cos(bend), -.008])); { const m = new T.Group(); m.scale.y = -1; m.add(new T.Mesh(g1, skin), sleeve([-.249, .077, .026])); R.add(m); this.claw = m; const f = this.fist = new T.Group(); f.scale.y = -1; f.add(new T.Mesh(g0, skin), sleeve([-.235, -.115, -.008])); f.visible = false; R.add(f); } R.visible = false;
    const pv = this.pv = new T.Group(), lm = this.lamp = gl.lantern.getObjectByProperty('isMesh', true).clone(); this.glow = lm.material = lm.material.clone(); lm.scale.setScalar(.78); pv.add(lm); cam.add(pv); lm.position.y = .012; for (const o of [L, R, pv]) o.traverse(q => { q.frustumCulled = false; if (q.isMesh) { q.castShadow = false; q.receiveShadow = false; } });
    const s = this.spot = new T.SpotLight('#ffb36b', 0, 17, 1.02, .95, 1.25); if (!touch) { s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.camera.near = .35; s.shadow.camera.far = 13; s.shadow.bias = -.002; s.shadow.normalBias = .035; s.shadow.radius = 3; } this.fill = new T.PointLight('#ff9d52', 0, 6, 1.7); S.add(s, s.target, this.fill);
    this.a = new T.Vector2(); this.w = new T.Vector2(); this.on = 1; this.p = new T.Vector3(); this.lift = 0; this.yaw = 0; this.show = 1; this.fight = 0;
  }
  // The knife somebody presses into the right hand.
  give(k) { this.kn = k; k.position.set(.045, .012, -.012); k.traverse(o => { o.frustumCulled = false; o.castShadow = false; }); this.fist.add(k); }
  // `s`: {t, speed, bob, talk, dark, fight, mash, burn}; keeps the lantern swinging like a real weight.
  update(dt, s) {
    const c = this.cam, asp = c.aspect, hw = Math.tan(c.fov * Math.PI / 360) * .60 * asp, x = -Math.min(.40, hw * .74), am = Math.min(1, s.speed / 3), b = s.bob, dy = Math.atan2(Math.sin(c.rotation.y - this.yaw), Math.cos(c.rotation.y - this.yaw)) / Math.max(dt, .004); this.yaw = c.rotation.y;
    this.lift = near(this.lift, s.hide ? 1 : s.talk ? .42 : 0, dt * 4); this.fight = near(this.fight, s.fight ? 1 : 0, dt * 9); const q = this.lift, f = this.fight, cr = asp < 1 ? .05 : 0, y = -.005 + cr - .62 * q + .010 * Math.sin(s.t * 1.3) - .018 * Math.abs(Math.sin(b)) * am, z = -.60 + .05 * q;
    this.L.position.set(x + .012 * Math.cos(b) * am - .10 * q + .12 * f, y - .25 * f, z + .16 * f); aim(this.L, [.34, .52, -.78], [-1, -.06 - .06 * Math.sin(s.t * .9), -.16]);
    const hd = this.hd = near(this.hd || 0, s.held ? 1 : 0, dt * 6); this.R.visible = f > .02 || hd > .02; this.fist.visible = hd > .02 && f < .02; this.claw.visible = !this.fist.visible;
    if (this.fist.visible) { this.R.position.set(Math.min(.24, hw * .42) + .004 * Math.sin(s.t * 1.7), -.62 + (asp < 1 ? .40 : .45) * hd + .006 * Math.sin(s.t * 2.3), -.52); aim(this.R, [-.30, .55, -.78], [.22, -.86, -.30]); }
    else if (f > .02) { const m = .03 * Math.sin(s.t * 31) * f + .05 * (s.mash || 0); this.R.position.set(.07 + m * .4, -.66 + .52 * f + m, -.48 - .06 * (s.mash || 0)); aim(this.R, [-.42, .72, -.55], [-.9, -.2, .35]); }
    // Swing: turning, stepping and stopping all push the weight.
    const w = this.w, a = this.a; w.x += (-52 * a.x - 1.5 * w.x + dy * 1.25 + am * 5 * Math.cos(b)) * dt; w.y += (-52 * a.y - 1.5 * w.y + (s.speed - (this.ls ?? 0)) / Math.max(dt, .004) * .55 + am * 3.2 * Math.cos(b * 2)) * dt; this.ls = s.speed; a.x = T.MathUtils.clamp(a.x + w.x * dt, -.7, .7); a.y = T.MathUtils.clamp(a.y + w.y * dt, -.6, .6);
    X.set(...(this.grip ??= [.056, -.004, -.020])).applyQuaternion(this.L.quaternion).add(this.L.position); this.pv.position.copy(X); this.pv.quaternion.copy(c.quaternion).invert().multiply(M.extractRotation(M.makeRotationFromEuler(e.set(a.y, c.rotation.y + .35, a.x, 'YXZ'))) && new T.Quaternion().setFromEuler(e)); this.pv.visible = this.L.visible = this.show > .5;
    this.on = near(this.on, s.dark ? 0 : 1, dt * (s.dark ? 9 : 2.2)); const fl = .90 + .07 * Math.sin(s.t * 11.3) * Math.sin(s.t * 4.1) + .05 * Math.sin(s.t * 23 + Math.sin(s.t * 7)), k = this.on * fl * (this.show > .5 ? 1 : 0);
    this.glow.emissiveIntensity = 3.6 * k; this.glow.emissive.setRGB(1, .43, .11); c.updateMatrixWorld(); this.p.set(0, -.19, 0).applyMatrix4(this.pv.matrixWorld); const g = this.spot; g.position.copy(this.p); g.intensity = (this.power ?? 9) * k; this.fill.intensity = .8 * k; this.fill.position.copy(this.p); this.fill.position.y += .05;
    X.set(-.05 + a.x * .5, .02 + a.y * .4, -1).applyQuaternion(c.quaternion); g.target.position.copy(this.p).addScaledVector(X, 5); this.k = k;
  }
}

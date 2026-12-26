// A flashlight in the right hand. While it is on, the arm leaves the clip: shoulder and elbow bring the hand beside the hip,
// the wrist turns until the beam points where the head looks. Works on top of every clip.
import * as THREE from 'three';

const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion(), M = new THREE.Matrix4();
/** the turn that brings direction u0 with hinge h0 onto direction u with hinge h */
function turn(u0, h0, u, h) {
  const frame = (a, b) => { const x = a.clone().normalize(), z = b.clone().addScaledVector(x, -b.dot(x)).normalize(); return Q().setFromRotationMatrix(M.makeBasis(x, z.clone().cross(x), z)); };
  return frame(u, h).multiply(frame(u0, h0).invert());
}

export class Torch {
  constructor(person) {
    this.p = person; this.on = false; this.w = 0; this.held = new Map(); this.yaw = 0;
    const g = this.model = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: '#1c1d20', roughness: .4, metalness: .6 }), add = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; g.add(m); return m; };
    add(new THREE.CylinderGeometry(.0145, .0145, .15, 16), body, 0).castShadow = true; add(new THREE.CylinderGeometry(.025, .016, .045, 18), body, .095).castShadow = true;
    this.lens = add(new THREE.CircleGeometry(.0215, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.6, 4.8) }), .1185); this.lens.rotation.x = -Math.PI / 2;
    this.beam = new THREE.SpotLight('#fff1d8', 0, 18, .32, .6, 1.3); this.beam.position.y = .125; this.beam.target.position.y = 2; g.add(this.beam, this.beam.target);
    const air = this.air = add(new THREE.CylinderGeometry(1.45, .02, 4.6, 40, 1, true).translate(0, 2.3, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } },
      vertexShader: 'varying float a; varying vec3 n, v; void main() { a = position.y / 4.6; vec4 p = modelViewMatrix * vec4(position, 1.); v = normalize(p.xyz); n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'varying float a; varying vec3 n, v; uniform float k; void main() { float f = abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(vec3(1., .93, .80) * k * .085 * pow(1. - a, 2.2) * f * f, 1.); }' }), .12); air.renderOrder = 5;
    g.visible = false; person.bones.right_hand.add(g); this.fit();
  }

  /** measures the arm again after the body has changed */
  fit() {
    const { rest, kit, bones } = this.p, at = n => V().fromArray(rest, kit.info.joints.indexOf('right_' + n) * 3), s = at('arm'), e = at('elbow'), h = at('hand'), i = at('hand_index_1'), l = at('hand_pinky_1'), z = V(0, 0, 1);
    this.u0 = e.clone().sub(s); this.f0 = h.clone().sub(e); this.a = this.u0.length(); this.b = this.f0.length(); this.hu = this.u0.clone().cross(z); this.hf = this.f0.clone().cross(z);
    const k = i.clone().sub(l).normalize(), up = i.clone().add(l).multiplyScalar(.5).sub(h), palm = up.clone().cross(k).normalize(); this.k = k.clone().multiplyScalar(Math.cos(.34)).addScaledVector(up.clone().normalize(), Math.sin(.34)).normalize();
    this.model.position.copy(up).multiplyScalar(.90).addScaledVector(palm, -.034); this.model.quaternion.setFromUnitVectors(V(0, 1, 0), this.k);
    this.curl = []; const bend = (n, d) => this.curl.push([bones['right_hand_' + n], Q().setFromAxisAngle(k, d * Math.PI / 180)]); // k runs from the little finger to the index: bending about it closes the hand
    for (const [n, plus] of [['index', 0], ['middle', 9], ['ring', 18], ['pinky', 27]]) { bend(n + '_1', 54 + plus); bend(n + '_2', 80 + plus * .6); bend(n + '_3', 48); } bend('thumb_2', 32); bend('thumb_3', 38);
  }

  /** before the clips are applied: hand back what was changed, since the mixer writes only what moved */
  release() { for (const [b, q] of this.held) b.quaternion.copy(q); this.held.clear(); }

  /** after the clips */
  hold(dt) {
    this.w += ((this.on ? 1 : 0) - this.w) * (1 - Math.exp(-dt * 8)); const w = this.w < .004 ? 0 : this.w > .996 ? 1 : this.w; this.model.visible = w > .35; this.beam.intensity = w > .8 ? 30 : 0; this.air.material.uniforms.k.value = w > .8 ? 1 : 0; if (!w) return;
    const { bones: B, root, kit } = this.p, put = (b, q) => { this.held.set(b, b.quaternion.clone()); b.quaternion.slerp(q, w); }; root.updateMatrixWorld(true);
    const R = root.getWorldQuaternion(Q()), S = B.right_arm.getWorldPosition(V()), size = (this.a + this.b) / .53, T = V(-.05, -.445, .17).multiplyScalar(size).applyQuaternion(R).add(S).lerp(B.right_hand.getWorldPosition(V()), .14);
    const n = T.sub(S), d = Math.min(n.length(), (this.a + this.b) * .985), c = Math.min(1, (this.a ** 2 + d * d - this.b ** 2) / (2 * this.a * d)); n.normalize(); const pole = V(-.25, 0, -1).applyQuaternion(R); pole.addScaledVector(n, -pole.dot(n)).normalize();
    const U = n.clone().multiplyScalar(this.a * c).addScaledVector(pole, this.a * Math.sqrt(1 - c * c)), F = n.multiplyScalar(d).sub(U), hinge = U.clone().cross(F);
    const look = V(0, 0, 1).applyQuaternion(B.head.getWorldQuaternion(Q())).applyQuaternion(R.clone().invert()), yaw = Math.max(-.5, Math.min(.5, Math.atan2(look.x, look.z) * .7)); this.yaw += (yaw - this.yaw) * (1 - Math.exp(-dt * 7));
    const up = B.right_arm.parent.getWorldQuaternion(Q()); let q = turn(this.u0, this.hu, U, hinge); put(B.right_arm, up.clone().invert().multiply(q)); up.multiply(B.right_arm.quaternion);
    q = turn(this.f0, this.hf, F, hinge); put(B.right_elbow, up.clone().invert().multiply(q)); up.multiply(B.right_elbow.quaternion);
    const aim = V(Math.sin(this.yaw) * Math.cos(.13), -Math.sin(.13), Math.cos(this.yaw) * Math.cos(.13)).applyQuaternion(R); put(B.right_hand, up.clone().invert().multiply(Q().setFromUnitVectors(this.k.clone().applyQuaternion(q), aim).multiply(q)));
    for (const [b, t] of this.curl) put(b, t);
    for (const t of kit.extras.twist) if (/^right_(arm|elbow|hand)$/.test(t.by)) { const l = B[t.by].quaternion, ax = V(...t.axis); let a = 2 * Math.atan2(ax.x * l.x + ax.y * l.y + ax.z * l.z, l.w); a = Math.atan2(Math.sin(a), Math.cos(a)); const b = B[t.node]; this.held.set(b, b.quaternion.clone()); b.quaternion.setFromAxisAngle(ax, a * t.share); }
  }
}

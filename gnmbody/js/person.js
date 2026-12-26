// GNM Body in three.js: loads gnm_body.glb once and makes people out of it.
//   const kit = await load('./', p => ...);  const p = new Person(kit);  scene.add(p.root);
//   p.play('walk');  p.face({ jaw_drop: .5 });  p.shape({ skel0: 1.5, body0: -1 });  p.update(dt);
import * as THREE from 'three';
import { GLTFLoader } from './../vendor/loaders/GLTFLoader.js';
import { dress } from './cloth.js';

async function bytes(url, got) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const rd = r.body.getReader(), a = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; a.push(value); n += value.length; got(n); }
  const out = new Uint8Array(n); let o = 0; for (const c of a) { out.set(c, o); o += c.length; } return out.buffer;
}

/** the same bytes kept as lines of base64, for hosts that serve no binary files (tools/pack.py) */
async function text(url, got) {
  const rows = JSON.parse(new TextDecoder().decode(await bytes(url + '.json', n => got(n * .75)))), size = rows.map(r => r.length / 4 * 3 - (r.endsWith('==') ? 2 : r.endsWith('=') ? 1 : 0)), out = new Uint8Array(size.reduce((a, b) => a + b)); let o = 0;
  rows.forEach((r, k) => { const s = atob(r); for (let i = 0; i < s.length; i++) out[o + i] = s.charCodeAt(i); o += size[k]; }); return out.buffer;
}

export async function load(base, progress = () => {}, pack = 'binary') {
  const seen = [0, 0], tell = i => n => { seen[i] = n; progress(seen[0] + seen[1]); };
  const get = pack === 'text' ? text : bytes, [glb, bin, info] = await Promise.all([get(base + 'gnm_body.glb', tell(0)), get(base + 'shapes.bin', tell(1)), fetch(base + 'shapes.json').then(r => r.json())]);
  const gltf = await new GLTFLoader().parseAsync(glb, '');
  const V = info.vertices, modes = {};
  for (const m of info.modes) modes[m.kind + m.k] = { ...m, d: new Int16Array(bin, m.at, (m.kind === 'face' ? info.face : V) * 3) };
  const kit = { gltf, info, modes, V, base: new Float32Array(bin, info.base, V * 3), index: new Uint16Array(bin, info.index, info.triangles * 3), faceIds: new Uint16Array(bin, info.faceIds, info.face), extras: gltf.parser.json.extras, clips: Object.fromEntries(gltf.animations.map(a => [a.name, a])) };
  // neighbours of every vertex, for smoothing the body under the clothes
  const near = Array.from({ length: V }, () => new Set()), t = kit.index;
  for (let i = 0; i < t.length; i += 3) for (let k = 0; k < 3; k++) { near[t[i + k]].add(t[i + (k + 1) % 3]); near[t[i + (k + 1) % 3]].add(t[i + k]); }
  kit.from = new Uint32Array(V + 1); near.forEach((s, i) => kit.from[i + 1] = kit.from[i] + s.size); kit.near = new Uint16Array(kit.from[V]); near.forEach((s, i) => kit.near.set([...s], kit.from[i]));
  kit.cloth = new Float32Array(V * 4).fill(-1);
  gltf.scene.traverse(o => { if (o.isMesh) { const id = o.geometry.attributes._vid, c = o.geometry.attributes._cloth; for (let i = 0; i < id.count; i++) for (let k = 0; k < 4; k++) kit.cloth[id.getX(i) * 4 + k] = c.getComponent(i, k); } });
  return kit;
}

const sat = x => x < 0 ? 0 : x > 1 ? 1 : x, step = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };

function normals(p, t, n) {
  n.fill(0);
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    n[a] += x; n[a + 1] += y; n[a + 2] += z; n[b] += x; n[b + 1] += y; n[b + 2] += z; n[c] += x; n[c + 1] += y; n[c + 2] += z;
  }
  for (let i = 0; i < n.length; i += 3) { const l = 1 / (Math.hypot(n[i], n[i + 1], n[i + 2]) || 1); n[i] *= l; n[i + 1] *= l; n[i + 2] *= l; }
}

export class Person {
  constructor(kit, look = {}) {
    this.kit = kit; this.root = new THREE.Group(); this.meshes = {}; this.bones = {}; this.dressed = look.dressed ?? true;
    const nodes = new Map(), copy = (o, up) => {
      const n = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry.clone(), o.material) : o.isBone ? new THREE.Bone() : new THREE.Group();
      n.name = o.name; n.position.copy(o.position); n.quaternion.copy(o.quaternion); nodes.set(o, n); up.add(n); o.children.forEach(c => copy(c, n));
      if (o.isSkinnedMesh) this.meshes[o.name] = n; else this.bones[o.name] = n;
    };
    kit.gltf.scene.children.forEach(c => copy(c, this.root));
    const src = []; kit.gltf.scene.traverse(o => o.isSkinnedMesh && src.push(o)); const s0 = src[0].skeleton;
    this.skeleton = new THREE.Skeleton(s0.bones.map(b => nodes.get(b)), s0.boneInverses.map(m => m.clone()));
    for (const o of src) { const m = nodes.get(o); m.bind(this.skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = o.name !== 'cornea'; m.receiveShadow = true; if (o.morphTargetDictionary) { m.morphTargetDictionary = o.morphTargetDictionary; m.morphTargetInfluences = new Array(68).fill(0); } }
    this.follow = s0.bones.map(b => { while (!kit.info.joints.includes(b.name)) b = b.parent; return kit.info.joints.indexOf(b.name); }); // the control joint of every skinning joint
    this.rest = Float32Array.from(kit.info.rest); this.p = new Float32Array(kit.V * 3); this.q = new Float32Array(kit.V * 3); this.n = new Float32Array(kit.V * 3); this.coef = {};
    for (const m of Object.values(this.meshes)) { // where a point sits on the average body: clothes, brows and pores are drawn from this
      const id = m.geometry.attributes._vid, a = new Float32Array(id.count * 3); for (let i = 0; i < id.count; i++) for (let k = 0; k < 3; k++) a[i * 3 + k] = kit.base[id.getX(i) * 3 + k];
      m.geometry.setAttribute('aRest', new THREE.BufferAttribute(a, 3));
    }
    this.look = dress(this, look); this.mixer = new THREE.AnimationMixer(this.root); this.acts = {}; this.now = null; this.want = {}; this.have = {}; this.t = 0; this.blinkAt = 2; this.gaze = new THREE.Vector2(); this.eye = new THREE.Vector2(); this.saccade = 0;
    this.shape({});
  }

  /** proportions in standard deviations: skel0..4 (bones), body0..7 (flesh), face0..13 */
  shape(set, replace = false) {
    const { kit } = this, { V, info } = kit, p = this.p; if (replace) this.coef = {}; Object.assign(this.coef, set);
    p.set(kit.base); const rest = this.rest; rest.set(info.rest);
    for (const [k, w] of Object.entries(this.coef)) {
      const m = kit.modes[k]; if (!m || !w) continue; const s = m.scale * w, d = m.d;
      if (m.kind === 'face') for (let i = 0; i < info.face; i++) { const v = kit.faceIds[i] * 3; p[v] += d[i * 3] * s; p[v + 1] += d[i * 3 + 1] * s; p[v + 2] += d[i * 3 + 2] * s; }
      else for (let i = 0; i < p.length; i++) p[i] += d[i] * s;
      if (m.joints) for (let i = 0; i < rest.length; i++) rest[i] += m.joints[i] * w;
    }
    info.joints.forEach((n, i) => { const b = this.bones[n], up = info.joints.indexOf(b.parent.name); for (let k = 0; k < 3; k++) b.position.setComponent(k, rest[i * 3 + k] - (up < 0 ? 0 : rest[up * 3 + k])); });
    this.skeleton.boneInverses.forEach((m, i) => { const j = this.follow[i] * 3; m.makeTranslation(-rest[j], -rest[j + 1], -rest[j + 2]); });
    this.stride = rest[1] / info.rest[1]; this.wear();
  }

  /** writes the body into the meshes, with the clothes puffed out over it */
  wear() {
    const { kit, p, n } = this, { V, cloth, from, near } = kit; let q = p;
    if (this.dressed) {
      q = this.q; q.set(p); const w = this.soft ??= Float32Array.from({ length: V }, (_, i) => Math.max(step(0, .5, cloth[i * 4]), step(0, .5, cloth[i * 4 + 1]) * .7, step(0, .5, cloth[i * 4 + 2]), step(0, .3, cloth[i * 4 + 3])));
      const o = this.tmp ??= new Float32Array(V * 3);
      for (let r = 0; r < 10; r++) { o.set(q); for (let i = 0; i < V; i++) { const k = w[i] * .6; if (!k) continue; let x = 0, y = 0, z = 0; const a = from[i], b = from[i + 1]; for (let j = a; j < b; j++) { const m = near[j] * 3; x += o[m]; y += o[m + 1]; z += o[m + 2]; } const s = 1 / (b - a), v = i * 3; q[v] += (x * s - o[v]) * k; q[v + 1] += (y * s - o[v + 1]) * k; q[v + 2] += (z * s - o[v + 2]) * k; } }
      normals(q, kit.index, n); const T = this.look.thick;
      for (let i = 0; i < V; i++) {
        const s = cloth[i * 4] * .06, t = cloth[i * 4 + 1] * .06, b = cloth[i * 4 + 2] * .06, h = cloth[i * 4 + 3] * .06; if (Math.max(s, t, b, h) < -.010) continue;
        const rib = e => 1 + .35 * step(.03, .018, e), on = e => step(-.010, .004, e);
        const d = Math.max(on(s) * T.sweater * rib(s), on(t) * T.trousers, on(b) * T.boots * rib(b), on(h) * T.hat * (1 + .5 * step(.036, .03, h))), v = i * 3;
        q[v] += n[v] * d; q[v + 1] += n[v + 1] * d; q[v + 2] += n[v + 2] * d;
      }
    }
    normals(q, kit.index, n);
    for (const m of Object.values(this.meshes)) {
      const g = m.geometry, id = g.attributes._vid, P = g.attributes.position, N = g.attributes.normal;
      for (let i = 0; i < id.count; i++) { const v = id.getX(i) * 3; P.setXYZ(i, q[v], q[v + 1], q[v + 2]); N.setXYZ(i, n[v], n[v + 1], n[v + 2]); } P.needsUpdate = N.needsUpdate = true;
    }
    this.look.worn(this.dressed);
  }

  play(name, fade = .25, rate = 1) {
    const a = this.acts[name] ??= this.mixer.clipAction(this.kit.clips[name]); a.timeScale = rate; if (this.now === name) return a;
    const was = this.acts[this.now], step = ['walk', 'run', 'limp', 'creep']; a.reset(); a.timeScale = rate;
    if (was && step.includes(name) && step.includes(this.now)) a.time = was.time / was.getClip().duration * a.getClip().duration;
    a.setEffectiveWeight(1).play(); if (was) was.crossFadeTo(a, fade, false); this.now = name; return a;
  }

  face(want) { this.want = want; }

  update(dt) {
    this.t += dt; this.mixer.update(dt); if (this.now) this.bones.hips.position.multiplyScalar(this.stride);
    // eyes: small jumps, a blink every few seconds, lids that follow the gaze
    if (this.t > this.saccade) { this.saccade = this.t + .5 + Math.random() * 2.2; this.eye.set((Math.random() - .5) * .16, (Math.random() - .5) * .08); }
    const gx = this.gaze.x + this.eye.x, gy = this.gaze.y + this.eye.y, k = 1 - Math.exp(-dt * 30); for (const s of ['left_eye', 'right_eye']) { const b = this.bones[s]; b.rotation.y += (gx - b.rotation.y) * k; b.rotation.x += (-gy - b.rotation.x) * k; }
    if (this.t > this.blinkAt + .2) this.blinkAt = this.t + 1.5 + Math.random() * 4; const u = (this.t - this.blinkAt) / .2, blink = u > 0 ? Math.sin(Math.PI * Math.min(1, u)) ** .7 : 0;
    const m = this.meshes.face, ix = m.morphTargetDictionary, inf = m.morphTargetInfluences, e = 1 - Math.exp(-dt * 11);
    for (const n in ix) { const w = this.want[n] ?? 0; inf[ix[n]] = this.have[n] = (this.have[n] ?? 0) + (w - (this.have[n] ?? 0)) * e; }
    for (const s of ['l', 'r']) { inf[ix['eyes_closed_' + s]] = Math.max(this.have['eyes_closed_' + s], blink); inf[ix['eyes_look_down_' + s]] = Math.min(1, Math.max(0, -gy * 2.6)); inf[ix['eyes_look_up_' + s]] = Math.min(1, Math.max(0, gy * 3.2)); }
  }
}

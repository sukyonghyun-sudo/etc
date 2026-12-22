import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { buildCharacter, pose } from './body.js';
import { fk, fkBuffers } from './rig.js';
import { Retargeter } from './retarget.js';

export const HANDLES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', ...['Left', 'Right'].flatMap(s => ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot', 'ToeBase'].map(b => s + b))];

export class Viewer {
  constructor(el, { onPick, onEdit }) {
    this.el = el; this.onPick = onPick; this.onEdit = onEdit;
    const r = this.r = new THREE.WebGLRenderer({ antialias: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; el.prepend(r.domElement);
    const s = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(38, 1, .05, 200); this.cam.position.set(2.1, 1.7, 4.2);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8a857c, 1.5); s.add(this.hemi);
    const key = this.key = new THREE.DirectionalLight(0xfff4e4, 2.7); key.position.set(2.5, 5, 3.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.normalBias = .02; Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2.6, bottom: -1.6, near: .5, far: 14 }); s.add(key, key.target);
    const rim = new THREE.DirectionalLight(0xbcd2ff, 1.3); rim.position.set(-3, 3, -4); s.add(rim);
    this.floor = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: .95 })); this.floor.receiveShadow = true; s.add(this.floor);
    this.orbit = new OrbitControls(this.cam, r.domElement); this.orbit.target.set(0, .9, 0); this.orbit.enableDamping = true; this.orbit.maxPolarAngle = 1.62; this.orbit.minDistance = .6; this.orbit.maxDistance = 25;
    this.gz = new TransformControls(this.cam, r.domElement); this.gz.setMode('rotate'); this.gz.setSpace('local'); this.gz.setSize(.75); s.add(this.gz.getHelper());
    this.gz.addEventListener('dragging-changed', e => {
      this.orbit.enabled = !e.value; this.dragging = e.value; const o = this.gz.object; if (!o) return;
      if (e.value) { this.q0 = o.quaternion.clone(); this.p0 = o.position.clone(); this.onEdit('start'); }
      else { const q = this.q0.clone().invert().multiply(o.quaternion), p = o.position.clone().sub(this.p0); this.onEdit('end', this.sel, q.toArray(), p.toArray()); }
    });
    this.gz.addEventListener('objectChange', () => this.sync());
    this.dots = new THREE.Group(); s.add(this.dots); const g = new THREE.SphereGeometry(1, 12, 10);
    for (const h of HANDLES) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, opacity: .9 })); m.renderOrder = 5; m.name = h; this.dots.add(m); }
    this.dots.visible = false;
    this.trail = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xe5391f })); this.trail.frustumCulled = false; s.add(this.trail);
    this.pads = ['L', 'R'].map((k, i) => { const m = new THREE.Mesh(new THREE.RingGeometry(.1, .125, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: i ? 0xdb3d24 : 0x2166bd, transparent: true, opacity: .9 })); m.position.y = .004; m.visible = false; s.add(m); return m; });
    let dn = null; const ray = new THREE.Raycaster();
    r.domElement.addEventListener('pointerdown', e => dn = [e.clientX, e.clientY]);
    r.domElement.addEventListener('pointerup', e => {
      if (!this.dots.visible || !dn || this.dragged || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 4) return; const b = r.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam);
      let best = null, bd = 1e9; for (const d of this.dots.children) { const q = ray.ray.distanceToPoint(d.position); if (q < bd) { bd = q; best = d; } } if (best && bd < best.scale.x * 2.2) this.onPick(best.name);
    });
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(el); this.follow = true; this.size();
    r.setAnimationLoop(() => this.tick());
  }
  size() { const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h < .8 ? 50 : 38; this.cam.updateProjectionMatrix(); }
  theme(bg, line, dark) {
    this.scene.background = new THREE.Color(bg); this.scene.fog = new THREE.Fog(bg, 9, 26); this.floor.material.color.set(bg).multiplyScalar(dark ? 1.5 : .95); this.hemi.intensity = dark ? 1.0 : 1.6;
    if (this.grid) this.scene.remove(this.grid); this.grid = new THREE.GridHelper(40, 80, line, line); this.grid.position.y = .001; this.grid.material.transparent = true; this.grid.material.opacity = dark ? .5 : .55; this.scene.add(this.grid);
  }
  setClip(clip) {
    const sig = JSON.stringify(clip.rig.L); this.clip = clip; this.el.classList.remove('wait');
    if (sig !== this.sig) {
      const sel = this.sel; this.gz.detach(); if (this.char) { this.scene.remove(this.char.group); this.char.mesh.geometry.dispose(); this.char.mesh.material.dispose(); }
      this.char = buildCharacter(clip.rig); this.scene.add(this.char.group); this.buf = fkBuffers(clip.rig); this.sig = sig; if (sel) this.select(sel);
      if (this.custom) this.bindCustom();
    }
    const tr = new Float32Array(clip.n * 3); for (let i = 0; i < clip.n; i++) tr.set([clip.root[i * 3], .006, clip.root[i * 3 + 2]], i * 3); this.trail.geometry.dispose(); this.trail.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(tr, 3));
    this.char.group.visible = !this.custom; if (this.custom) this.custom.visible = true; this.trail.visible = true; this.dots.visible = !!this.editing;
  }
  blank() { if (!this.char) return; this.select(null); this.clip = null; this.el.classList.add('wait'); this.char.group.visible = false; if (this.custom) this.custom.visible = false; this.trail.visible = this.dots.visible = false; this.pads.forEach(p => p.visible = false); }
  show(f) { if (!this.clip || this.dragging) return; this.f = Math.min(this.clip.n - 1, Math.max(0, f)); pose(this.char, this.clip, this.f); this.sync(); }
  sync() {
    const c = this.clip, f = this.f ?? 0; this.char.group.updateMatrixWorld(true); const ix = c.rig.index;
    for (const d of this.dots.children) { this.char.bones[ix[d.name]].getWorldPosition(d.position); d.material.color.set(d.name === this.sel ? 0xe5391f : 0xffffff); d.scale.setScalar(d.name === this.sel ? .026 : .018); }
    ['L', 'R'].forEach((k, i) => { const p = this.pads[i]; p.visible = !!c.contacts[k][f] && this.showPads !== false; const b = this.char.bones[ix[(i ? 'Right' : 'Left') + 'ToeBase']]; b.getWorldPosition(p.position); p.position.y = .004; });
    if (this.rt) { this.char.bones.forEach((b, i) => { b.getWorldPosition(this.buf[0][i]); b.getWorldQuaternion(this.buf[1][i]); }); this.rt.apply(c, f, ...this.buf); }
  }
  select(name) { this.sel = name; const b = name && this.char?.bones[this.clip.rig.index[name]]; if (b) this.gz.attach(b); else this.gz.detach(); if (this.clip) this.sync(); }
  editMode(on) { this.editing = this.dots.visible = on; if (!on) this.select(null); }
  view(k) { const t = this.orbit.target, d = this.cam.position.distanceTo(t), v = { front: [0, .12, 1], side: [1, .12, 0], back: [0, .12, -1], top: [0, 1, .001] }[k]; this.cam.position.copy(t).add(new THREE.Vector3(...v).normalize().multiplyScalar(d)); }
  async load(file) {
    const url = URL.createObjectURL(file); let obj;
    try { obj = /\.fbx$/i.test(file.name) ? await new FBXLoader().loadAsync(url) : (await new GLTFLoader().loadAsync(url)).scene; } finally { URL.revokeObjectURL(url); }
    const h = new THREE.Box3().setFromObject(obj, true).getSize(new THREE.Vector3()).y; if (h > 20) obj.scale.multiplyScalar(.01); else if (h < .1) obj.scale.multiplyScalar(100);
    const rt = new Retargeter(obj, this.clip.rig); if (rt.missing.length) throw new Error('사람 뼈대를 찾지 못했습니다. 없는 관절: ' + rt.missing.join(', '));
    this.clear(); obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    this.custom = obj; this.pristine = [...Object.values(rt.map)].map(o => [o, o.position.clone(), o.quaternion.clone()]); this.rt = rt; this.scene.add(obj); this.char.group.visible = false; this.sync(); return Object.keys(rt.map).length;
  }
  bindCustom() { for (const [o, p, q] of this.pristine) { o.position.copy(p); o.quaternion.copy(q); } this.rt = new Retargeter(this.custom, this.clip.rig); }
  clear() { if (this.custom) this.scene.remove(this.custom); this.custom = this.rt = null; if (this.char) this.char.group.visible = true; }
  tick() {
    if (this.clip && this.follow && !this.dragging) {
      const p = this.char.bones[0].position, t = this.orbit.target, d = new THREE.Vector3(p.x - t.x, 0, p.z - t.z).multiplyScalar(this.snap ? 1 : .12); this.snap = false; t.add(d); this.cam.position.add(d);
    }
    if (this.char) { const p = this.char.bones[0].position; this.key.target.position.set(p.x, .6, p.z); this.key.position.set(p.x + 2.5, 5, p.z + 3.5); }
    this.orbit.update(); this.r.render(this.scene, this.cam);
  }
}
export { fk };

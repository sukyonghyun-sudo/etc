// File writers: BVH (text), FBX 7.4 (binary, skeleton + optional skinned mesh), GLB, JSON.
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mannequinData, buildCharacter, toAnimationClip } from './body.js';
const DEG = 180 / Math.PI;
const near = (a, p) => a + 360 * Math.round((p - a) / 360);

// Euler angles per frame, unrolled so curves have no 360-degree jumps or needless gimbal flips.
function eulers(clip, b, order, alt) {
  const B = clip.rig.bones.length, out = new Float64Array(clip.n * 3), e = new THREE.Euler(0, 0, 0, order), q = new THREE.Quaternion(); let p = [0, 0, 0];
  for (let i = 0; i < clip.n; i++) {
    e.setFromQuaternion(q.fromArray(clip.q, (i * B + b) * 4).normalize(), order); const a = [e.x * DEG, e.y * DEG, e.z * DEG];
    const c1 = a.map((v, k) => near(v, p[k])), c2 = a.map((v, k) => near(k === alt ? 180 - v : v + 180, p[k]));
    const d = c => c.reduce((s, v, k) => s + (v - p[k]) ** 2, 0);
    p = d(c2) < d(c1) ? c2 : c1; out.set(p, i * 3);
  }
  return out;
}

export function toBVH(clip, prefix = '') {
  const { rig, n, fps, root } = clip, kids = rig.bones.map(() => []), order = []; rig.bones.forEach((b, i) => b.parent >= 0 && kids[b.parent].push(i));
  const f = x => (Math.abs(x) < 5e-6 ? 0 : x).toFixed(5), O = v => `OFFSET ${f(v.x * 100)} ${f(v.y * 100)} ${f(v.z * 100)}`; let s = 'HIERARCHY\n';
  const walk = (b, ind) => {
    const bone = rig.bones[b], t = '\t'.repeat(ind);
    if (bone.end) { s += `${t}End Site\n${t}{\n${t}\t${O(bone.off)}\n${t}}\n`; return; }
    order.push(b);
    s += `${t}${ind ? 'JOINT' : 'ROOT'} ${prefix}${bone.name}\n${t}{\n${t}\t${O(bone.off)}\n${t}\tCHANNELS ${ind ? '3' : '6 Xposition Yposition Zposition'} Zrotation Xrotation Yrotation\n`;
    kids[b].forEach(c => walk(c, ind + 1)); s += `${t}}\n`;
  };
  walk(0, 0); s += `MOTION\nFrames: ${n}\nFrame Time: ${(1 / fps).toFixed(8)}\n`;
  const E = order.map(b => eulers(clip, b, 'ZXY', 0)), rows = [];
  for (let i = 0; i < n; i++) { const r = [0, 1, 2].map(d => f(root[i * 3 + d] * 100)); for (const e of E) r.push(f(e[i * 3 + 2]), f(e[i * 3]), f(e[i * 3 + 1])); rows.push(r.join(' ')); }
  return s + rows.join('\n') + '\n';
}

// ---- FBX -------------------------------------------------------------------
class Out {
  constructor() { this.b = new Uint8Array(1 << 20); this.v = new DataView(this.b.buffer); this.o = 0; }
  need(k) { if (this.o + k <= this.b.length) return; const b = new Uint8Array(Math.max(this.b.length * 2, this.o + k)); b.set(this.b); this.b = b; this.v = new DataView(b.buffer); }
  u8(x) { this.need(1); this.b[this.o++] = x; } u32(x) { this.need(4); this.v.setUint32(this.o, x, true); this.o += 4; } i32(x) { this.need(4); this.v.setInt32(this.o, x, true); this.o += 4; }
  f64(x) { this.need(8); this.v.setFloat64(this.o, x, true); this.o += 8; } f32(x) { this.need(4); this.v.setFloat32(this.o, x, true); this.o += 4; } i64(x) { this.need(8); this.v.setBigInt64(this.o, BigInt(x), true); this.o += 8; }
  raw(a) { this.need(a.length); this.b.set(a, this.o); this.o += a.length; }
}
const enc = new TextEncoder(), I = x => ({ t: 'I', x }), Lg = x => ({ t: 'L', x }), Db = x => ({ t: 'D', x }), arr = (t, x) => ({ t, x });
const N = (name, props = [], kids = []) => ({ name, props, kids });
function prop(w, p) {
  if (typeof p === 'string') { const s = enc.encode(p); w.u8(83); w.u32(s.length); w.raw(s); return; }
  if (p instanceof Uint8Array) { w.u8(82); w.u32(p.length); w.raw(p); return; }
  w.u8(p.t.charCodeAt(0));
  if (p.t === 'I') w.i32(p.x); else if (p.t === 'L') w.i64(p.x); else if (p.t === 'D') w.f64(p.x);
  else { const sz = { i: 4, f: 4, d: 8, l: 8 }[p.t], fn = { i: 'i32', f: 'f32', d: 'f64', l: 'i64' }[p.t]; w.u32(p.x.length); w.u32(0); w.u32(p.x.length * sz); for (const v of p.x) w[fn](v); }
}
function node(w, nd) {
  const at = w.o; w.u32(0); w.u32(nd.props.length); w.u32(0); const s = enc.encode(nd.name); w.u8(s.length); w.raw(s);
  const p0 = w.o; nd.props.forEach(p => prop(w, p)); const len = w.o - p0;
  if (nd.kids.length) { nd.kids.forEach(k => node(w, k)); w.raw(new Uint8Array(13)); }
  w.v.setUint32(at, w.o, true); w.v.setUint32(at + 8, len, true);
}
const P = (name, type, sub, flag, ...v) => N('P', [name, type, sub, flag, ...v]);
const P70 = (...k) => N('Properties70', [], k), nm = (a, c) => a + '\x00\x01' + c;

export function toFBX(clip, { prefix = '', mesh = true, name = 'mocap' } = {}) {
  const { rig, n, fps, root } = clip, B = rig.bones.length, KT = 46186158000; let uid = 1000000; const id = () => ++uid;
  const objs = [], con = [], count = {}, obj = (type, o) => { objs.push(o); count[type] = (count[type] || 0) + 1; }, OO = (a, b) => con.push(N('C', ['OO', Lg(a), Lg(b)])), OP = (a, b, p) => con.push(N('C', ['OP', Lg(a), Lg(b), p]));
  const times = Array.from({ length: n }, (_, i) => Math.round(i / fps * KT)), stop = times[n - 1];
  const mat = p => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, p.x * 100, p.y * 100, p.z * 100, 1];
  // bind pose: hips at standing height
  const lift = new THREE.Vector3(0, rig.hipH, 0), model = [];
  const stack = id(), layer = id();
  rig.bones.forEach((b, i) => {
    const m = model[i] = id(), at = id(), o = i ? b.off : lift;
    obj('NodeAttribute', N('NodeAttribute', [Lg(at), nm(prefix + b.name, 'NodeAttribute'), 'LimbNode'], [P70(P('Size', 'double', 'Number', '', Db(3))), N('TypeFlags', ['Skeleton'])]));
    obj('Model', N('Model', [Lg(m), nm(prefix + b.name, 'Model'), 'LimbNode'], [N('Version', [I(232)]), P70(P('InheritType', 'enum', '', '', I(1)), P('DefaultAttributeIndex', 'int', 'Integer', '', I(0)), P('Lcl Translation', 'Lcl Translation', '', 'A', Db(o.x * 100), Db(o.y * 100), Db(o.z * 100)), P('Lcl Rotation', 'Lcl Rotation', '', 'A', Db(0), Db(0), Db(0)), P('Lcl Scaling', 'Lcl Scaling', '', 'A', Db(1), Db(1), Db(1))), N('Culling', ['CullingOff'])]));
    OO(at, m); OO(m, i ? model[b.parent] : 0);
  });
  const pose = [];
  rig.bones.forEach((b, i) => pose.push(N('PoseNode', [], [N('Node', [Lg(model[i])]), N('Matrix', [arr('d', mat(rig.rest[i].clone().add(lift)))])])));
  if (mesh) {
    const d = mannequinData(rig), geo = id(), mo = id(), skin = id(), ma = id(), nv = d.pos.length / 3, vs = d.pos.map((v, i) => (v + (i % 3 === 1 ? lift.y : 0)) * 100), pi = d.idx.map((v, i) => i % 3 === 2 ? -v - 1 : v);
    const nn = []; for (const v of d.idx) nn.push(d.nor[v * 3], d.nor[v * 3 + 1], d.nor[v * 3 + 2]);
    const cc = []; for (let i = 0; i < nv; i++) cc.push(d.col[i * 3], d.col[i * 3 + 1], d.col[i * 3 + 2], 1);
    obj('Geometry', N('Geometry', [Lg(geo), nm('Mannequin', 'Geometry'), 'Mesh'], [N('GeometryVersion', [I(124)]), N('Vertices', [arr('d', vs)]), N('PolygonVertexIndex', [arr('i', pi)]),
      N('LayerElementNormal', [I(0)], [N('Version', [I(101)]), N('Name', ['']), N('MappingInformationType', ['ByPolygonVertex']), N('ReferenceInformationType', ['Direct']), N('Normals', [arr('d', nn)])]),
      N('LayerElementColor', [I(0)], [N('Version', [I(101)]), N('Name', ['Col']), N('MappingInformationType', ['ByPolygonVertex']), N('ReferenceInformationType', ['IndexToDirect']), N('Colors', [arr('d', cc)]), N('ColorIndex', [arr('i', d.idx)])]),
      N('LayerElementMaterial', [I(0)], [N('Version', [I(101)]), N('Name', ['']), N('MappingInformationType', ['AllSame']), N('ReferenceInformationType', ['IndexToDirect']), N('Materials', [arr('i', [0])])]),
      N('Layer', [I(0)], [N('Version', [I(100)]), ...['Normal', 'Color', 'Material'].map(t => N('LayerElement', [], [N('Type', ['LayerElement' + t]), N('TypedIndex', [I(0)])]))])]));
    obj('Model', N('Model', [Lg(mo), nm('Mannequin', 'Model'), 'Mesh'], [N('Version', [I(232)]), P70(P('InheritType', 'enum', '', '', I(1)), P('DefaultAttributeIndex', 'int', 'Integer', '', I(0))), N('Culling', ['CullingOff'])]));
    obj('Material', N('Material', [Lg(ma), nm('MannequinMat', 'Material'), ''], [N('Version', [I(102)]), N('ShadingModel', ['phong']), P70(P('DiffuseColor', 'Color', '', 'A', Db(.7), Db(.68), Db(.66)))]));
    obj('Deformer', N('Deformer', [Lg(skin), nm('Skin', 'Deformer'), 'Skin'], [N('Version', [I(101)]), N('Link_DeformAcuracy', [Db(50)])]));
    OO(mo, 0); OO(geo, mo); OO(ma, mo); OO(skin, geo);
    const by = rig.bones.map(() => new Map()); for (let i = 0; i < nv; i++) for (let j = 0; j < 4; j++) { const w = d.sW[i * 4 + j]; if (w > 0) by[d.sI[i * 4 + j]].set(i, w); }
    by.forEach((mm, i) => {
      if (!mm.size) return; const c = id(), p = rig.rest[i].clone().add(lift);
      obj('Deformer', N('Deformer', [Lg(c), nm('Cluster ' + rig.bones[i].name, 'SubDeformer'), 'Cluster'], [N('Version', [I(100)]), N('UserData', ['', '']), N('Indexes', [arr('i', [...mm.keys()])]), N('Weights', [arr('d', [...mm.values()])]), N('Transform', [arr('d', mat(p.clone().negate()))]), N('TransformLink', [arr('d', mat(p))])]));
      OO(c, skin); OO(model[i], c);
    });
    pose.push(N('PoseNode', [], [N('Node', [Lg(mo)]), N('Matrix', [arr('d', mat(new THREE.Vector3()))])]));
  }
  obj('Pose', N('Pose', [Lg(id()), nm('BindPose', 'Pose'), 'BindPose'], [N('Type', ['BindPose']), N('Version', [I(100)]), N('NbPoseNodes', [I(pose.length)]), ...pose]));
  const span = () => P70(P('LocalStart', 'KTime', 'Time', '', Lg(0)), P('LocalStop', 'KTime', 'Time', '', Lg(stop)), P('ReferenceStart', 'KTime', 'Time', '', Lg(0)), P('ReferenceStop', 'KTime', 'Time', '', Lg(stop)));
  obj('AnimationStack', N('AnimationStack', [Lg(stack), nm(name, 'AnimStack'), ''], [span()])); obj('AnimationLayer', N('AnimationLayer', [Lg(layer), nm('BaseLayer', 'AnimLayer'), ''])); OO(layer, stack);
  const curve = (b, label, prop, vals) => {
    const cn = id(); obj('AnimationCurveNode', N('AnimationCurveNode', [Lg(cn), nm(label, 'AnimCurveNode'), ''], [P70(...['X', 'Y', 'Z'].map((a, d) => P('d|' + a, 'Number', '', 'A', Db(vals[d]))))]));
    OO(cn, layer); OP(cn, model[b], prop);
    ['X', 'Y', 'Z'].forEach((a, d) => { const c = id(), v = new Float32Array(n); for (let i = 0; i < n; i++) v[i] = vals[i * 3 + d]; obj('AnimationCurve', N('AnimationCurve', [Lg(c), nm('', 'AnimCurve'), ''], [N('Default', [Db(v[0])]), N('KeyVer', [I(4008)]), N('KeyTime', [arr('l', times)]), N('KeyValueFloat', [arr('f', v)]), N('KeyAttrFlags', [arr('i', [260])]), N('KeyAttrDataFloat', [arr('f', [0, 0, 0, 0])]), N('KeyAttrRefCount', [arr('i', [n])])])); OP(c, cn, 'd|' + a); });
  };
  curve(0, 'T', 'Lcl Translation', Float64Array.from(root, x => x * 100));
  for (let b = 0; b < B; b++) if (!rig.bones[b].end) curve(b, 'R', 'Lcl Rotation', eulers(clip, b, 'ZYX', 1)); // FBX XYZ order = Rz*Ry*Rx
  const now = new Date(), modes = { 24: 11, 25: 10, 30: 6, 50: 7, 60: 3 }, tm = modes[Math.round(fps)] && Math.abs(fps - Math.round(fps)) < .001 ? modes[Math.round(fps)] : 14, doc = id();
  const total = objs.length + 1;
  const top = [
    N('FBXHeaderExtension', [], [N('FBXHeaderVersion', [I(1003)]), N('FBXVersion', [I(7400)]), N('EncryptionType', [I(0)]), N('CreationTimeStamp', [], [N('Version', [I(1000)]), N('Year', [I(now.getFullYear())]), N('Month', [I(now.getMonth() + 1)]), N('Day', [I(now.getDate())]), N('Hour', [I(now.getHours())]), N('Minute', [I(now.getMinutes())]), N('Second', [I(now.getSeconds())]), N('Millisecond', [I(0)])]), N('Creator', ['Mocap Studio'])]),
    N('FileId', [Uint8Array.from([0x28, 0xb3, 0x2a, 0xeb, 0xb6, 0x24, 0xcc, 0xc2, 0xbf, 0xc8, 0xb0, 0x2a, 0xa9, 0x2b, 0xfc, 0xf1])]), N('CreationTime', ['1970-01-01 10:00:00:000']), N('Creator', ['Mocap Studio']),
    N('GlobalSettings', [], [N('Version', [I(1000)]), P70(...[['UpAxis', 1], ['UpAxisSign', 1], ['FrontAxis', 2], ['FrontAxisSign', 1], ['CoordAxis', 0], ['CoordAxisSign', 1], ['OriginalUpAxis', 1], ['OriginalUpAxisSign', 1]].map(([k, v]) => P(k, 'int', 'Integer', '', I(v))), P('UnitScaleFactor', 'double', 'Number', '', Db(1)), P('OriginalUnitScaleFactor', 'double', 'Number', '', Db(1)), P('TimeMode', 'enum', '', '', I(tm)), P('TimeSpanStart', 'KTime', 'Time', '', Lg(0)), P('TimeSpanStop', 'KTime', 'Time', '', Lg(stop)), P('CustomFrameRate', 'double', 'Number', '', Db(tm === 14 ? fps : -1)))]),
    N('Documents', [], [N('Count', [I(1)]), N('Document', [Lg(doc), 'Scene', 'Scene'], [P70(P('SourceObject', 'object', '', ''), P('ActiveAnimStackName', 'KString', '', '', name)), N('RootNode', [Lg(0)])])]), N('References'),
    N('Definitions', [], [N('Version', [I(100)]), N('Count', [I(total)]), N('ObjectType', ['GlobalSettings'], [N('Count', [I(1)])]), ...Object.entries(count).map(([k, c]) => N('ObjectType', [k], [N('Count', [I(c)])]))]),
    N('Objects', [], objs), N('Connections', [], con),
    N('Takes', [], [N('Current', [name]), N('Take', [name], [N('FileName', [name + '.tak']), N('LocalTime', [Lg(0), Lg(stop)]), N('ReferenceTime', [Lg(0), Lg(stop)])])]),
  ];
  const w = new Out(); w.raw(enc.encode('Kaydara FBX Binary  ')); w.raw([0, 0x1a, 0]); w.u32(7400); top.forEach(k => node(w, k)); w.raw(new Uint8Array(13));
  w.raw([0xfa, 0xbc, 0xab, 0x09, 0xd0, 0xc8, 0xd4, 0x66, 0xb1, 0x76, 0xfb, 0x83, 0x1c, 0xf7, 0x26, 0x7e]); w.raw(new Uint8Array(4)); const pad = 16 - w.o % 16; w.raw(new Uint8Array(pad)); w.u32(7400); w.raw(new Uint8Array(120));
  w.raw([0xf8, 0x5a, 0x8c, 0x6a, 0xde, 0xf5, 0xd9, 0x7e, 0xec, 0xe9, 0x0c, 0xe3, 0x75, 0x8f, 0x29, 0x0b]);
  return w.b.slice(0, w.o);
}

export async function toGLB(clip, prefix = '', name = 'mocap') {
  const c = buildCharacter(clip.rig, prefix); c.bones[0].position.y = clip.rig.hipH;
  return new Uint8Array(await new GLTFExporter().parseAsync(c.group, { binary: true, onlyVisible: false, animations: [toAnimationClip(clip, c.bones.map(b => b.uuid), name)] }));
}
export const sceneToGLB = async (obj, anim) => new Uint8Array(await new GLTFExporter().parseAsync(obj, { binary: true, onlyVisible: false, animations: [anim] }));

export function toJSON(clip, name = 'mocap') {
  const B = clip.rig.bones.length, r = (a, k) => Array.from(a, x => +x.toFixed(k));
  return JSON.stringify({ format: 'mocap-studio-clip', name, fps: clip.fps, frames: clip.n, units: 'm', up: 'Y', forward: '+Z', quaternion: 'xyzw, local, T-pose = identity',
    bones: clip.rig.bones.map(b => ({ name: b.name, parent: b.parent, offset: r(b.off.toArray(), 5) })), contacts: { left: Array.from(clip.contacts.L), right: Array.from(clip.contacts.R) },
    data: Array.from({ length: clip.n }, (_, i) => ({ root: r(clip.root.subarray(i * 3, i * 3 + 3), 5), rot: Array.from({ length: B }, (_, b) => r(clip.q.subarray((i * B + b) * 4, (i * B + b) * 4 + 4), 5)) })) });
}

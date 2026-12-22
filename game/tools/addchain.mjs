// Give a loose hanging part (the flagellant's scourge: the auto-rigger spread its strands between the right hand and the right leg, so they stretched
// from the fist to the ankle as soon as the arm moved) two bones of its own under a parent bone, so the game can swing it: bone A at the first head
// point, bone B (child of A) at the second; every selected vertex is weighted to A above the second head, blended A->B over BL (vertex units) below it.
// Selection: vertices inside the box. Works on finished (meshopt) files. usage:
// node addchain.mjs in.glb out.glb --parent RightHand --a x,y,z --b x,y,z --box x0,y0,z0,x1,y1,z1 [--blend 0.2] [--names ScourgeA,ScourgeB]
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [inp, out] = process.argv.slice(2); const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; }, num = s => s.split(',').map(Number);
const PA = num(arg('--a')), PB = num(arg('--b')), BOX = num(arg('--box')), BL = +arg('--blend', 0.2), [NA, NB] = arg('--names', 'ScourgeA,ScourgeB').split(',');
const doc = await io.read(inp); const R = doc.getRoot(), skin = R.listSkins()[0], joints = skin.listJoints(); if (joints.some(j => j.getName() === NA)) { console.log('already has', NA); process.exit(0); }
const par = joints.find(j => j.getName() === arg('--parent', 'RightHand')); const pi = joints.indexOf(par); const IB = skin.getInverseBindMatrices(), ib = IB.getArray();
const m4 = i => Array.from(ib.slice(i * 16, i * 16 + 16));   // column-major
const xf = (m, p) => [0, 1, 2].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
const tr = (m, t) => { const o = m.slice(); for (let r = 0; r < 3; r++) o[12 + r] = m[12 + r] - t[r]; return o; };   // T(-t) * m (no rotation in T)
const Mp = m4(pi), oA = xf(Mp, PA), MA = tr(Mp, oA), oB = xf(MA, PB), MB = tr(MA, oB);
const A = doc.createNode(NA).setTranslation(oA), B = doc.createNode(NB).setTranslation(oB); par.addChild(A); A.addChild(B); skin.addJoint(A).addJoint(B);
const nib = new Float32Array(ib.length + 32); nib.set(ib); nib.set(MA, ib.length); nib.set(MB, ib.length + 16); IB.setArray(nib);
const ja = joints.length, jb = ja + 1; let nA = 0, nB = 0;
for (const mesh of R.listMeshes()) for (const prim of mesh.listPrimitives()) { const P = prim.getAttribute('POSITION'), J = prim.getAttribute('JOINTS_0'), W = prim.getAttribute('WEIGHTS_0'); if (!J) continue;
  if (J.getComponentType() === 5121 && jb > 255) throw new Error('joint index too big for UNSIGNED_BYTE');
  const v = [0, 0, 0]; for (let i = 0, n = P.getCount(); i < n; i++) { P.getElement(i, v); if (!v.every((x, k) => x >= BOX[k] && x <= BOX[k + 3])) continue; const t = Math.min(1, Math.max(0, (PB[1] - v[1]) / BL));
    if (t <= 0) { J.setElement(i, [ja, 0, 0, 0]); W.setElement(i, [1, 0, 0, 0]); nA++; } else { J.setElement(i, [ja, jb, 0, 0]); W.setElement(i, [1 - t, t, 0, 0]); nB++; } } }
console.log('bone', NA, 'at', oA.map(x => x.toFixed(3)), 'in', par.getName(), '|', NB, 'at', oB.map(x => x.toFixed(3)), '| vertices A', nA, 'A->B', nB); await io.write(out, doc); console.log('wrote', out);

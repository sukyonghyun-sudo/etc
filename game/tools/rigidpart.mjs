// Bind one loose part of a skinned mesh rigidly to one bone (a shield the auto-rigger spread over the arm and leg bends like cloth when the arm moves).
// The part = the connected pieces (shared vertices, then shared positions) whose bounding box lies past a plane: --axis x --min 0.42 (bind-pose metres).
// usage: node rigidpart.mjs in.glb out.glb --bone LeftHand --axis x --min 0.42 [--region] [--list]   or   --bone RightHand --box x0,y0,z0,x1,y1,z1
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const [inp, out] = process.argv.slice(2); const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const AX = { x: 0, y: 1, z: 2 }[arg('--axis', 'x')], MIN = +arg('--min', 0.42), BONE = arg('--bone', 'LeftHand');
const doc = await io.read(inp); const R = doc.getRoot(); const skin = R.listSkins()[0]; const ji = skin.listJoints().findIndex(j => j.getName() === BONE); if (ji < 0) throw new Error('no bone ' + BONE);
const prim = R.listMeshes()[0].listPrimitives()[0]; const P = prim.getAttribute('POSITION'), J = prim.getAttribute('JOINTS_0'), W = prim.getAttribute('WEIGHTS_0'), I = prim.getIndices().getArray(); const n = P.getCount();
const par = new Int32Array(n).map((_, i) => i); const f = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }; const u = (a, b) => { a = f(a); b = f(b); if (a !== b) par[a] = b; };
for (let t = 0; t < I.length; t += 3) { u(I[t], I[t + 1]); u(I[t + 1], I[t + 2]); }
const key = new Map(), v = [0, 0, 0]; for (let i = 0; i < n; i++) { P.getElement(i, v); const k = v.map(x => Math.round(x * 2000)).join(); if (key.has(k)) u(i, key.get(k)); else key.set(k, i); }   // seams: same position, split UVs
const comp = new Map(); for (let i = 0; i < n; i++) { const r = f(i); P.getElement(i, v); let c = comp.get(r); if (!c) comp.set(r, c = { n: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], vs: [] }); c.n++; c.vs.push(i); for (let k = 0; k < 3; k++) { c.lo[k] = Math.min(c.lo[k], v[k]); c.hi[k] = Math.max(c.hi[k], v[k]); } }
const list = [...comp.values()].sort((a, b) => b.n - a.n); for (const c of list.slice(0, 12)) console.log(c.n, 'lo', c.lo.map(x => x.toFixed(2)).join(','), 'hi', c.hi.map(x => x.toFixed(2)).join(','));
if (process.argv.includes('--list')) process.exit(0);
let moved = 0; const BOX = arg('--box', null) && arg('--box').split(',').map(Number);   // --box x0,y0,z0,x1,y1,z1: every vertex inside the box (12-13: the digger's spade, fused into the body mesh)
if (BOX) { for (let i = 0; i < n; i++) { P.getElement(i, v); if (v.every((x, k) => x >= BOX[k] && x <= BOX[k + 3])) { J.setElement(i, [ji, 0, 0, 0]); W.setElement(i, [1, 0, 0, 0]); moved++; } } }
else if (process.argv.includes('--region')) { for (let i = 0; i < n; i++) { P.getElement(i, v); if (v[AX] >= MIN) { J.setElement(i, [ji, 0, 0, 0]); W.setElement(i, [1, 0, 0, 0]); moved++; } } }   // --region: every vertex past the plane (one mesh, the hand grips the part)
else for (const c of list) if (c.lo[AX] >= MIN) { for (const i of c.vs) { J.setElement(i, [ji, 0, 0, 0]); W.setElement(i, [1, 0, 0, 0]); } moved += c.n; }
console.log('bound', moved, 'vertices to', BONE); await io.write(out, doc);

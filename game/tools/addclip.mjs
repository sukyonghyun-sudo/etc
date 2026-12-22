// Add one clip to a finished (compressed) character GLB, keeping its clips: the first animation of src.glb (same skeleton, matched by bone
// name) is appended under a new name, sampled as the source has it. inplace: the root bone's ground travel is removed (as mergeclips.mjs).
// usage: node addclip.mjs in.glb out.glb name=src.glb[:inplace] [name2=src2.glb ...]   (in and out may be the same file)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [inp, out, ...specs] = process.argv.slice(2); const base = await io.read(inp); const R = base.getRoot();
const byName = new Map(R.listNodes().map(n => [n.getName(), n])); const buf = R.listBuffers()[0];
for (const sp of specs) { const [name, rest] = sp.split('='); const [file, flag] = rest.split(':'); const inPlace = flag === 'inplace';
  if (R.listAnimations().some(a => a.getName() === name)) { console.log('already has', name); continue; }
  const A = (await io.read(file)).getRoot().listAnimations()[0]; const anim = base.createAnimation(name); let n = 0, dur = 0;
  for (const ch of A.listChannels()) { const t = byName.get(ch.getTargetNode().getName()); if (!t) { console.log('  no node', ch.getTargetNode().getName()); continue; }
    const s = ch.getSampler(), path = ch.getTargetPath(), ti = s.getInput().getArray().slice(), o = s.getOutput().getArray().slice(); dur = Math.max(dur, ti[ti.length - 1]);
    if (inPlace && path === 'translation' && /hips/i.test(t.getName())) for (let i = 0; i < o.length; i += 3) { o[i] = o[0]; o[i + 2] = o[2]; }
    const ns = base.createAnimationSampler().setInput(base.createAccessor().setType('SCALAR').setArray(ti).setBuffer(buf)).setOutput(base.createAccessor().setType(s.getOutput().getType()).setArray(o).setBuffer(buf)).setInterpolation(s.getInterpolation());
    anim.addSampler(ns); anim.addChannel(base.createAnimationChannel().setTargetNode(t).setTargetPath(path).setSampler(ns)); n++; }
  console.log(name, 'channels', n, 'seconds', dur.toFixed(2), inPlace ? '(in place)' : ''); }
await io.write(out, base); console.log('wrote', out);

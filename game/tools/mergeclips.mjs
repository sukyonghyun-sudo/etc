// Merge animation clips from several GLBs that share one skeleton (e.g. one rigged model animated once per clip by a generator) into one GLB:
// the first file's mesh and skeleton, every file's first animation under a new name. inPlace: the root bone's ground travel (x, z) is removed so the
// game moves the body itself; the height stays. usage: node mergeclips.mjs out.glb base.glb name1=clip1.glb[:inplace] name2=clip2.glb ...
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const [out, basePath, ...specs] = process.argv.slice(2);
const base = await io.read(basePath); const R = base.getRoot();
for (const a of R.listAnimations()) { for (const s of a.listSamplers()) { s.getInput()?.dispose(); s.getOutput()?.dispose(); } for (const c of a.listChannels()) c.dispose(); for (const s of a.listSamplers()) s.dispose(); a.dispose(); }
const byName = new Map(R.listNodes().map(n => [n.getName(), n])); const buf = R.listBuffers()[0];
for (const sp of specs) { const [name, rest] = sp.split('='); const [file, flag] = rest.split(':'); const inPlace = flag === 'inplace';
  const src = await io.read(file); const A = src.getRoot().listAnimations()[0]; const anim = base.createAnimation(name); let n = 0, dur = 0;
  for (const ch of A.listChannels()) { const node = ch.getTargetNode(); const path = ch.getTargetPath(); const t = byName.get(node.getName()); if (!t) { console.log('  no node', node.getName()); continue; }
    const s = ch.getSampler(); const inp = s.getInput().getArray().slice(); let outp = s.getOutput().getArray().slice(); dur = Math.max(dur, inp[inp.length - 1]);
    if (inPlace && path === 'translation' && /hips/i.test(node.getName())) { const x0 = outp[0], z0 = outp[2]; for (let i = 0; i < outp.length; i += 3) { outp[i] = x0; outp[i + 2] = z0; } }
    const ia = base.createAccessor().setType('SCALAR').setArray(inp).setBuffer(buf); const oa = base.createAccessor().setType(s.getOutput().getType()).setArray(outp).setBuffer(buf);
    const ns = base.createAnimationSampler().setInput(ia).setOutput(oa).setInterpolation(s.getInterpolation()); anim.addSampler(ns);
    anim.addChannel(base.createAnimationChannel().setTargetNode(t).setTargetPath(path).setSampler(ns)); n++; }
  console.log(name, 'channels', n, 'seconds', dur.toFixed(2), inPlace ? '(in place)' : ''); }
await io.write(out, base); console.log('wrote', out);

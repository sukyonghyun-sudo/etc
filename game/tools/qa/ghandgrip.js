// Weapon in hand, close (12-13, user DM 04:04 photo: the templar's sword hilt floats over an empty fist in the gallery idle). For each kind: the right
// hand seen from 0.9 m, front and side, in the idle clip and at 3 moments of every attack; and the gap from the fist's hole (middle of the curled middle finger's joints and the knuckle line; else the palm's middle) to the nearest point of a held, rigid weapon mesh (a hand round a grip: a few cm). usage: [DIST=0.9] [LEFT=1] node ghandgrip.js outDir [kinds]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
const DIST = +(process.env.DIST || 0.9), KINDS = (process.argv[3] || 'templar,knight,boss,warden,bellringer,flagellant,digger,choir').split(',');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (process.env.XQ || ''), width: 500, height: 500 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const T = __dbg.THREE; window.__gcam = new T.PerspectiveCamera(30, 1, 0.02, 60); __dbg.player.pos.set(0, 0, -30); });
  const out = {};
  for (const k of KINDS) {
    const info = await p.evaluate(([k, LEFT]) => { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const e = __dbg.spawnEnemy(k); e.pos.set(0, 0, 0); e.root.rotation.y = 0; e.st = 'gal'; e.lift.position.y = 0; e.root.visible = e.model.visible = true; e.hp = e.maxHp = 1e9; window.__e = e;
      const bones = {}; e.model.traverse(o => { if (o.isBone) bones[o.name] = o; }); const N = Object.keys(bones);
      const hand = LEFT ? N.find(n => /left.?hand$|lefthand(_\d+)?$|hand.?l(_\d+)?$|l_wrist(_\d+)?$|hand_l$/i.test(n)) : N.find(n => /right.?hand$|righthand(_\d+)?$|hand.?r(_\d+)?$|r_wrist(_\d+)?$|hand_r$/i.test(n)), mid = N.find(n => /(right.?hand.?middle1|r_middle1|middle_01_r|middle1_r)/i.test(n) || (/middle/i.test(n) && /r/i.test(n) && /1/.test(n) && /right|_r|r_/i.test(n)));
      window.__hb = bones[hand]; window.__mb = bones[mid];
      const clips = [e.T.idle || 'Idle', ...(e.T.atks || []).map(a => a.n)].filter((c, i, a) => a.indexOf(c) === i && e.clip(c));
      return { hand, mid, clips: clips.map(c => [c, e.clip(c).duration]) }; }, [k, !!process.env.LEFT]);
    if (!info.hand) { console.log(k, 'no hand bone'); continue; } out[k] = { hand: info.hand, mid: info.mid, gaps: [] };
    for (const [c, d] of info.clips) for (const f of (c === info.clips[0][0] ? [0, 0.5] : [0.3, 0.5, 0.7])) {
      for (const [vn, dir] of [['f', [0.3, 0.15, 1]], ['s', [1, 0.15, 0.1]]]) {
        const g = await p.evaluate(([c, t, dir, DIST]) => { const e = __e, T = __dbg.THREE; e.play(c, 0); if (e.cur) { e.cur.time = t; e.cur.paused = true; } e.mx.update(0); e.lift.position.y = 0; e.root.visible = e.model.visible = true; e.applyFix && e.applyFix(0.016); e.root.updateMatrixWorld(true);
          const h = new T.Vector3().setFromMatrixPosition(__hb.matrixWorld), m = __mb ? new T.Vector3().setFromMatrixPosition(__mb.matrixWorld) : h.clone(); let palm = h.clone().lerp(m, 0.5); const fb = re => { let r = null; __hb.traverse(o => { if (!r && o.isBone && re.test(o.name)) r = o; }); return r; }, FB = [/Middle1/i, /Middle2/i, /Middle3/i, /Index1/i, /Pinky1/i].map(fb); if (FB.every(x => x)) { const P5 = FB.map(o => new T.Vector3().setFromMatrixPosition(o.matrixWorld)); palm = P5[0].clone().add(P5[1]).add(P5[2]).add(P5[3].clone().add(P5[4]).multiplyScalar(0.5)).multiplyScalar(0.25); }
          let best = Infinity, v = new T.Vector3(); e.model.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || !o.visible) return; let vis = true; for (let a = o; a; a = a.parent) if (!a.visible) vis = false; if (!vis) return; const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i += 1) { v.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld); best = Math.min(best, v.distanceTo(palm)); } });
          const ry = e.root.rotation.y, w = new T.Vector3(Math.cos(ry) * dir[0] + Math.sin(ry) * dir[2], dir[1], -Math.sin(ry) * dir[0] + Math.cos(ry) * dir[2]).normalize(); __gcam.position.copy(palm).addScaledVector(w, DIST); __gcam.lookAt(palm);
          __dbg.player.root.visible = false; __dbg.renderer.render(__dbg.scene, __gcam); __dbg.player.root.visible = true; return isFinite(best) ? +best.toFixed(3) : null; }, [c, f * d, dir, DIST]);
        if (vn === 'f') out[k].gaps.push([c, +(f * d).toFixed(2), g]);
        await p.screenshot({ path: `${O}/${k}_${c}_${Math.round(f * 100)}_${vn}.png` }); } }
    console.log(k, info.hand, info.mid, JSON.stringify(out[k].gaps)); }
  fs.writeFileSync(O + '/gaps.json', JSON.stringify(out, null, 1)); console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();

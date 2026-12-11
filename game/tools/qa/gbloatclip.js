// An enemy's clips: hand height and reach (in front of the body, metres) through each clip; to set hit times from the motion. usage: node gbloatclip.js [kind=bloat] [clips=Attack,Swell]
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&nostart' }); await step(10);
  const r = await p.evaluate(([KIND, CLIPS]) => { __dbg.holdWaves(); const e = __dbg.spawnEnemy(KIND); e.pos.set(0, 0, 0); e.root.rotation.y = 0; e.lift.position.y = 0; e.st = 'idle'; e.cd = 99;
    const bones = {}; e.model.traverse(o => { if (o.isBone) bones[o.name] = o; }); const names = Object.keys(bones);
    const hl = names.find(n => /left.?hand$|hand.?l$|lefthand/i.test(n)), hr = names.find(n => /right.?hand$|hand.?r$|righthand/i.test(n));
    const out = { names: names.slice(0, 60).join(','), hl, hr, clips: e.mx._actions ? null : null, dur: {} }; const T = __dbg.THREE, v = new T.Vector3();
    for (const a of e.model.animations || []) out.dur[a.name] = +a.duration.toFixed(2);
    for (const c of CLIPS) { e.play(c, false, 0, 1); const act = e.cur; const L = []; const D = act.getClip().duration;
      for (let t = 0; t <= D; t += 0.1) { act.time = t; act.timeScale = 0; e.mx.update(0); e.root.updateMatrixWorld(true);
        const s = [hl, hr].map(n => { if (!n) return '-'; v.setFromMatrixPosition(bones[n].matrixWorld); return v.y.toFixed(2) + '/' + v.z.toFixed(2); }); L.push(t.toFixed(1) + ' ' + s.join(' ')); }
      out[c] = L; }
    return out; }, [process.argv[2] || 'bloat', (process.argv[3] || 'Attack,Swell').split(',')]);
  console.log(JSON.stringify(r, null, 1)); console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();

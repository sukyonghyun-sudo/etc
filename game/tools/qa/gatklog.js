// R53 (12-23): one enemy attack frame by frame: state, clip, stT and the right hand's speed (m/s). usage: node gatklog.js kind [query] [attackIndex]
const { open } = require('./lib');
(async () => { const { b, p, step } = await open({ query: '?fixed&nostart' + (process.argv[3] || ''), width: 320, height: 200 });
  if (process.argv[4]) await p.evaluate(i => { window.__AI = i; }, +process.argv[4]); await p.evaluate(K => { const P = __dbg.player; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.root.rotation.y = Math.PI / 2;
    const e = __dbg.spawnEnemy(K); e.pos.set(2.4, 0, 0); e.maxHp = e.hp = 1e9; e.cd = 99; e.root.rotation.y = -Math.PI / 2; e.lift.position.y = 0; window.__E = e; if (window.__AI !== undefined) { e.T._a0 = e.T._a0 || e.T.atks; e.T.atks = [e.T._a0[window.__AI]]; } let h; e.model.traverse(o => { if (!h && o.isBone && /(RightHand|R_wrist|handr)(_\d+)?$/.test(o.name)) h = o; }); window.__H = h; }, process.argv[2] || 'knight');
  await step(240); await p.evaluate(() => { __E.pos.set(2.2, 0, 0); __E.cd = 0; __E.set('chase'); });
  let prev = null; for (let i = 0; i < 150; i++) { await p.evaluate(() => { __dbg.player.hp = 1e7; __dbg.player.pos.set(0, 0, 0); }); await step(1, 1 / 60);
    const r = await p.evaluate(() => { const e = __E, T = __dbg.THREE; e.root.updateMatrixWorld(true); const v = new T.Vector3().setFromMatrixPosition(__H.matrixWorld); const a = e.mixer && e.cur ? e.cur.time : -1; return { st: e.st, n: e.curName, stT: +e.stT.toFixed(3), ak: e.ak && e.ak.n, t: +(a).toFixed(3), x: v.x, y: v.y, z: v.z, hd: e.hd }; });
    const sp = prev ? Math.hypot(r.x - prev.x, r.y - prev.y, r.z - prev.z) * 60 : 0; prev = r; console.log(i, r.st, r.n, r.ak, r.stT, r.t, 'hand y', r.y.toFixed(2), 'x', r.x.toFixed(2), 'v', sp.toFixed(1), r.hd ? 'HIT' : ''); }
  await b.close(); })();

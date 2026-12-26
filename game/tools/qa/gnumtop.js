// R115 (K107, K108): damage numbers stay readable over the brightest fire and trail, and blood that comes down leaves marks that fade again.
// K108: a number is put on a white-hot additive sheet drawn like the blade's trail (renderOrder 9); picture with and without the number, the pixels that differ strongly are counted, and the same number over bare ground is the measure.
// ?numunder fails (the sheet and the bloom wash the number out). K107: marks after six strikes on a ghoul, and none left 13 s later; ?bloodold fails. node game/tools/qa/gnumtop.js [query]
const { open } = require('./lib');
(async () => { const { b, p, errs } = await open({ query: '?fixed&hq&nosave&nostart' + (process.argv[2] || ''), width: 1280, height: 720 });
  await p.evaluate(() => { const D = __dbg, P = D.player; D.holdWaves(); for (const e of D.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.set('idle'); for (let i = 0; i < 200; i++) __step(1, 1 / 60); });
  const shot = async () => (await p.screenshot({ type: 'png' })).toString('base64');
  const count = async bright => { await p.evaluate(bright => { const D = __dbg, T = D.THREE; if (bright) { const m = window.SHEET = new T.Mesh(new T.PlaneGeometry(5, 4), new T.MeshBasicMaterial({ color: new T.Color(3, 2.2, 1.4), transparent: true, blending: T.AdditiveBlending, depthTest: false, depthWrite: false })); m.position.set(2.5, 1.5, 1); m.quaternion.copy(D.camera.quaternion); m.renderOrder = 9; D.scene.add(m); }
      __step(1, 1 / 60); }, bright);
    const off = await shot(); await p.evaluate(() => { const D = __dbg; D.dmgNum(new D.THREE.Vector3(2.5, 1.2, 1), 888); __step(1, 1e-4); __step(1, 1 / 60); }); const on = await shot();
    const n = await p.evaluate(async ([a, c]) => { const px = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const g = k.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
      const A = await px(a), C = await px(c); let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - C[i]) + Math.abs(A[i + 1] - C[i + 1]) + Math.abs(A[i + 2] - C[i + 2]) > 200) n++; return n; }, [on, off]);
    await p.evaluate(() => { if (window.SHEET) __dbg.scene.remove(SHEET); for (let i = 0; i < 120; i++) __step(1, 1 / 60); }); return n; };
  const dark = await count(false), hot = await count(true);
  const marks = () => p.evaluate(() => { let n = 0; __dbg.scene.traverse(o => { if (!o.isInstancedMesh || !o.geometry.attributes.kd || !o.material.uniforms || !o.material.uniforms.t) return; const a = o.geometry.attributes.kd.array, t = o.material.uniforms.t.value; for (let i = 0; i < a.length; i += 4) if (a[i] > t - 9 && a[i] <= t && a[i] > 0) n++; }); return n; });
  await p.evaluate(() => { const D = __dbg, P = D.player; const e = window.E = D.spawnEnemy('ghoul'); e.maxHp = e.hp = 1e9; for (let i = 0; i < 220; i++) { P.pos.set(0, 0, 0); e.pos.set(0, 0, 2); e.cd = 99; __step(1, 1 / 60); }
    for (let k = 0; k < 6; k++) { P.root.rotation.y = P.aimYaw = 0; P.combo = 0; D.strike(0); for (let i = 0; i < 70; i++) { e.pos.set(0, 0, 2); e.cd = 99; __step(1, 1 / 60); } } });
  const m1 = await marks(); await p.evaluate(() => { E.remove(); __dbg.enemies.length = 0; for (let i = 0; i < 780; i++) __step(1, 1 / 60); }); const m2 = await marks();
  const ok = dark > 300 && hot > dark * 0.3 && m1 >= 10 && m2 === 0 && !errs.length;
  console.log(`number: ${dark} px on the ground, ${hot} px on white fire; marks ${m1}, after 13 s ${m2}; errors ${errs.length}`, errs.slice(0, 2)); console.log(ok ? 'PASS' : 'FAIL'); await b.close(); })().catch(e => { console.log('FAIL', e); process.exit(1); });

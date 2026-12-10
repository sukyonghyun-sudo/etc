const { open } = require('./lib'); const out = 'D:/claude-work/ashen-vale/_qa/fan';
(async () => { const { b, p, step, shot } = await open({ query: '?fixed&hq' });
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 3); }); await step(90);
  await p.evaluate(() => { __dbg.player.mana = 999; __dbg.press('s1'); }); await step(24);
  const clip = { x: 400, y: 0, width: 560, height: 420 }; await shot(out + '_a.png', clip);
  const n = await p.evaluate(() => { window.__c = []; __dbg.scene.traverse(o => { if (o.visible && (o.isMesh || o.isSprite) && o.material.transparent && !/Candle|lambert/.test(o.material.name)) __c.push(o); }); return __c.map(o => o.type + ' ' + o.material.type + ' ro' + o.renderOrder + ' ' + (o.geometry ? o.geometry.type : '') + ' par:' + (o.parent.name || o.parent.type) + ' bl:' + o.material.blending + ' dw:' + o.material.depthWrite); });
  for (let i = 0; i < 0; i++) { await p.evaluate(i => { __c[i].visible = false; __dbg.perf(); }, i); await shot(out + '_c' + i + '.png', clip); await p.evaluate(i => { __c[i].visible = true; }, i); console.log(i, n[i]); }
  await b.close(); })();

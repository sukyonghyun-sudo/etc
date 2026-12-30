// Title gallery (12-12, user DM 15:01): opened from the title's button; every gear row stepped with its buttons, every hero move and every monster kind and
// clip played by clicking; screenshots; checks that the worn items, the save and the hero's place are as before after closing, and that a game then starts
// and plays normally. usage: node ggallery.js [outDir] [width height]
const { open } = require('./lib'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/gallery/', W = +(process.argv[3] || 1280), H = +(process.argv[4] || 720);
require('fs').mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: W, height: H, ctxOpts: W < H ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {} });
  const tag = W + 'x' + H, shot = async n => p.screenshot({ path: O + tag + '_' + n + '.png' });
  await p.waitForFunction(() => !__dbg.god || __dbg.godReady, null, { timeout: 90000 }); await step(10); const before = await p.evaluate(() => ({ eq: JSON.stringify(Object.fromEntries(Object.entries(__dbg.ui.EQ).map(([k, v]) => [k, v && v.v]))), save: localStorage.getItem('av_save'), pos: __dbg.player.pos.toArray(), ry: __dbg.player.root.rotation.y, wpn: __dbg.WPN.kind }));
  const click = async sel => { await p.click(sel); await step(2); };
  await click('#tgal'); await step(40); await shot('hero_open');
  // gear: step every row through all its values with the › button, then set a mixed set
  const rows = await p.$$eval('#gbody .g-row', r => r.length); console.log('gear rows', rows);
  const seen = {}; for (const k of ['helm', 'chest', 'gloves', 'boots', 'weapon', 'rar']) { seen[k] = []; for (let i = 0; i < 20; i++) { const v = await p.$eval(`#gbody .g-row:has([data-gs="${k}"]) .g-v`, e => e.textContent); if (seen[k].includes(v)) break; seen[k].push(v); await click(`[data-gs="${k}"][data-d="1"]`); } }
  console.log('gear values', JSON.stringify(seen));
  const look = async () => p.evaluate(() => ({ helm: __dbg.HELM.kind, mant: __dbg.MANT.kind, g: __dbg.LIMB.g.kind, b: __dbg.LIMB.b.kind, wpn: __dbg.WPN.kind }));
  // a templar set: crown, templar chest, bone fists, steel greaves, a scythe, legendary
  const setTo = async (k, label) => { for (let i = 0; i < 80; i++) { const v = await p.$eval(`#gbody .g-row:has([data-gs="${k}"]) .g-v`, e => e.textContent); if (v === label) return; await click(`[data-gs="${k}"][data-d="1"]`); } throw new Error('no ' + label); };
  await setTo('helm', '텅 빈 왕관'); await setTo('chest', '성전기사 갑주'); await setTo('gloves', '뼈 주먹'); await setTo('boots', '강철 각반'); await setTo('weapon', process.env.WPN || '전쟁 낫'); await setTo('rar', '전설');
  await step(20); console.log('look after set', JSON.stringify(await look())); await shot('hero_set');
  // moves: each button, a frame mid-move
  const moves = await p.$$eval('[data-gm]', bs => bs.map(b => [b.dataset.gm, b.textContent])); const states = [];
  for (const [m, l] of moves) { await click(`[data-gm="${m}"]`); await step(m === 'death' ? 70 : 14); const st = await p.evaluate(() => ({ st: __dbg.player.st, clip: __dbg.player.curName, d: +__dbg.player.pos.distanceTo(__dbg.player.pos.clone().set(0, 0, 0)).toFixed(2) }));
    states.push(l + ':' + st.st + '/' + st.clip); if (['a0', 'a2', 'a4', 's2', 'death', 'run'].includes(m)) await shot('move_' + m); await step(90); }
  console.log('moves', states.join(' | '));
  const back = await p.evaluate(() => ({ pos: __dbg.player.pos.toArray().map(x => +x.toFixed(2)), st: __dbg.player.st })); console.log('hero after the moves', JSON.stringify(back));
  // orbit: drag and wheel on the picture
  const d0 = await p.evaluate(() => [__dbg.gal.yaw, __dbg.gal.dist]); await p.mouse.move(W * 0.7, H * 0.5); await p.mouse.down(); await p.mouse.move(W * 0.55, H * 0.45, { steps: 6 }); await p.mouse.up(); await p.mouse.wheel(0, -400); await step(30);
  const d1 = await p.evaluate(() => [__dbg.gal.yaw, __dbg.gal.dist, localStorage.getItem('av_zoom')]); console.log('orbit yaw', d0[0].toFixed(2), '->', d1[0].toFixed(2), 'dist', d0[1].toFixed(2), '->', d1[1].toFixed(2), 'game zoom stored', d1[2]); await shot('hero_orbit');
  await click('#grot'); console.log('auto rotate now', await p.evaluate(() => __dbg.gal.auto), await p.$eval('#grot', e => e.textContent)); await click('#gcam');
  // monsters: every kind, every clip
  await click('[data-gt="mon"]'); await step(20); const kinds = await p.$$eval('[data-gk]', bs => bs.map(b => [b.dataset.gk, b.textContent])); const ml = [];
  for (const [k, n] of kinds) { await click(`[data-gk="${k}"]`); await step(12); const clips = await p.$$eval('[data-gc]', bs => bs.map(b => b.textContent)); let ok = 0;
    for (let i = 0; i < clips.length; i++) { await click(`[data-gc="${i}"]`); await step(18); const c = await p.evaluate(() => { const m = __dbg.gal.mon; return m && (m.god ? __dbg.god.grp.visible && !m.lift.visible && m.god.m : m.curName); }); if (c) ok++; if (i === 1 && ['ghoul', 'boss', 'warden', 'choir', 'gwarden', 'gflag', 'exec'].includes(k)) await shot('mon_' + k); }
    ml.push(`${n} ${ok}/${clips.length}`); }
  console.log('monsters', ml.join(' | '));
  console.log('hero hidden on the monster tab', await p.evaluate(() => !__dbg.player.root.visible));
  await click('[data-gt="hero"]'); await step(10); console.log('hero back', await p.evaluate(() => __dbg.player.root.visible && !__dbg.gal.mon));
  await click('#gx'); await step(30); await shot('title_after');
  const after = await p.evaluate(() => ({ eq: JSON.stringify(Object.fromEntries(Object.entries(__dbg.ui.EQ).map(([k, v]) => [k, v && v.v]))), save: localStorage.getItem('av_save'), pos: __dbg.player.pos.toArray(), ry: __dbg.player.root.rotation.y, wpn: __dbg.WPN.kind, title: document.getElementById('title').classList.contains('on'), gal: document.body.classList.contains('gal') }));
  console.log('after close: same worn items', after.eq === before.eq, '| same save', after.save === before.save, '| same place', JSON.stringify(after.pos) === JSON.stringify(before.pos), after.ry === before.ry, '| weapon', before.wpn, after.wpn, '| title shown', after.title, '| gallery off', !after.gal);
  // a game after the gallery
  await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(30);
  await p.evaluate(() => __dbg.strike(0)); await step(40); await shot('play_after'); console.log('playing', await p.evaluate(() => ({ st: __dbg.player.st, wave: __dbg.wave, mant: __dbg.MANT.kind })));
  console.log('errors', errs.length, errs.slice(0, 4)); await b.close(); })();

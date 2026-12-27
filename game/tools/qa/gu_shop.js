// audit: Stone King dialog, shop buy/sell, quests, save/load round trip, old/corrupt saves
const { boot } = require('./gu_lib');
(async () => {
  const h = await boot(); const { b, p, errs, step, log, S, open_, shotO, wait } = h;
  const feedT = () => p.evaluate(() => [...document.querySelectorAll('#feed .fl')].map(e => e.textContent).join(' / '));
  const Q = () => p.evaluate(() => JSON.stringify(__dbg.ui.PS.q));
  // walk to the NPC for real
  await p.evaluate(() => __dbg.player.pos.set(-6, 0, -3)); await p.keyboard.down('a'); let near = false; for (let i = 0; i < 40 && !near; i++) { await step(5); near = await p.evaluate(() => document.getElementById('prompt').classList.contains('on')); } await p.keyboard.up('a');
  log('prompt on', near, await p.evaluate(() => prompt_txt = document.getElementById('prompt').innerText), JSON.stringify((await S()).pos)); await wait(200); await shotO('s_prompt');
  await p.keyboard.press('f'); await wait(1500); log('dialog', await open_(), await p.evaluate(() => dsay.textContent.slice(0, 60)), 'opts', await p.evaluate(() => [...document.querySelectorAll('#dopt .opt')].map(e => e.innerText.replace(/\n/g, ' '))));
  await shotO('s_dialog'); log('q0 after talk', await Q(), 'gold', (await S()).gold, 'feed', await feedT());
  await wait(3200); await shotO('s_quest_toast');
  for (const k of ['1', '2']) { await p.keyboard.press(k); await wait(300); await p.click('#dsay'); await wait(50); log('opt', k, await p.evaluate(() => dsay.textContent.slice(0, 70))); }
  // bless w/o gold
  await p.evaluate(() => { __dbg.ui.PS.gold = 10; }); await p.keyboard.press('4'); await wait(200); log('bless poor', await p.evaluate(() => dsay.textContent), (await S()).gold, await p.evaluate(() => __dbg.ui.addBuff && document.querySelectorAll('#buffs .bf').length));
  await p.evaluate(() => { __dbg.ui.PS.gold = 5000; }); await p.click('#dopt .opt[data-i="3"]'); await wait(200); log('bless paid', (await S()).gold, 'label still says', await p.evaluate(() => document.querySelector('#dopt .opt[data-i="3"]').innerText));
  await p.keyboard.press('4'); await wait(100); log('bless twice (charged again?)', (await S()).gold);
  // shop
  await p.keyboard.press('3'); await wait(300); log('shop', await open_()); await shotO('s_shop');
  log('wares', await p.evaluate(() => [...document.querySelectorAll('#wares .ware')].map(w => w.className + ' :: ' + w.innerText.replace(/\n+/g, ' | '))));
  const wares = () => p.$$('#wares .ware');
  await p.evaluate(() => { __dbg.ui.PS.potions = 3; __dbg.ui.PS.gold = 5000; __dbg.ui.open('shop'); __dbg.ui.close('shop'); __dbg.ui.open('shop'); });
  await (await wares())[0].click(); await wait(80); log('buy potion', JSON.stringify([(await S()).gold, (await S()).pot]), 'sgold', await p.evaluate(() => sgold.textContent));
  for (let i = 0; i < 8; i++) { await (await wares())[0].click(); await wait(30); } log('potions capped', (await S()).pot, (await S()).gold, await feedT());
  for (let w = 1; w <= 3; w++) { const g = (await S()).gold; await (await wares())[w].click(); await wait(80); log('buy reliquary', w, 'cost', g - (await S()).gold, 'got', await p.evaluate(() => { const it = __dbg.ui.INV.filter(Boolean).pop(); return it && `${it.name} r${it.rar} ${it.base} ilvl${it.ilvl}`; })); }
  // rarity distribution of 40 purchases
  await p.evaluate(() => { __dbg.ui.PS.gold = 1e6; }); const dist = [0, 0, 0, 0]; for (let i = 0; i < 40; i++) { await (await wares())[1 + i % 3].click(); } const inv0 = await p.evaluate(() => __dbg.ui.INV.filter(Boolean).map(i => i.rar)); inv0.forEach(r => dist[r]++); log('rarity dist of bought', dist, 'count', inv0.length);
  // poor
  await p.evaluate(() => { __dbg.ui.PS.gold = 3; __dbg.ui.close('shop'); __dbg.ui.open('shop'); }); await wait(100); await (await wares())[1].click(); await wait(100); log('poor buy: gold', (await S()).gold, 'ware classes', await p.evaluate(() => [...document.querySelectorAll('#wares .ware')].map(w => w.className)), 'inv', (await S()).inv); await shotO('s_shop_poor');
  // sell: hover tooltip, click common, click rare (confirm)
  await p.hover('#sgrid .cell[data-i="0"]'); await wait(100); log('shop tip', await p.evaluate(() => document.getElementById('tip').innerText.replace(/\n+/g, ' | ').slice(0, 300))); await shotO('s_shop_tip');
  const sellIdx = async r => p.evaluate(r => __dbg.ui.INV.findIndex(it => it && it.rar === r), r);
  { const i = await sellIdx(1); const exp = await p.evaluate(i => { const it = __dbg.ui.INV[i]; return Math.round((6 + it.ilvl * 3) * [1, 2.6, 6, 18][it.rar]); }, i); const g = (await S()).gold; await p.click(`#sgrid .cell[data-i="${i}"]`); await wait(80); log('sell magic: +', (await S()).gold - g, 'exp', exp, 'conf?', await open_()); }
  { const i = await sellIdx(2); const g = (await S()).gold; await p.click(`#sgrid .cell[data-i="${i}"]`); await wait(80); log('sell rare -> conf', await open_(), await p.evaluate(() => cfp.textContent)); await shotO('s_sell_conf'); await p.click('#cfn'); await wait(60); log('cancel keeps', (await S()).gold - g, await open_()); await p.click(`#sgrid .cell[data-i="${i}"]`); await wait(60); await p.click('#cfy'); await wait(60); log('confirm sells +', (await S()).gold - g, await open_()); }
  await p.evaluate(() => { __dbg.ui.INV.fill(null); for (let i = 0; i < 8 && sjunk.disabled; i++) { __dbg.ui.give(5, 0); __dbg.ui.close('shop'); __dbg.ui.open('shop'); } }); await step(2); const g1 = (await S()).gold, n1 = (await S()).inv; await p.click('#sjunk'); await wait(80); log('sell all common', n1, '->', (await S()).inv, '+gold', (await S()).gold - g1, await feedT()); log('nothing left: button locked', await p.evaluate(() => sjunk.disabled)); await wait(60); log('again', await feedT());
  // esc from shop -> where?
  await p.keyboard.press('Escape'); await wait(100); log('esc from shop ->', await open_());
  // equipped item sellable? no. full pack buy
  await p.evaluate(() => { __dbg.ui.give(80, 1); __dbg.ui.PS.gold = 9999; __dbg.ui.open('shop'); }); await wait(60); await (await wares())[1].click(); await wait(60); log('buy w/ full pack: gold', (await S()).gold, await feedT()); await p.keyboard.press('Escape'); await wait(60);
  // farewell
  await p.keyboard.press('f'); await wait(300); await p.keyboard.press('5'); await wait(1300); log('farewell closes', await open_());
  // F far away
  await p.evaluate(() => __dbg.player.pos.set(5, 0, 5)); await step(3); await p.keyboard.press('f'); await wait(100); log('F far', await open_(), 'prompt', await p.evaluate(() => document.getElementById('prompt').classList.contains('on')));
  // ---- quests
  await p.keyboard.press('l'); await wait(200); await shotO('s_questlog'); log('quest list', await p.evaluate(() => [...document.querySelectorAll('#qlist .qi')].map(e => e.innerText.replace(/\n/g, ' ') + (e.classList.contains('on') ? ' [sel]' : ''))), 'detail', await p.evaluate(() => qdet.innerText.replace(/\n+/g, ' | ').slice(0, 300)));
  for (let qi = 0; qi < 4; qi++) { await (await p.$$('#qlist .qi'))[qi].click(); await wait(40); } await p.keyboard.press('l'); await wait(60);
  // kills: spawn and kill 40 through the game path
  const killN = async (kind, n) => { for (let i = 0; i < n; i++) { await p.evaluate(k => { const P = __dbg.player; P.iframe = 999; P.pos.set(0, 0, 6); P.root.rotation.y = Math.PI; P.set('idle'); const e = __dbg.spawnEnemy(k); e.pos.set(0, 0, 4.4); e.stT = 5; e.set('chase'); e.cd = 99; e.hp = 1; __dbg.press('atk'); }, kind); await step(22); } };
  await p.evaluate(() => { __dbg.ui.INV.fill(null); });
  const s0 = await S(); await killN('templar', 3); const s1 = await S(); log('3 templar kills: xp', s0.lvl, s0.xp, '->', s1.lvl, s1.xp, 'q1', JSON.parse(await Q()).q1, 'kills', await p.evaluate(() => __dbg.ui.PS.kills));
  await p.evaluate(() => { __dbg.ui.PS.q.q1.p[0] = 38; __dbg.ui.PS.q.q2.p[0] = 7; }); const g2 = (await S()).gold, l2 = await S();
  await killN('templar', 2); await wait(300); log('q1 done', JSON.parse(await Q()).q1, 'gold +', (await S()).gold - g2, 'toast', await p.evaluate(() => toast.innerText.replace(/\n+/g, ' | '))); await shotO('s_q1_done');
  const g3 = (await S()).gold; await killN('apostate', 1); await wait(3200); log('q2 done', JSON.parse(await Q()).q2, 'gold +', (await S()).gold - g3, 'toast', await p.evaluate(() => toast.innerText.replace(/\n+/g, ' | ')), 'inv items', await p.evaluate(() => __dbg.ui.INV.filter(Boolean).map(i => i.name + ' r' + i.rar)));
  await p.keyboard.press('l'); await wait(200); await shotO('s_questlog2'); log('quest list', await p.evaluate(() => [...document.querySelectorAll('#qlist .qi')].map(e => e.innerText.replace(/\n/g, ' ')))); await p.keyboard.press('l'); await wait(60);
  // ---- save / load round trip
  await p.evaluate(() => { for (const e of [...__dbg.enemies]) { e.alive = false; e.remove(); } __dbg.enemies.length = 0; __dbg.ui.give(6, 1); __dbg.ui.gainXP(700); __dbg.ui.addBuff('bless', 100); __dbg.setWave(4); }); await step(3);
  await p.keyboard.press('k'); await wait(100); await (await p.$$('#tree .node'))[1].click(); await wait(40); await p.click('#slearn'); await wait(40); await p.keyboard.press('Escape'); await wait(60);
  await p.keyboard.press('i'); await wait(60); const ri = await p.evaluate(() => __dbg.ui.INV.findIndex(it => it && it.base !== 'weapon')); await p.click(`#igrid .cell[data-i="${ri}"]`, { button: 'right' }); await wait(60); await p.keyboard.press('i'); await wait(60);
  const snap = () => p.evaluate(() => { const u = __dbg.ui; return JSON.stringify({ PS: { ...u.PS, time: 0 }, INV: u.INV.map(i => i && i.id + i.name), EQ: Object.fromEntries(Object.entries(u.EQ).map(([k, v]) => [k, v && v.id + v.name + JSON.stringify(v.aff)])), wave: __dbg.wave, buffs: document.querySelectorAll('#buffs .bf').length, maxHp: __dbg.player.maxHp }); });
  await p.keyboard.press('Escape'); await wait(60); await p.click('#p-pause [data-act="save"]'); await wait(60); const A = await snap(); const raw = await p.evaluate(() => localStorage.getItem('ashenvale.save.v1'));
  await p.click('#p-pause [data-act="quit"]'); await wait(100); log('quit conf', await open_(), await p.evaluate(() => cfp.textContent)); await shotO('s_quit_conf');
  await Promise.all([p.waitForNavigation({ timeout: 300000 }).catch(e => log('nav err', e.message.slice(0, 60))), p.click('#cfy')]); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await step(5); await wait(1200);
  log('title after quit', await p.evaluate(() => [__dbg.ui.title, tcinfo.textContent])); await p.click('#tcont'); await step(10); await p.evaluate(() => __dbg.holdWaves()); await step(20); await wait(900);
  const B = await snap(); const a = JSON.parse(A), bb = JSON.parse(B); const diff = []; for (const k of Object.keys(a)) if (JSON.stringify(a[k]) !== JSON.stringify(bb[k])) diff.push(k + ': ' + JSON.stringify(a[k]).slice(0, 200) + ' => ' + JSON.stringify(bb[k]).slice(0, 200)); log('ROUND TRIP diff', diff.length ? diff : 'none');
  await shotO('s_continue'); log('banner', await p.evaluate(() => banner.textContent));
  // ---- old / broken saves
  const tryLoad = async (label, mut) => { const e0 = errs.length; await p.evaluate(([raw, mut]) => { const d = JSON.parse(raw); (new Function('d', mut))(d); localStorage.setItem('ashenvale.save.v1', JSON.stringify(d)); }, [raw, mut]); await p.reload(); let ready = true; await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }).catch(() => { ready = false; }); await step(5).catch(() => { }); await wait(1000).catch(() => { });
    const t = await p.evaluate(() => ({ titleOn: document.getElementById('title').classList.contains('on'), loadGone: !document.getElementById('load'), contDis: tcont.disabled, info: tcinfo.textContent })).catch(e => ({ err: e.message.slice(0, 80) }));
    let after = null; if (t.titleOn && !t.contDis) { await p.click('#tcont').catch(() => { }); await step(20).catch(() => { }); await wait(500).catch(() => { }); after = await p.evaluate(() => ({ started: !__dbg.ui.title, lvl: __dbg.ui.PS.level, hp: __dbg.player.hp, maxHp: __dbg.player.maxHp, q: Object.keys(__dbg.ui.PS.q).length, inv: __dbg.ui.INV.length })).catch(e => ({ err: e.message.slice(0, 80) }));
      // open every panel to see if rendering survives
      for (const k of ['i', 'c', 'k', 'l']) { await p.keyboard.press(k).catch(() => { }); await wait(80).catch(() => { }); await p.keyboard.press(k).catch(() => { }); } await step(30).catch(() => { }); }
    log('SAVE', label, '=>', JSON.stringify(t), JSON.stringify(after), 'new errors:', errs.slice(e0).map(s => s.slice(0, 110))); };
  await tryLoad('missing PS fields (pts, deaths, bestWave, talked, time, skills passives)', 'for (const k of ["pts","deaths","bestWave","talked","time","wraiths","bosses","potions"]) delete d.PS[k]; d.PS.skills = { strike: 2 };');
  await tryLoad('no PS.q', 'delete d.PS.q;');
  await tryLoad('q3 with single progress slot + unknown quest', 'd.PS.q.q3 = { st: "active", p: [1] }; d.PS.q.zz = { st: "active", p: [0] }; delete d.PS.q.q4;');
  await tryLoad('no wave / seq / t', 'delete d.wave; delete d.seq; delete d.t;');
  await tryLoad('short INV (20 slots)', 'd.INV = d.INV.slice(0, 20);');
  await tryLoad('long INV (80 slots)', 'while (d.INV.length < 80) d.INV.push(d.INV.find(Boolean));');
  await tryLoad('items without aff / isNew / v', 'for (const it of [...d.INV, ...Object.values(d.EQ)]) if (it) { delete it.aff; delete it.isNew; delete it.v; }');
  await tryLoad('EQ missing slots (old 6-slot shape)', 'delete d.EQ.ring2; delete d.EQ.amulet; delete d.EQ.gloves;');
  await tryLoad('no EQ at all', 'delete d.EQ;');
  await tryLoad('no INV at all', 'delete d.INV;');
  await tryLoad('no PS', 'delete d.PS;');
  await tryLoad('item with unknown affix + unknown base', 'const it = d.INV.find(Boolean); it.aff = [{ k: "thorns", v: 5 }]; const e = Object.values(d.EQ).find(Boolean); e.leg = "gone";');
  await tryLoad('v:2 (future)', 'd.v = 2;');
  // corrupt JSON in save and settings
  { const e0 = errs.length; await p.evaluate(() => localStorage.setItem('ashenvale.save.v1', '{oops')); await p.reload(); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }).catch(() => log('not ready')); log('corrupt save json: title', await p.evaluate(() => [document.getElementById('title').classList.contains('on'), tcont.disabled]).catch(e => e.message.slice(0, 60)), errs.slice(e0)); }
  { const e0 = errs.length; await p.evaluate(() => { localStorage.removeItem('ashenvale.save.v1'); localStorage.setItem('ashenvale.settings.v1', '{oops'); }); await p.reload(); let ok = true; await p.waitForFunction(() => window.__ready, null, { timeout: 60000 }).catch(() => { ok = false; }); log('corrupt settings json: ready', ok, errs.slice(e0).map(s => s.slice(0, 120))); await p.evaluate(() => localStorage.removeItem('ashenvale.settings.v1')); }
  { const e0 = errs.length; await p.evaluate(() => { localStorage.setItem('ashenvale.settings.v1', JSON.stringify({ master: 0.5 })); localStorage.setItem('av_zoom', 'abc'); }); await p.reload(); let ok = true; await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }).catch(() => { ok = false; }); await step(3).catch(() => { }); log('partial settings + bad zoom: ready', ok, errs.slice(e0).map(s => s.slice(0, 120)), await p.evaluate(() => [__dbg.camera.position.x, __dbg.camera.position.y]).catch(() => 0)); }
  console.log('errors', errs.length, errs.slice(0, 8)); await b.close();
})();

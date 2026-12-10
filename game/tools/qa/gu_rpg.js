// audit: loot, inventory, equip, tooltips, skills, levelling
const { boot } = require('./gu_lib');
(async () => {
  const h = await boot(); const { b, p, errs, step, log, S, open_, shotO, wait } = h;
  const feedT = () => p.evaluate(() => [...document.querySelectorAll('#feed .fl')].map(e => e.textContent).join(' / '));
  const inv = () => p.evaluate(() => __dbg.ui.INV.map((it, i) => it ? `${i}:${it.name}[r${it.rar} ${it.base}]` : null).filter(Boolean));
  // ---- loot on the ground
  await p.evaluate(() => { __dbg.player.pos.set(0, 0, 6); __dbg.ui.drop(5, 0); }); await step(20); await wait(200);
  log('loot labels', await p.evaluate(() => [...document.querySelectorAll('#wl .loot')].map(e => e.textContent + '@' + Math.round(e.getBoundingClientRect().x) + ',' + Math.round(e.getBoundingClientRect().y))));
  await shotO('r_loot');
  // click a label -> walk to it
  const lab = await p.$('#wl .loot'); if (lab) { await lab.dispatchEvent('pointerdown'); for (let i = 0; i < 20; i++) await step(10); }
  log('after label click, inv', await inv(), 'feed', await feedT());
  // sweep around to pick the rest
  for (const k of ['w', 'd', 's', 'a', 'w', 'd', 's', 'a']) { await p.keyboard.down(k); await step(18); await p.keyboard.up(k); }
  log('after sweep inv', (await inv()).length, 'loot left', await p.evaluate(() => document.querySelectorAll('#wl .loot').length), 'inv dot', await p.evaluate(() => document.querySelector('.mb.inv').classList.contains('on')));
  // gold + potion pickup
  const g0 = (await S()).gold; await p.evaluate(() => { __dbg.player.pos.set(0, 0, 6); __dbg.ui.PS.potions = 9; });
  // ---- inventory
  await p.evaluate(() => { __dbg.ui.give(10, 1); __dbg.ui.give(3, 3); }); await p.keyboard.press('i'); await wait(300); await shotO('r_inv');
  log('inv', await inv());
  // hover each of first 6 -> tooltip geometry
  const n = (await inv()).length;
  for (let i = 0; i < Math.min(n, 18); i++) { await p.hover(`#igrid .cell[data-i="${i}"]`); await wait(60);
    const t = await p.evaluate(() => { const e = document.getElementById('tip'), e2 = document.getElementById('tip2'); const r = e.getBoundingClientRect(), r2 = e2.getBoundingClientRect(); return { on: e.classList.contains('on'), txt: e.innerText.replace(/\n+/g, ' | ').slice(0, 400), box: [r.left, r.top, r.right, r.bottom].map(Math.round), on2: e2.classList.contains('on'), box2: [r2.left, r2.top, r2.right, r2.bottom].map(Math.round), overflowX: e.scrollWidth > e.clientWidth + 1, ovl: e2.classList.contains('on') && !(r2.right <= r.left || r2.left >= r.right) }; });
    if (i < 4 || t.box[1] < 0 || t.box[3] > 720 || t.box[0] < 0 || t.box[2] > 1280 || t.overflowX || t.ovl) log('tip', i, JSON.stringify(t)); if (i === 1) await shotO('r_tip_compare'); }
  // equip by right click: each slot type
  const stat = () => p.evaluate(() => { const s = __dbg.ui.ST; return JSON.stringify({ power: s.power, dmgMul: +s.dmgMul.toFixed(3), armor: s.armor, maxHp: s.maxHp, crit: s.crit, aspd: +s.aspd.toFixed(2), legs: [...s.legs], php: Math.round(__dbg.player.hp), pmax: __dbg.player.maxHp }); });
  log('stat before', await stat());
  for (const base of ['weapon', 'helm', 'chest', 'gloves', 'boots', 'amulet', 'ring', 'ring', 'ring']) { const i = await p.evaluate(bs => __dbg.ui.INV.findIndex(it => it && it.base === bs), base); if (i < 0) { await p.evaluate(bs => { for (let k = 0; k < 30; k++) { __dbg.ui.give(1, 1); } }, base); continue; }
    await p.click(`#igrid .cell[data-i="${i}"]`, { button: 'right' }); await wait(80); }
  log('eq after right-clicks', JSON.stringify((await S()).eq)); log('stat after', await stat()); await wait(200); await shotO('r_inv_equipped');
  // expected: computed sum
  log('verify sums', await p.evaluate(() => { const u = __dbg.ui; let pw = 0, ar = 0, hp = 0; for (const s in u.EQ) { const it = u.EQ[s]; if (!it) continue; pw += it.power || 0; ar += it.armor || 0; for (const a of it.aff) if (a.k === 'maxHp') hp += a.v; } return { pw, armorExp: 20 + ar, hpExp: 1000 + hp, got: [u.ST.power, u.ST.armor, u.ST.maxHp] }; }));
  // unequip by right click on doll
  await p.click('#doll .cell[data-s="helm"]', { button: 'right' }); await wait(80); log('unequip helm', (await S()).eq.helm);
  // dblclick equip
  { const i = await p.evaluate(() => __dbg.ui.INV.findIndex(it => it && it.base === 'helm')); await p.dblclick(`#igrid .cell[data-i="${i}"]`); await wait(80); log('dblclick equip helm', (await S()).eq.helm); }
  // drag inv -> wrong slot, inv -> right slot, eq -> inv, inv -> outside (discard)
  const drag = async (from, to) => { const a = await (await p.$(from)).boundingBox(); await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down(); let tx, ty; if (typeof to === 'string') { const c = await (await p.$(to)).boundingBox(); tx = c.x + c.width / 2; ty = c.y + c.height / 2; } else[tx, ty] = to; await p.mouse.move((a.x + tx) / 2, (a.y + ty) / 2, { steps: 4 }); await p.mouse.move(tx, ty, { steps: 4 }); await wait(60); return async () => { await p.mouse.up(); await wait(80); }; };
  { const i = await p.evaluate(() => __dbg.ui.INV.findIndex(it => it && it.base === 'weapon')); if (i >= 0) { const name = await p.evaluate(i => __dbg.ui.INV[i].name, i); let up = await drag(`#igrid .cell[data-i="${i}"]`, '#doll .cell[data-s="boots"]'); await shotO('r_drag'); await up(); log('drag weapon->boots (deny)', (await S()).eq.boots, (await S()).eq.weapon); up = await drag(`#igrid .cell[data-i="${i}"]`, '#doll .cell[data-s="weapon"]'); await up(); log('drag weapon->weapon', name, '=>', (await S()).eq.weapon); } else log('no spare weapon'); }
  { let up = await drag('#doll .cell[data-s="boots"]', '#igrid .cell[data-i="55"]'); await up(); log('drag boots->inv55', (await S()).eq.boots, await p.evaluate(() => __dbg.ui.INV[55]?.name)); }
  { const c0 = (await inv()).length; const i = await p.evaluate(() => __dbg.ui.INV.findIndex(it => it && it.rar === 3)); const nm = await p.evaluate(i => __dbg.ui.INV[i]?.name, i); let up = await drag(`#igrid .cell[data-i="${i}"]`, [640, 300]); await up(); await step(5); log('drag legendary outside -> discard w/o confirm:', nm, c0, '->', (await inv()).length, 'feed', await feedT(), 'conf', await open_()); }
  // escape during drag
  { const i = await p.evaluate(() => __dbg.ui.INV.findIndex(it => it)); const up = await drag(`#igrid .cell[data-i="${i}"]`, [640, 300]); await p.keyboard.press('Escape'); await wait(80); log('esc during drag: leftover classes', await p.evaluate(() => ({ ghost: document.querySelectorAll('#p-inv .cell.ghost').length, ok: document.querySelectorAll('#p-inv .cell.ok').length, dragDisp: document.getElementById('drag').style.display, open: [...document.querySelectorAll('.panel.open')].map(e => e.id) }))); await shotO('r_esc_drag'); await up(); log('after mouseup', await p.evaluate(() => ({ ghost: document.querySelectorAll('#p-inv .cell.ghost').length, ok: document.querySelectorAll('#p-inv .cell.ok').length })), 'inv', (await inv()).length); }
  // tabs + sort
  for (const f of ['weapon', 'armor', 'jewel', 'new', 'all']) { await p.click(`#itabs .tab[data-f="${f}"]`); await wait(50); log('tab', f, 'ghosted', await p.evaluate(() => document.querySelectorAll('#igrid .cell.ghost').length), 'of', (await inv()).length); }
  await p.click('#isort'); await wait(80); log('sorted', (await inv()).slice(0, 8)); await shotO('r_inv_sorted');
  log('count text', await p.evaluate(() => icount.textContent + ' gold ' + igold.textContent));
  // close with X button
  await p.click('#p-inv .x'); await wait(100); log('X closes', await open_());
  // discard pickup back: walk away and return
  for (const k of ['w', 's', 's', 'w']) { await p.keyboard.down(k); await step(30); await p.keyboard.up(k); }
  // ---- full bag
  await p.evaluate(() => { __dbg.ui.give(80, 0); }); log('full inv', (await inv()).length);
  await p.evaluate(() => { __dbg.player.pos.set(3, 0, 6); __dbg.ui.drop(1, 2); }); for (const k of ['w', 'd', 's', 'a', 'w', 'd', 's', 'a']) { await p.keyboard.down(k); await step(18); await p.keyboard.up(k); }
  log('full bag feed', await feedT(), 'loot remains', await p.evaluate(() => document.querySelectorAll('#wl .loot').length));
  await p.keyboard.press('i'); await wait(100); await p.click('#doll .cell[data-s="chest"]', { button: 'right' }); await wait(80); log('unequip with full bag', (await S()).eq.chest, await feedT()); await shotO('r_inv_full'); await p.keyboard.press('i'); await wait(80);
  // ---- stats really applied to damage and life
  const hit = async () => { await p.evaluate(() => { for (const e of [...__dbg.enemies]) { e.alive = false; e.remove(); } __dbg.enemies.length = 0; const P = __dbg.player; P.pos.set(0, 0, 6); P.root.rotation.y = Math.PI; P.set('idle'); const e = __dbg.spawnEnemy('knight'); e.pos.set(0, 0, 4.2); e.hp = e.maxHp = 1e7; e.stT = 5; e.set('chase'); e.cd = 99; e.spd = 0; window.__e = e; P.iframe = 999; }); const out = []; for (let k = 0; k < 6; k++) { await p.evaluate(() => { window.__h0 = window.__e.hp; __dbg.player.set('idle'); __dbg.press('atk'); }); await step(30); out.push(await p.evaluate(() => Math.round(window.__h0 - window.__e.hp))); } return out; };
  log('dmg equipped', await hit(), 'expected 100..138 x dmgMul', await p.evaluate(() => __dbg.ui.ST.dmgMul.toFixed(3)), 'char sheet avg', await p.evaluate(() => { __dbg.ui.open('char'); const t = document.querySelector('#cstats .v').textContent; __dbg.ui.close('char'); return t; }));
  await p.evaluate(() => { for (const e of [...__dbg.enemies]) { e.alive = false; e.remove(); } __dbg.enemies.length = 0; });
  // ---- levelling
  log('xpNeed L1..', await p.evaluate(() => { const o = []; const u = __dbg.ui; const l0 = u.PS.level; return document.getElementById('xpt').textContent; }));
  await p.evaluate(() => __dbg.ui.gainXP(90)); await step(5); await wait(600); await shotO('r_levelup'); log('lvl after 90xp', JSON.stringify(await S()), 'toast', await p.evaluate(() => toast.innerText.replace(/\n+/g, ' | ')), 'skill dot', await p.evaluate(() => [document.querySelector('.mb.skl').classList.contains('on'), spd.textContent]));
  await p.evaluate(() => __dbg.ui.gainXP(5000)); await step(5); await wait(400); log('after 5000xp', JSON.stringify(await S()), 'xpt', await p.evaluate(() => xpt.textContent));
  // ---- skills
  await p.keyboard.press('k'); await wait(300); await shotO('r_skills');
  const nodes = () => p.evaluate(() => [...document.querySelectorAll('#tree .node')].map(n => n.className.replace('node', '').trim() + ':' + n.querySelector('.rk').textContent));
  log('nodes', await nodes(), 'pts', await p.evaluate(() => spts.textContent));
  log('col labels', await p.evaluate(() => [...document.querySelectorAll('#tree > .lbl')].map(e => e.textContent)));
  const sel = async i => { await (await p.$$('#tree .node'))[i].click(); await wait(60); return p.evaluate(() => sdet.innerText.replace(/\n+/g, ' | ')); };
  const N = ['strike', 'trance', 'exec', 's1', 'font', 'storm2', 's2', 'oath', 'iron', 's3', 'quake2', 'vigil'];
  for (let i = 0; i < 12; i++) log('node', N[i], '::', await sel(i));
  // try learning row-2 node without parent
  await sel(2); log('exec learn disabled?', await p.evaluate(() => slearn.disabled)); await p.click('#slearn', { force: true }).catch(() => { }); await wait(50); log('exec rank', await p.evaluate(() => __dbg.ui.PS.skills.exec));
  // learn trance x3 then exec; learn via the + pip
  await sel(1); for (let k = 0; k < 4; k++) { await p.click('#slearn', { force: true }).catch(() => { }); await wait(50); } log('trance', await p.evaluate(() => [__dbg.ui.PS.skills.trance, __dbg.ui.PS.pts, __dbg.ui.ST.aspd, slearn.textContent, slearn.disabled]));
  const pip = await p.$('#tree .node.can .pl'); if (pip) { const bb = await pip.boundingBox(); log('pip box', JSON.stringify(bb)); if (bb && bb.width) { await pip.click(); await wait(60); } } log('after pip click', await p.evaluate(() => JSON.stringify(__dbg.ui.PS.skills)), await p.evaluate(() => __dbg.ui.PS.pts));
  // spend all on s1 + storm2 + vigil + oath, verify stats/text
  await p.evaluate(() => { __dbg.ui.gainXP(60000); }); await step(3); await wait(200);
  for (const i of [3, 3, 3, 3, 3, 4, 5, 5, 5, 9, 10, 11, 11, 11, 6, 7, 7, 7, 8, 8, 8, 10, 10]) { await sel(i); await p.click('#slearn', { force: true }).catch(() => { }); await wait(30); }
  log('skills', await p.evaluate(() => JSON.stringify(__dbg.ui.PS.skills)), 'pts', await p.evaluate(() => __dbg.ui.PS.pts), 'lvl', (await S()).lvl);
  log('ST', await p.evaluate(() => { const s = __dbg.ui.ST; return JSON.stringify({ thunderN: s.thunderN, thunderMul: s.thunderMul, cdr: s.cdr, maxHp: s.maxHp, lifeHit: s.lifeHit, armor: s.armor, leapR: s.leapR, manaRegen: s.manaRegen }); }));
  log('s1 maxed text', await sel(3)); log('s3 text', await sel(9)); await shotO('r_skills_spent');
  // HUD cost after rank
  await p.keyboard.press('Escape'); await wait(100); log('hud cost s1', await p.evaluate(() => document.querySelector('.sk.s1 .mc').textContent));
  await p.evaluate(() => { __dbg.player.mana = 200; __dbg.press('s1'); }); await step(3); log('s1 cd with vigil', await p.evaluate(() => __dbg.player.cds.s1));
  // reset
  await p.keyboard.press('k'); await wait(100); await p.click('#sreset'); await wait(100); log('reset conf', await open_(), await p.evaluate(() => cfp.textContent)); await shotO('r_reset_conf'); await p.keyboard.press('Enter'); await wait(100);
  log('after reset', await p.evaluate(() => JSON.stringify(__dbg.ui.PS.skills)), 'pts', await p.evaluate(() => __dbg.ui.PS.pts), 'lvl', (await S()).lvl, 'open', await open_());
  console.log('errors', errs.length, errs.slice(0, 5)); await b.close();
})();

// The wide bag (UI A step 2, 12-12): equip by double click and by dragging onto a slot, unequip by right click, 정렬 and 최적 장착, the filter tabs;
// the stats column must follow each change. usage: node gaeinv.js outDir
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&nostart', width: 1280, height: 720 }); await step(30);
  await p.keyboard.press('i'); await step(20); await p.waitForTimeout(300);
  const st = () => p.evaluate(() => ({ stat: [...document.querySelectorAll('#istat b')].map(e => e.textContent).join(' '), eq: [...document.querySelectorAll('#doll .es')].filter(c => c.querySelector('.it')?.style.backgroundImage).length, inv: [...document.querySelectorAll('#igrid .cell')].filter(c => c.querySelector('.it')?.style.backgroundImage).length }));
  const ctr = sel => p.evaluate(s => { const q = document.querySelector(s).getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, sel);
  console.log('open', await p.evaluate(() => document.getElementById('p-inv').classList.contains('open')), JSON.stringify(await st()));
  // give a few items through the game's own drop path is not reachable; use what the bag holds after a new game, else report
  const first = await p.evaluate(() => { const c = [...document.querySelectorAll('#igrid .cell')].find(c => c.querySelector('.it')?.style.backgroundImage); return c ? c.dataset.i : null; });
  console.log('first bag item', first);
  // unequip the chest by right click, then put it back by double click
  let [x, y] = await ctr('#doll .es[data-s="chest"]'); await p.mouse.click(x, y, { button: 'right' }); await step(4); console.log('after unequip chest', JSON.stringify(await st()));
  const back = await p.evaluate(() => { const c = [...document.querySelectorAll('#igrid .cell')].find(c => c.querySelector('.it')?.style.backgroundImage); return c && c.dataset.i; });
  [x, y] = await ctr(`#igrid .cell[data-i="${back}"]`); await p.mouse.dblclick(x, y); await step(4); console.log('after dblclick equip', JSON.stringify(await st()));
  // drag the weapon into the bag and back onto its slot
  [x, y] = await ctr('#doll .es[data-s="weapon"]'); const [tx, ty] = await ctr('#igrid .cell[data-i="20"]'); await p.mouse.move(x, y); await p.mouse.down(); for (let k = 1; k <= 10; k++) await p.mouse.move(x + (tx - x) * k / 10, y + (ty - y) * k / 10); await p.mouse.up(); await step(4);
  console.log('weapon dragged to bag', JSON.stringify(await st()));
  await p.mouse.move(tx, ty); await p.mouse.down(); for (let k = 1; k <= 10; k++) await p.mouse.move(tx + (x - tx) * k / 10, ty + (y - ty) * k / 10); await p.mouse.up(); await step(4);
  console.log('weapon dragged back', JSON.stringify(await st()));
  for (const id of ['#isort', '#ibest']) { await p.click(id); await step(4); console.log(id, JSON.stringify(await st())); }
  for (const f of ['weapon', 'armor', 'jewel', 'new', 'all']) { await p.click(`#itabs .tab[data-f="${f}"]`); await step(2); console.log('tab', f, await p.evaluate(() => document.querySelector('#itabs .tab.on').dataset.f)); }
  await p.screenshot({ path: O + 'inv.png' }); await p.click('#p-inv .x'); await step(10); console.log('closed by x', !(await p.evaluate(() => document.getElementById('p-inv').classList.contains('open'))));
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();

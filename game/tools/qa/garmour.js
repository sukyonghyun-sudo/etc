// Sheet of the armour assets on their own (12-12 user DM 18:13): every helmet, chest, glove, boot model alone, front / side / back. usage: node garmour.js [outDir]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/armour_assets/'; fs.mkdirSync(O, { recursive: true });
const IDS = process.argv[3] ? process.argv[3].split(',') : ['h0', 'h_bascinet', 'h_horned', 'h_crown', 'c1', 'c_mail', 'c_bone', 'c_templar', 'g0', 'g_steel', 'g_bone', 'b0', 'b_grave', 'b_steel'];
(async () => { const { b, p, errs } = await open({ page: 'game/tools/qa/armourview.html', query: '', width: 520, height: 520, cover: false });
  console.log('parts', await p.evaluate(() => window.partNames.join(',')));
  for (const id of IDS) for (const [v, y] of [['f', 0], ['s', Math.PI / 2], ['b', Math.PI]]) { const r = await p.evaluate(([id, y]) => window.show(id, y), [id, y]); if (v === 'f') console.log(id, JSON.stringify(r)); await p.screenshot({ path: O + id + '_' + v + '.png' }); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();

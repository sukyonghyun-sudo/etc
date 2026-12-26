import { start } from './lib.mjs'; import fs from 'fs'; // the same moves for both versions: chance is given a fixed seed
const [, , out, W, H, D] = process.argv, G = await start(+W, +H, null, { deviceScaleFactor: +D }), { p } = G;
await p.evaluate(() => { let s = 7; Math.random = () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 1 | 0; return ((s ^ s >>> 13) >>> 0) / 4294967296; }; __hlw.gel.v = __hlw.gel.to = 0; for (let i = 0; i < 40; i++) __hlw.step(1 / 30, false); });
fs.mkdirSync(out, { recursive: true }); const clip = +W > 1000 ? { x: 340, y: 370, width: 940, height: 350 } : { x: 0, y: 285, width: 390, height: 150 };
for (let i = 0; i < 14; i++) { await p.evaluate(() => { __hlw.gel.x = 0; __hlw.step(1 / 60); }); await p.screenshot({ path: `${out}/${String(i).padStart(2, 0)}.png`, clip }); }
console.log(out, G.errs); setTimeout(() => process.exit(), 1500); await G.close(); process.exit();

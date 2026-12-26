import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire('/')('playwright'); const root = process.env.ROOT || new URL('../../happyworld/game', import.meta.url).pathname, MT = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', mp3: 'audio/mpeg', woff2: 'font/woff2', png: 'image/png' };
export async function start(w = 1280, h = 720, room = 'yard', opt = {}) { // the game with its clock stopped, stood in a room; frames are made by H.step
  const srv = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': MT[f.split('.').pop()] || 'application/octet-stream' }); s.end(b); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: w, height: h }, ...opt }), errs = [];
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text(); if (!/GPU stall|swiftshader|willReadFrequently|GL Driver|AudioContext/i.test(t)) errs.push(t.slice(0, 500)); } }); p.on('pageerror', e => errs.push('PAGE ' + e.message + (e.stack || '').slice(0, 400)));
  await p.addInitScript(() => { try { localStorage.setItem('hlw-set', '{"adult":true,"seen":true}'); } catch { } if (!window.LIVE) window.requestAnimationFrame = () => 0; });
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForSelector('#start:visible', { timeout: 60000 }); await p.evaluate(() => { __hlw.frozen = true; });
  const go = async k => { await p.evaluate(async k => { const H = __hlw; await H.visit(k); H.size(); H.step(1, false); H.gel.x = H.gel.to = 0; H.gel.v = 0; }, k); }; if (room) await go(room); else await p.evaluate(() => { __hlw.size(); __hlw.step(1); });
  const shot = async f => { await p.evaluate(() => { __hlw.gel.x = __hlw.gel.to = 0; __hlw.step(1 / 60); }); await p.screenshot({ path: f, type: 'jpeg', quality: 90 }); };
  return { p, b, srv, errs, go, shot, close: async () => { await b.close(); srv.close(); } };
}

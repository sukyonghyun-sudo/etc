// ================================================================ ICONS — every item, skill, status and menu icon is painted here at load (no glyphs, no placeholder images)
const ICONS = {};
const icNoise = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const d = x.createImageData(128, 128); const r = rng(42); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return c; })();
function icCanvas(fn, sz = 128) { const c = document.createElement('canvas'); c.width = c.height = sz; const x = c.getContext('2d', { willReadFrequently: PERF });   /* painted by the processor: fetching each picture back from the graphics chip took 30 ms and more */
  x.scale(sz / 128, sz / 128); x.lineJoin = 'round'; x.lineCap = 'round'; fn(x); return c; }
const icon = (key, fn) => ICONS[key] || (ICONS[key] = icCanvas(fn).toDataURL());
const icLG = (x, x0, y0, x1, y1, st) => { const g = x.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const icRG = (x, cx, cy, r0, r1, st) => { const g = x.createRadialGradient(cx, cy, r0, cx, cy, r1); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
function icGrain(x, a = 0.12, mode = 'overlay') { x.save(); x.globalAlpha = a; x.globalCompositeOperation = mode; x.drawImage(icNoise, 0, 0); x.restore(); }
function icBg(x, inner, outer) { x.fillStyle = icRG(x, 64, 56, 4, 98, [[0, inner], [1, outer]]); x.fillRect(0, 0, 128, 128); icGrain(x, 0.22); }
function icVig(x, a = 0.8) { x.fillStyle = icRG(x, 64, 64, 34, 92, [[0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${a})`]]); x.fillRect(0, 0, 128, 128); }
function icGlow(x, col, blur, f) { x.save(); x.shadowColor = col; x.shadowBlur = blur; f(); x.restore(); }
function icInk(x, w = 3, a = 0.9) { x.lineWidth = w; x.strokeStyle = `rgba(0,0,0,${a})`; x.stroke(); }
const icMET = [['#d4cec4', '#7c766e', '#3d3a36', '#191715'], ['#dfe8f5', '#8b9ab3', '#3b475c', '#141a25'], ['#f2e4c2', '#a88d5f', '#4d3b22', '#18120a'], ['#cfc7c1', '#6a615c', '#2a2321', '#0d0a09']];
const icTRIM = ['#8f877c', '#9aa7bf', '#e0b766', '#e8a24a'];
const icGEM = ['#c9d2de', '#5d86ff', '#ffd04a', '#ff5e14'];
const icSteel = (x, x0, y0, x1, y1, m) => icLG(x, x0, y0, x1, y1, [[0, m[3]], [0.22, m[1]], [0.42, m[0]], [0.55, m[1]], [0.82, m[2]], [1, m[3]]]);
function icGem(x, cx, cy, r, col) {
  icGlow(x, col, 14, () => { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = icRG(x, cx - r * .3, cy - r * .35, r * .05, r * 1.15, [[0, '#fff'], [0.28, col], [1, '#000']]); x.fill(); });
  x.beginPath(); x.arc(cx, cy, r, 0, 7); icInk(x, 1.6, 0.85);
  x.beginPath(); x.moveTo(cx - r * .6, cy); x.lineTo(cx, cy - r * .6); x.lineTo(cx + r * .6, cy); x.lineTo(cx, cy + r * .6); x.closePath(); x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 1; x.stroke();
  x.beginPath(); x.arc(cx - r * .38, cy - r * .38, r * .22, 0, 7); x.fillStyle = 'rgba(255,255,255,.85)'; x.fill(); }
function icRivets(x, pts, m) { for (const [px, py] of pts) { x.beginPath(); x.arc(px, py, 2.4, 0, 7); x.fillStyle = icRG(x, px - .8, py - .8, .2, 3, [[0, m[0]], [1, m[3]]]); x.fill(); } }
function icShadow(x) { x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 9; x.shadowOffsetY = 4; }
function icEmber(x, f) { icGlow(x, '#ff6a10', 10, () => { x.strokeStyle = '#ffb060'; x.lineWidth = 1.6; f(); }); }

// ---------- items
function icSword(x, v, r) { const m = icMET[r]; x.save(); x.translate(60, 70); x.rotate(Math.PI / 4);
  const L = v === 2 ? 64 : 72, W = v === 2 ? 16 : v === 4 ? 18 : v === 3 ? 10 : 12, H = W / 2;
  const blade = () => { x.beginPath();
    if (v === 1) { x.moveTo(0, -L); for (let y = -L + 14; y <= 14; y += 4) x.lineTo(H + Math.sin(y * 0.42) * 2.6, y); for (let y = 14; y >= -L + 14; y -= 4) x.lineTo(-H - Math.sin(y * 0.42) * 2.6, y); }
    else if (v === 2) { x.moveTo(-H, -L); x.lineTo(H, -L + 5); x.lineTo(H, 14); x.lineTo(-H, 14); }
    else if (v === 4) { x.moveTo(-H, -L + 8); x.quadraticCurveTo(-H + 2, -L - 4, H + 6, -L + 12); x.quadraticCurveTo(H + 2, -L + 30, H, -L + 40); x.lineTo(H, 14); x.lineTo(-H, 14); }
    else { x.moveTo(0, -L); x.lineTo(H, -L + 18); x.lineTo(H, 14); x.lineTo(-H, 14); x.lineTo(-H, -L + 18); }
    x.closePath(); };
  x.save(); icShadow(x); blade(); x.fillStyle = icSteel(x, -H - 3, 0, H + 3, 0, m); x.fill(); x.restore(); blade(); icInk(x, 2.4);
  if (v !== 2 && v !== 4) { x.beginPath(); x.moveTo(0, -L + 20); x.lineTo(0, 10); x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 2.4; x.stroke(); x.beginPath(); x.moveTo(1.4, -L + 22); x.lineTo(1.4, 10); x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 1; x.stroke(); }
  if (v === 2) { x.beginPath(); x.arc(0, -L + 16, 3.5, 0, 7); x.fillStyle = '#050403'; x.fill(); }
  x.beginPath(); x.moveTo(-H + 1.2, -L + 20); x.lineTo(-H + 1.2, 12); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1; x.stroke();
  if (r === 3) icEmber(x, () => { for (let y = -L + 26; y < 6; y += 9) { x.beginPath(); x.moveTo(-2, y); x.lineTo(2, y + 3); x.lineTo(-1, y + 6); x.stroke(); } });
  const tm = r >= 2 ? icMET[2] : m; // guard
  x.save(); icShadow(x); x.beginPath(); if (v === 3) { x.moveTo(-24, 10); x.lineTo(0, 16); x.lineTo(24, 10); x.lineTo(24, 16); x.lineTo(0, 22); x.lineTo(-24, 16); } else x.roundRect(-23, 13, 46, 8, 3); x.closePath();
  x.fillStyle = icSteel(x, 0, 12, 0, 22, tm); x.fill(); x.restore(); x.beginPath(); if (v === 3) { x.moveTo(-24, 10); x.lineTo(0, 16); x.lineTo(24, 10); x.lineTo(24, 16); x.lineTo(0, 22); x.lineTo(-24, 16); x.closePath(); } else x.roundRect(-23, 13, 46, 8, 3); icInk(x, 2);
  if (v === 3) for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 26, 13, 4, 0, 7); x.fillStyle = icSteel(x, s * 26 - 4, 9, s * 26 + 4, 17, tm); x.fill(); icInk(x, 1.5); }
  x.beginPath(); x.roundRect(-4, 21, 8, 22, 2); x.fillStyle = icLG(x, -4, 0, 4, 0, [[0, '#1a0f08'], [0.5, '#5a3a22'], [1, '#140b06']]); x.fill(); icInk(x, 1.6);
  x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 1.2; for (let y = 24; y < 42; y += 4) { x.beginPath(); x.moveTo(-4, y); x.lineTo(4, y + 2.5); x.stroke(); }
  x.beginPath(); x.arc(0, 48, 6.5, 0, 7); x.fillStyle = icRG(x, -2, 46, 1, 8, [[0, tm[0]], [1, tm[3]]]); x.fill(); icInk(x, 1.8);
  if (r >= 1) icGem(x, 0, 17, 3.6, icGEM[r]); if (r >= 2) icGem(x, 0, 48, 3.2, icGEM[r]);
  x.restore(); }
function icHelm(x, v, r) { const m = icMET[r]; x.save(); x.translate(64, 68);
  if (v === 2) for (const s of [-1, 1]) { x.save(); icShadow(x); x.beginPath(); x.moveTo(s * 22, -22); x.bezierCurveTo(s * 40, -24, s * 52, -38, s * 50, -58); x.bezierCurveTo(s * 44, -44, s * 36, -34, s * 24, -10); x.closePath();
    x.fillStyle = icLG(x, s * 22, -10, s * 50, -58, [[0, '#6b5a45'], [0.5, '#d8c9a8'], [1, '#fff6e0']]); x.fill(); x.restore(); x.beginPath(); x.moveTo(s * 22, -22); x.bezierCurveTo(s * 40, -24, s * 52, -38, s * 50, -58); x.bezierCurveTo(s * 44, -44, s * 36, -34, s * 24, -10); x.closePath(); icInk(x, 2);
    x.strokeStyle = 'rgba(60,40,20,.6)'; x.lineWidth = 1; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(s * (28 + k * 5), -22 - k * 6); x.lineTo(s * (33 + k * 5), -16 - k * 7); x.stroke(); } }
  if (v === 3) { const g = icMET[2]; const crown = () => { x.beginPath(); x.moveTo(-36, 22); x.lineTo(-36, -2); const sp = [[-36, -2], [-30, -34], [-18, -6], [-9, -44], [0, -10], [9, -44], [18, -6], [30, -34], [36, -2]]; sp.forEach(([a, b]) => x.lineTo(a, b)); x.lineTo(36, 22); x.quadraticCurveTo(0, 30, -36, 22); x.closePath(); };
    x.save(); icShadow(x); crown(); x.fillStyle = icSteel(x, -36, 0, 36, 0, r === 3 ? icMET[3] : g); x.fill(); x.restore(); crown(); icInk(x, 2.4);
    x.beginPath(); x.moveTo(-36, 6); x.quadraticCurveTo(0, 14, 36, 6); x.strokeStyle = r === 3 ? '#e8a24a' : '#f6e2b0'; x.lineWidth = 2; x.stroke();
    for (const [a, b] of [[-30, -34], [-9, -44], [9, -44], [30, -34]]) icGem(x, a, b + 4, 3.2, icGEM[Math.max(1, r)]); icGem(x, 0, 14, 5, icGEM[Math.max(1, r)]); icGem(x, -22, 14, 3.4, icGEM[Math.max(1, r)]); icGem(x, 22, 14, 3.4, icGEM[Math.max(1, r)]);
    x.restore(); return; }
  const shell = () => { x.beginPath(); if (v === 1) { x.moveTo(-28, 32); x.lineTo(-29, -8); x.quadraticCurveTo(-27, -40, 0, -52); x.quadraticCurveTo(27, -40, 29, -8); x.lineTo(28, 32); x.quadraticCurveTo(0, 40, -28, 32); }
    else { x.moveTo(-30, 34); x.lineTo(-31, -14); x.quadraticCurveTo(-30, -42, 0, -44); x.quadraticCurveTo(30, -42, 31, -14); x.lineTo(30, 34); x.quadraticCurveTo(0, 42, -30, 34); } x.closePath(); };
  x.save(); icShadow(x); shell(); x.fillStyle = icSteel(x, -31, 0, 31, 0, m); x.fill(); x.restore(); shell(); icInk(x, 2.6);
  x.save(); shell(); x.clip(); x.fillStyle = icLG(x, 0, -44, 0, 40, [[0, 'rgba(255,255,255,.18)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.45)']]); x.fillRect(-40, -60, 80, 110); icGrain(x, 0.25); x.restore();
  if (v === 1) { x.beginPath(); x.moveTo(-22, -6); x.lineTo(22, -6); x.lineTo(7, 26); x.lineTo(-7, 26); x.closePath(); x.fillStyle = icSteel(x, -22, 0, 22, 0, m); x.fill(); icInk(x, 2);
    x.fillStyle = '#050403'; x.fillRect(-16, -3, 32, 4); for (let k = 0; k < 4; k++) x.fillRect(-6 + k * 4, 8, 2, 12); }
  else { x.beginPath(); x.moveTo(0, -44); x.lineTo(0, 36); x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 2; x.stroke();
    x.fillStyle = '#040303'; x.beginPath(); x.roundRect(-25, -10, 22, 6, 2); x.roundRect(3, -10, 22, 6, 2); x.fill();
    if (r === 3) icGlow(x, '#ff3a10', 12, () => { x.fillStyle = '#ff5a20'; x.fillRect(-20, -9, 10, 3); x.fillRect(10, -9, 10, 3); });
    x.fillStyle = 'rgba(0,0,0,.85)'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { x.beginPath(); x.arc(10 + i * 6, 10 + j * 6, 1.6, 0, 7); x.fill(); } }
  x.beginPath(); x.moveTo(-31, -18); x.quadraticCurveTo(0, -24, 31, -18); x.strokeStyle = icTRIM[r]; x.lineWidth = 3; x.stroke(); icRivets(x, [[-24, -20], [-12, -22], [12, -22], [24, -20]], m);
  if (r >= 1 && v !== 1) icGem(x, 0, -30, 4, icGEM[r]);
  x.restore(); }
function icChest(x, v, r) { const m = icMET[r]; x.save(); x.translate(64, 66);
  const body = () => { x.beginPath(); x.moveTo(-46, -26); x.quadraticCurveTo(-40, -40, -20, -40); x.quadraticCurveTo(0, -30, 20, -40); x.quadraticCurveTo(40, -40, 46, -26); x.lineTo(42, -4); x.quadraticCurveTo(31, -2, 30, 12); x.lineTo(29, 42); x.quadraticCurveTo(0, 50, -29, 42); x.lineTo(-30, 12); x.quadraticCurveTo(-31, -2, -42, -4); x.closePath(); };
  x.save(); icShadow(x); body(); x.fillStyle = icSteel(x, -46, 0, 46, 0, m); x.fill(); x.restore(); body(); icInk(x, 2.6);
  x.save(); body(); x.clip();
  if (v === 0) { x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 1.1; for (let y = -36; y < 48; y += 4) for (let xx = -48 + (y % 8 ? 2 : 0); xx < 48; xx += 4) { x.beginPath(); x.arc(xx, y, 2, 0, Math.PI); x.stroke(); } }
  if (v === 2) { x.strokeStyle = '#d9caa6'; x.lineWidth = 3; for (let k = 0; k < 5; k++) { const y = -18 + k * 9; x.beginPath(); x.moveTo(-3, y); x.quadraticCurveTo(-22, y - 2, -26, y + 6); x.moveTo(3, y); x.quadraticCurveTo(22, y - 2, 26, y + 6); x.stroke(); } x.fillStyle = '#e2d3b0'; x.fillRect(-3, -26, 6, 50); }
  if (v === 3) { x.fillStyle = icLG(x, -14, 0, 14, 0, [[0, '#3a0705'], [0.5, '#8e1a10'], [1, '#3a0705']]); x.fillRect(-13, -32, 26, 84); x.fillStyle = '#e0b766'; x.fillRect(-13, -32, 2, 84); x.fillRect(11, -32, 2, 84); }
  x.fillStyle = icLG(x, 0, -40, 0, 46, [[0, 'rgba(255,255,255,.16)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.5)']]); x.fillRect(-50, -50, 100, 100); icGrain(x, 0.25); x.restore();
  if (v !== 3 && v !== 2) { x.beginPath(); x.moveTo(0, -32); x.lineTo(0, 44); x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 2; x.stroke(); }
  for (const y of [22, 32]) { x.beginPath(); x.moveTo(-29, y); x.quadraticCurveTo(0, y + 8, 29, y); x.strokeStyle = 'rgba(0,0,0,.7)'; x.lineWidth = 2; x.stroke(); }
  for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 38, -26, 13, 10, s * 0.5, 0, 7); x.fillStyle = icSteel(x, s * 38 - 13, -26, s * 38 + 13, -26, m); x.fill(); icInk(x, 2); x.beginPath(); x.ellipse(s * 38, -26, 13, 10, s * 0.5, Math.PI * 1.1, Math.PI * 1.9); x.strokeStyle = icTRIM[r]; x.lineWidth = 2; x.stroke(); }
  x.beginPath(); x.moveTo(-20, -40); x.quadraticCurveTo(0, -30, 20, -40); x.strokeStyle = icTRIM[r]; x.lineWidth = 3; x.stroke();
  if (r >= 1) icGem(x, 0, -22, 5, icGEM[r]); if (r === 3) icEmber(x, () => { x.beginPath(); x.moveTo(-18, 4); x.lineTo(-8, 14); x.moveTo(18, 4); x.lineTo(8, 14); x.stroke(); });
  x.restore(); }
function icGloves(x, v, r) { const m = icMET[r]; x.save(); x.translate(64, 70); x.rotate(-0.12);
  const fing = [[-18, -30, 8], [-8, -40, 8], [2, -42, 8], [12, -36, 7]];
  for (const [fx, fy, w] of fing) { x.save(); icShadow(x); x.beginPath(); x.roundRect(fx, fy, w, 26, 3.5); x.fillStyle = icSteel(x, fx, 0, fx + w, 0, m); x.fill(); x.restore(); x.beginPath(); x.roundRect(fx, fy, w, 26, 3.5); icInk(x, 1.8);
    x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 1.2; for (let k = 1; k < 3; k++) { x.beginPath(); x.moveTo(fx, fy + k * 8); x.lineTo(fx + w, fy + k * 8 - 1); x.stroke(); }
    if (v === 2) { x.beginPath(); x.moveTo(fx + w / 2 - 2, fy + 2); x.lineTo(fx + w / 2, fy - 6); x.lineTo(fx + w / 2 + 2, fy + 2); x.fillStyle = '#e2d3b0'; x.fill(); icInk(x, 1); } }
  const hand = () => { x.beginPath(); x.moveTo(-22, -12); x.quadraticCurveTo(-2, -20, 22, -12); x.lineTo(24, 12); x.quadraticCurveTo(0, 18, -22, 12); x.closePath(); };
  x.save(); icShadow(x); hand(); x.fillStyle = icSteel(x, -22, 0, 24, 0, m); x.fill(); x.restore(); hand(); icInk(x, 2.2);
  x.beginPath(); x.ellipse(-26, 0, 8, 14, -0.5, 0, 7); x.fillStyle = icSteel(x, -34, 0, -18, 0, m); x.fill(); icInk(x, 1.8);
  const cuff = () => { x.beginPath(); x.moveTo(-22, 12); x.lineTo(24, 12); x.lineTo(30, 44); x.lineTo(-28, 44); x.closePath(); };
  x.save(); icShadow(x); cuff(); x.fillStyle = icSteel(x, -28, 0, 30, 0, m); x.fill(); x.restore(); cuff(); icInk(x, 2.2);
  x.beginPath(); x.moveTo(-24, 22); x.lineTo(26, 22); x.strokeStyle = icTRIM[r]; x.lineWidth = 2.4; x.stroke(); icRivets(x, [[-18, 32], [0, 33], [18, 32]], m);
  if (r >= 1) icGem(x, 1, -2, 4.2, icGEM[r]); x.restore(); }
function icBoots(x, v, r) { const m = icMET[r]; x.save(); x.translate(58, 64);
  const shin = () => { x.beginPath(); x.moveTo(-14, -46); x.quadraticCurveTo(0, -52, 14, -46); x.lineTo(13, 10); x.lineTo(-15, 10); x.closePath(); };
  x.save(); icShadow(x); shin(); x.fillStyle = icSteel(x, -15, 0, 14, 0, m); x.fill(); x.restore(); shin(); icInk(x, 2.2);
  x.beginPath(); x.ellipse(0, -30, 11, 9, 0, 0, 7); x.fillStyle = icSteel(x, -11, 0, 11, 0, m); x.fill(); icInk(x, 1.8); if (r >= 1) icGem(x, 0, -30, 3.6, icGEM[r]);
  const foot = () => { x.beginPath(); x.moveTo(-16, 6); x.lineTo(14, 6); x.quadraticCurveTo(30, 12, 44, 30); x.lineTo(40, 36); x.lineTo(-16, 36); x.closePath(); };
  x.save(); icShadow(x); foot(); x.fillStyle = icSteel(x, 0, 6, 0, 36, m); x.fill(); x.restore(); foot(); icInk(x, 2.2);
  x.strokeStyle = 'rgba(0,0,0,.65)'; x.lineWidth = 1.4; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(10 + k * 8, 8 + k * 6); x.lineTo(4 + k * 8, 36); x.stroke(); }
  x.beginPath(); x.moveTo(-16, 36); x.lineTo(40, 36); x.strokeStyle = '#120c08'; x.lineWidth = 4; x.stroke();
  x.beginPath(); x.moveTo(-14, -12); x.lineTo(13, -12); x.strokeStyle = icTRIM[r]; x.lineWidth = 2.4; x.stroke(); if (r === 3) icEmber(x, () => { x.beginPath(); x.moveTo(-6, -2); x.lineTo(6, -2); x.stroke(); });
  if (v === 1) { x.fillStyle = '#d9caa6'; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(-15, -40 + k * 14); x.lineTo(-24, -36 + k * 14); x.lineTo(-15, -33 + k * 14); x.fill(); } }
  x.restore(); }
function icRing(x, v, r) { const m = icMET[r]; x.save(); x.translate(64, 70);
  x.save(); icShadow(x); x.beginPath(); x.ellipse(0, 6, 32, 24, 0, 0, 7); x.lineWidth = 11; x.strokeStyle = icSteel(x, -36, 0, 36, 0, r >= 2 ? icMET[2] : m); x.stroke(); x.restore();
  x.beginPath(); x.ellipse(0, 6, 37.5, 29.5, 0, 0, 7); icInk(x, 1.8); x.beginPath(); x.ellipse(0, 6, 26.5, 18.5, 0, 0, 7); icInk(x, 1.8);
  x.beginPath(); x.ellipse(0, 6, 32, 24, 0, Math.PI * 1.1, Math.PI * 1.45); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.stroke();
  if (v === 2) { x.beginPath(); x.roundRect(-14, -34, 28, 22, 4); x.fillStyle = icSteel(x, -14, 0, 14, 0, icMET[2]); x.fill(); icInk(x, 2); x.strokeStyle = 'rgba(0,0,0,.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-6, -28); x.lineTo(6, -18); x.moveTo(6, -28); x.lineTo(-6, -18); x.stroke(); }
  else { for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 9, -16); x.lineTo(s * 12, -30); x.strokeStyle = icMET[2][1]; x.lineWidth = 3; x.stroke(); } icGem(x, 0, -24, v === 1 ? 9 : 11, icGEM[r]); }
  if (r === 3) icEmber(x, () => { x.beginPath(); x.ellipse(0, 6, 32, 24, 0, Math.PI * 0.15, Math.PI * 0.85); x.stroke(); });
  x.restore(); }
function icAmulet(x, v, r) { x.save(); x.translate(64, 60);
  for (let k = 0; k <= 24; k++) { const t = k / 24, px = (1 - t) * (1 - t) * -38 + 2 * (1 - t) * t * 0 + t * t * 38, py = (1 - t) * (1 - t) * -46 + 2 * (1 - t) * t * 40 + t * t * -46;
    x.beginPath(); x.ellipse(px, py, 3.2, 2.2, k % 2 ? 0.6 : -0.6, 0, 7); x.fillStyle = icRG(x, px - 1, py - 1, .2, 4, [[0, '#f4e2b8'], [1, '#3c2a14']]); x.fill(); }
  const fr = () => { x.beginPath(); if (v === 1) { x.moveTo(0, -2); x.lineTo(10, 10); x.lineTo(26, 14); x.lineTo(10, 20); x.lineTo(0, 46); x.lineTo(-10, 20); x.lineTo(-26, 14); x.lineTo(-10, 10); }
    else if (v === 2) x.roundRect(-16, 0, 32, 40, 6); else if (v === 3) x.arc(0, 22, 20, 0, 7); else { x.moveTo(0, -2); x.bezierCurveTo(22, 10, 22, 36, 0, 46); x.bezierCurveTo(-22, 36, -22, 10, 0, -2); } x.closePath(); };
  x.save(); icShadow(x); fr(); x.fillStyle = icSteel(x, -22, 0, 22, 0, icMET[r >= 2 ? 2 : r]); x.fill(); x.restore(); fr(); icInk(x, 2.2);
  if (v === 3) { x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 1.6; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; x.beginPath(); x.moveTo(Math.cos(a) * 14, 22 + Math.sin(a) * 14); x.lineTo(Math.cos(a) * 18, 22 + Math.sin(a) * 18); x.stroke(); } }
  icGem(x, 0, v === 1 ? 16 : 22, v === 2 ? 8 : 10, icGEM[r]); x.restore(); }
function icPotion(x, col = '#d0180c') { x.save(); x.translate(64, 66);
  x.save(); icShadow(x); x.beginPath(); x.arc(0, 12, 32, 0, 7); x.fillStyle = 'rgba(40,30,30,.55)'; x.fill(); x.restore();
  x.save(); x.beginPath(); x.arc(0, 12, 30, 0, 7); x.clip(); x.fillStyle = icLG(x, 0, -4, 0, 44, [[0, '#ff6a4a'], [0.35, col], [1, '#2a0101']]); x.beginPath(); x.moveTo(-34, 0); for (let k = -34; k <= 34; k += 4) x.lineTo(k, -2 + Math.sin(k * 0.3) * 2); x.lineTo(34, 50); x.lineTo(-34, 50); x.fill();
  x.fillStyle = 'rgba(255,180,150,.35)'; for (const [a, b, s] of [[-8, 20, 3], [6, 30, 2], [12, 12, 2.4], [-14, 32, 1.6]]) { x.beginPath(); x.arc(a, b, s, 0, 7); x.fill(); } x.restore();
  x.beginPath(); x.arc(0, 12, 30, 0, 7); x.strokeStyle = 'rgba(220,230,240,.55)'; x.lineWidth = 2.4; x.stroke(); icInk(x, 1, 0.6);
  x.fillStyle = icLG(x, -8, 0, 8, 0, [[0, 'rgba(160,170,180,.4)'], [0.5, 'rgba(230,240,250,.6)'], [1, 'rgba(160,170,180,.4)']]); x.fillRect(-8, -36, 16, 22); x.strokeStyle = 'rgba(0,0,0,.7)'; x.lineWidth = 1.5; x.strokeRect(-8, -36, 16, 22);
  x.beginPath(); x.roundRect(-11, -46, 22, 12, 3); x.fillStyle = icLG(x, -11, 0, 11, 0, [[0, '#3a2410'], [0.5, '#9a6a3a'], [1, '#3a2410']]); x.fill(); icInk(x, 1.8);
  x.beginPath(); x.ellipse(-12, 2, 5, 11, 0.5, 0, 7); x.fillStyle = 'rgba(255,255,255,.55)'; x.fill(); x.restore(); }
function icGold(x) { x.save(); x.translate(64, 74); const coins = [[-22, 14], [0, 18], [22, 14], [-12, 4], [12, 4], [0, -6], [-26, 0], [26, -2], [-6, -16], [10, -14]];
  for (const [cx, cy] of coins) { x.save(); icShadow(x); x.beginPath(); x.ellipse(cx, cy, 14, 7, 0, 0, 7); x.fillStyle = '#5a3c08'; x.fill(); x.restore(); x.beginPath(); x.ellipse(cx, cy - 2, 14, 7, 0, 0, 7); x.fillStyle = icRG(x, cx - 4, cy - 5, 1, 16, [[0, '#fff3b8'], [0.4, '#e7b545'], [1, '#7a4e0c']]); x.fill(); icInk(x, 1.4); x.beginPath(); x.ellipse(cx, cy - 2, 8, 3.6, 0, 0, 7); x.strokeStyle = 'rgba(120,70,10,.7)'; x.lineWidth = 1.2; x.stroke(); }
  x.restore(); }
// maces (v 5-8) and scythes (v 9-11), drawn like the swords: diagonal, haft in dark wood with leather bands, metal by rarity
function icHaft(x, y0, y1, w = 7) { x.beginPath(); x.roundRect(-w / 2, y0, w, y1 - y0, 2); x.fillStyle = icLG(x, -w / 2, 0, w / 2, 0, [[0, '#1a0f08'], [0.5, '#5a3a22'], [1, '#140b06']]); x.fill(); icInk(x, 1.6);
  x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 1.2; for (let y = y1 - 22; y < y1 - 2; y += 4) { x.beginPath(); x.moveTo(-w / 2, y); x.lineTo(w / 2, y + 2.5); x.stroke(); } }
function icMace(x, v, r) { const m = icMET[r]; x.save(); x.translate(58, 64); x.rotate(Math.PI / 4); icHaft(x, -18, 50, 10);
  x.beginPath(); x.arc(0, 53, 7, 0, 7); x.fillStyle = icRG(x, -2, 51, 1, 9, [[0, m[0]], [1, m[3]]]); x.fill(); icInk(x, 1.6);
  const head = () => { x.beginPath(); const n = v === 7 ? 10 : 7, R0 = v === 7 ? 15 : 12, R1 = v === 7 ? 27 : 25; for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2) * Math.PI * 2, rr = i % 2 ? R0 : R1; x.lineTo(Math.sin(t) * rr * (v === 6 ? 0.8 : 1), -34 + Math.cos(t) * rr); } x.closePath(); };
  x.save(); icShadow(x); head(); x.fillStyle = icSteel(x, -20, 0, 20, 0, m); x.fill(); x.restore(); head(); icInk(x, 2.2);
  x.beginPath(); x.moveTo(-4, -56); x.lineTo(0, v === 8 ? -72 : -66); x.lineTo(4, -56); x.closePath(); x.fillStyle = icSteel(x, -3, 0, 3, 0, m); x.fill(); icInk(x, 1.4);
  x.beginPath(); x.roundRect(-8, -16, 16, 7, 2); x.fillStyle = icSteel(x, 0, -16, 0, -9, m); x.fill(); icInk(x, 1.4);
  if (r === 3) icEmber(x, () => { x.beginPath(); x.arc(0, -34, 7, 0, 7); x.stroke(); }); x.restore(); }
function icScythe(x, v, r) { const m = icMET[r]; x.save(); x.translate(70, 68); x.rotate(Math.PI / 4); icHaft(x, -44, 46, 8);
  x.beginPath(); x.roundRect(4, 2, 12, 5, 2); x.fillStyle = icLG(x, 0, 0, 12, 0, [[0, '#2a1a10'], [1, '#5a3a22']]); x.fill(); icInk(x, 1.2);   // the side grip
  const L = v === 10 ? 60 : v === 11 ? 48 : 54; const blade = () => { x.beginPath(); x.moveTo(4, -46); x.quadraticCurveTo(-L * 0.55, -64, -L, -26); x.quadraticCurveTo(-L * 0.5, -46, 4, -34); x.closePath(); };
  x.save(); icShadow(x); blade(); x.fillStyle = icSteel(x, -L, -50, 0, -40, m); x.fill(); x.restore(); blade(); icInk(x, 2);
  x.beginPath(); x.moveTo(-L + 4, -28); x.quadraticCurveTo(-L * 0.5, -44, 0, -35); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1; x.stroke();
  x.beginPath(); x.roundRect(-6, -48, 12, 14, 2); x.fillStyle = icSteel(x, 0, -48, 0, -34, m); x.fill(); icInk(x, 1.4);
  if (r === 3) icEmber(x, () => { x.beginPath(); x.moveTo(-L + 6, -28); x.quadraticCurveTo(-L * 0.5, -44, -2, -36); x.stroke(); }); x.restore(); }
// 12-23 dual blades: two arming swords crossed (the sword icon, smaller, once as drawn and once mirrored)
function icDual(x, v, r) { for (const s of [1, -1]) { x.save(); x.translate(60, 62); x.scale(0.8 * s, 0.8); x.translate(-52, -58); icSword(x, 0, r); x.restore(); } }
const ITEM_DRAW = { weapon: (x, v, r) => v >= 16 ? icMace(x, v, r) : v >= 12 ? icDual(x, v, r) : v >= 9 ? icScythe(x, v, r) : v >= 5 ? icMace(x, v, r) : icSword(x, v, r), helm: icHelm, chest: icChest, gloves: icGloves, boots: icBoots, ring: icRing, amulet: icAmulet };
// 12-26 (K113, user DM 18:43 "realistic icons for the bag's items"): the pictures are photographs of the items' own models (things.js, lit and taken by game/tools/bake_icons.cjs), one sheet for all of them:
// a cell for every kind and rarity in this order, then the flask and the two heaps of gold. Until the sheet has come, or if it does not, the painted ones above serve. ?iconold: the painted ones
const ICN_SUIT = !/[?&](nosuit|namedold)/.test(location.search);
const ICN_N = { weapon: ICN_SUIT ? 32 : 26, ...(ICN_SUIT ? { helm: 10, chest: 10, gloves: 10, boots: 10 } : { helm: 6, chest: 6, gloves: 5, boots: 5 }), ring: 4, amulet: 4 }, ICN = { S: 144, C: 16, ok: false, img: null, at: {}, n: 0 }; for (const k in ICN_N) { ICN.at[k] = ICN.n; ICN.n += ICN_N[k] * 4; }
if (!/[?&]iconold/.test(location.search)) { const im = ICN.img = new Image(); im.onload = () => { ICN.ok = true; for (const k in ICONS) if (/^(it-|slot-|potion-i|gold-i)/.test(k)) delete ICONS[k]; try { icnFresh(); } catch (e) { /* the bag is not built yet: it takes the new ones by itself */ } }; im.src = `assets/ui/items${/[?&]namedold/.test(location.search) ? 4 : ICN_SUIT ? 7 : 5}.webp`; }
const icnCut = (key, n, old) => { if (!ICN.ok) return icon(key, old); if (ICONS[key]) return ICONS[key]; const S = ICN.S, c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').drawImage(ICN.img, n % ICN.C * S, Math.floor(n / ICN.C) * S, S, S, 0, 0, S, S); return ICONS[key] = c.toDataURL(); };
const itemIcon = it => { const f = x => ITEM_DRAW[it.base](x, it.v, it.rar), k = `it-${it.base}-${it.v}-${it.rar}`; return it.v < ICN_N[it.base] ? icnCut(k, ICN.at[it.base] + it.v * 4 + it.rar, f) : icon(k, f); };
const potionIcon = () => icnCut('potion-i', ICN.n, x => icPotion(x)); const goldIcon = () => icnCut('gold-i', ICN.n + 2, icGold);
const slotIcon = s => { const b = s.replace(/\d/, ''); return icnCut('slot-' + s, ICN.at[b] + (b === 'chest' ? 4 : 0), x => { x.globalAlpha = 0.9; ITEM_DRAW[b](x, 0, 0); }); };
function icnFresh() { for (const c of document.querySelectorAll('#doll .cell.es .sl')) c.style.backgroundImage = `url(${slotIcon(c.parentElement.dataset.s)})`; uiDirty.inv = true; }

// ---------- skills / passives / menu / status
function icSkull(x, glowCol = '#ff2a10') { const sk = () => { x.beginPath(); x.moveTo(-30, 0); x.bezierCurveTo(-32, -44, 32, -44, 30, 0); x.quadraticCurveTo(30, 14, 20, 18); x.lineTo(18, 34); x.lineTo(-18, 34); x.lineTo(-20, 18); x.quadraticCurveTo(-30, 14, -30, 0); x.closePath(); };
  icGlow(x, glowCol, 22, () => { sk(); x.fillStyle = '#d8ccb0'; x.fill(); }); sk(); x.fillStyle = icLG(x, 0, -36, 0, 34, [[0, '#f4ead2'], [1, '#8a7a5a']]); x.fill(); icInk(x, 2.4);
  x.fillStyle = '#100404'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 12, 2, 9, 10, s * 0.3, 0, 7); x.fill(); } icGlow(x, '#ff3010', 10, () => { x.fillStyle = '#ff4a20'; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 12, 3, 2.6, 0, 7); x.fill(); } });
  x.fillStyle = '#100404'; x.beginPath(); x.moveTo(0, 12); x.lineTo(-4, 20); x.lineTo(4, 20); x.closePath(); x.fill(); x.strokeStyle = '#100404'; x.lineWidth = 2; for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(k * 6, 26); x.lineTo(k * 6, 34); x.stroke(); } }
function icDrop(x) { const dr = () => { x.beginPath(); x.moveTo(0, -42); x.bezierCurveTo(10, -22, 30, -4, 30, 14); x.bezierCurveTo(30, 34, 14, 42, 0, 42); x.bezierCurveTo(-14, 42, -30, 34, -30, 14); x.bezierCurveTo(-30, -4, -10, -22, 0, -42); x.closePath(); };
  icGlow(x, '#ff1a10', 24, () => { dr(); x.fillStyle = '#a00c06'; x.fill(); }); dr(); x.fillStyle = icRG(x, -8, 6, 2, 44, [[0, '#ff6a50'], [0.4, '#b80e08'], [1, '#2a0101']]); x.fill(); icInk(x, 2.2); x.beginPath(); x.ellipse(-12, 8, 5, 12, 0.3, 0, 7); x.fillStyle = 'rgba(255,220,210,.55)'; x.fill(); }
function icStrokeGlow(x, col, w, blur, path) { icGlow(x, col, blur, () => { path(); x.strokeStyle = col; x.lineWidth = w; x.stroke(); }); path(); x.strokeStyle = '#fff'; x.lineWidth = w * 0.35; x.stroke(); }
const SKILL_ICON = {
  strike: x => { icBg(x, '#5a2a14', '#0b0505'); icGlow(x, '#ffb060', 18, () => { x.beginPath(); x.arc(46, 82, 58, -1.35, 0.25); x.strokeStyle = 'rgba(255,190,110,.9)'; x.lineWidth = 9; x.stroke(); });
    x.beginPath(); x.arc(46, 82, 58, -1.35, 0.25); x.strokeStyle = '#fff6dc'; x.lineWidth = 2.5; x.stroke(); x.save(); x.translate(-4, 2); icSword(x, 0, 2); x.restore(); icVig(x); },
  dash: x => { icBg(x, '#2a2a2e', '#060607'); for (let k = 0; k < 4; k++) icStrokeGlow(x, '#c4c8d0', 6 - k, 14, () => { x.beginPath(); x.moveTo(16, 36 + k * 18); x.quadraticCurveTo(58, 30 + k * 18, 92, 44 + k * 12); });
    icGlow(x, '#cfe6ff', 16, () => { x.beginPath(); x.moveTo(84, 40); x.lineTo(112, 64); x.lineTo(84, 88); x.lineTo(92, 64); x.closePath(); x.fillStyle = '#e8f3ff'; x.fill(); }); icVig(x); },
  judge: x => { icBg(x, '#4a1c08', '#080302');
    const pil = () => { x.beginPath(); x.moveTo(46, 120); x.bezierCurveTo(36, 84, 54, 62, 50, 12); x.bezierCurveTo(60, 38, 70, 30, 78, 6); x.bezierCurveTo(76, 48, 94, 84, 82, 120); x.closePath(); };
    icGlow(x, '#ff7a2a', 26, () => { pil(); x.fillStyle = '#b83a14'; x.fill(); }); pil(); x.fillStyle = icLG(x, 64, 120, 64, 8, [[0, '#fff0c4'], [0.4, '#ffaa48'], [1, 'rgba(150,28,8,.25)']]); x.fill();
    x.fillStyle = '#140806'; x.fillRect(61, 20, 6, 78); x.fillRect(47, 36, 34, 6); x.beginPath(); x.moveTo(61, 98); x.lineTo(64, 106); x.lineTo(67, 98); x.fill(); icVig(x); },
  whirl: x => { icBg(x, '#5c2d0c', '#0c0603'); x.save(); x.translate(64, 66); for (let k = 0; k < 3; k++) { x.rotate(Math.PI * 2 / 3); icGlow(x, '#ffaa40', 18, () => { x.beginPath(); x.arc(0, 0, 40, -0.2, 1.4); x.strokeStyle = 'rgba(255,170,64,.85)'; x.lineWidth = 10; x.stroke(); });
    x.beginPath(); x.arc(0, 0, 40, -0.2, 1.4); x.strokeStyle = '#fff1d0'; x.lineWidth = 2.4; x.stroke(); x.beginPath(); x.arc(0, 0, 24, 0.3, 1.9); x.strokeStyle = 'rgba(255,200,120,.6)'; x.lineWidth = 4; x.stroke(); }
    x.beginPath(); x.arc(0, 0, 10, 0, 7); x.fillStyle = icRG(x, 0, 0, 1, 12, [[0, '#ffe2a0'], [1, 'rgba(255,140,40,0)']]); x.fill(); x.restore(); icVig(x); },
  leap: x => { icBg(x, '#4a1508', '#090302'); x.save(); x.translate(64, 96); x.beginPath(); x.ellipse(0, 0, 46, 14, 0, 0, 7); x.fillStyle = icRG(x, 0, 0, 2, 46, [[0, '#ffcf70'], [0.3, '#ff6a10'], [1, 'rgba(60,10,0,0)']]); x.fill();
    icGlow(x, '#ff7a20', 10, () => { x.strokeStyle = '#ffb060'; x.lineWidth = 2.4; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28; x.beginPath(); x.moveTo(Math.cos(a) * 8, Math.sin(a) * 3); x.lineTo(Math.cos(a) * 30, Math.sin(a) * 10); x.lineTo(Math.cos(a + .2) * 46, Math.sin(a + .2) * 15); x.stroke(); } });
    x.fillStyle = 'rgba(40,24,14,.9)'; for (let k = 0; k < 8; k++) { x.beginPath(); x.arc(-40 + k * 11, -8 - (k % 3) * 8, 3 + k % 2, 0, 7); x.fill(); } x.restore();
    x.save(); x.translate(64, 38); x.scale(0.78, 0.78); x.rotate(Math.PI * 0.75); x.translate(-60, -70); icSword(x, 2, 3); x.restore(); icVig(x); },
  potion: x => { icBg(x, '#3a0a08', '#070202'); x.save(); x.translate(4, 0); icPotion(x); x.restore(); icVig(x, 0.6); },
  trance: x => { icBg(x, '#4a0c10', '#080203'); x.save(); x.translate(64, 64); for (const s of [-1, 1]) { x.save(); x.scale(s, 1); x.translate(-64, -64); x.translate(6, 0); icSword(x, 3, 1); x.restore(); } x.restore();
    icGlow(x, '#ff3020', 20, () => { x.beginPath(); x.arc(64, 64, 46, 0, 7); x.strokeStyle = 'rgba(255,60,40,.5)'; x.lineWidth = 3; x.stroke(); }); icVig(x); },
  exec: x => { icBg(x, '#3a1010', '#060202'); x.save(); x.translate(64, 62); icSkull(x); x.restore(); icVig(x); },
  font: x => { icBg(x, '#122a5a', '#03050c'); x.save(); x.translate(64, 64); icStrokeGlow(x, '#6fa0ff', 3.5, 16, () => { x.beginPath(); x.arc(0, 0, 40, 0, 7); }); icStrokeGlow(x, '#6fa0ff', 2.5, 12, () => { x.beginPath(); x.arc(0, 0, 28, 0, 7); });
    icStrokeGlow(x, '#9fc0ff', 2.6, 14, () => { x.beginPath(); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 4 / 5; k ? x.lineTo(Math.cos(a) * 28, Math.sin(a) * 28) : x.moveTo(Math.cos(a) * 28, Math.sin(a) * 28); } x.closePath(); });
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28; icStrokeGlow(x, '#6fa0ff', 2, 8, () => { x.beginPath(); x.moveTo(Math.cos(a) * 32, Math.sin(a) * 32); x.lineTo(Math.cos(a + .12) * 36, Math.sin(a + .12) * 36); }); } x.restore(); icVig(x); },
  storm2: x => { icBg(x, '#3e1606', '#070201'); for (const [cx, h, w] of [[34, 66, 14], [64, 98, 18], [94, 66, 14]]) { const p = () => { x.beginPath(); x.moveTo(cx - w / 2, 118); x.quadraticCurveTo(cx - w, 118 - h * 0.5, cx, 118 - h); x.quadraticCurveTo(cx + w, 118 - h * 0.5, cx + w / 2, 118); x.closePath(); };
    icGlow(x, '#ff7030', 16, () => { p(); x.fillStyle = '#a8340f'; x.fill(); }); p(); x.fillStyle = icLG(x, cx, 118, cx, 118 - h, [[0, '#ffe6b0'], [0.5, '#ff9a40'], [1, 'rgba(150,30,10,.3)']]); x.fill(); } icVig(x); },
  oath: x => { icBg(x, '#3c0606', '#060101'); x.save(); x.translate(64, 66); icDrop(x); x.restore(); icVig(x); },
  iron: x => { icBg(x, '#3a3226', '#080706'); x.save(); x.translate(64, 64); const sh = () => { x.beginPath(); x.moveTo(-34, -40); x.lineTo(34, -40); x.lineTo(34, 0); x.quadraticCurveTo(32, 30, 0, 46); x.quadraticCurveTo(-32, 30, -34, 0); x.closePath(); };
    x.save(); icShadow(x); sh(); x.fillStyle = icSteel(x, -34, 0, 34, 0, icMET[0]); x.fill(); x.restore(); sh(); icInk(x, 2.6); x.beginPath(); x.moveTo(0, -40); x.lineTo(0, 46); x.moveTo(-34, -12); x.lineTo(34, -12); x.strokeStyle = icTRIM[2]; x.lineWidth = 4; x.stroke();
    icRivets(x, [[-28, -34], [28, -34], [-26, 8], [26, 8], [0, 36]], icMET[2]); x.restore(); icVig(x); },
  quake2: x => { icBg(x, '#3a1c0a', '#070302'); x.save(); x.translate(64, 64); x.fillStyle = '#2a1d14'; x.beginPath(); x.moveTo(-50, -10); x.lineTo(50, -18); x.lineTo(54, 30); x.lineTo(-54, 34); x.closePath(); x.fill();
    icGlow(x, '#ff6a10', 16, () => { x.strokeStyle = '#ffa040'; x.lineWidth = 3; x.beginPath(); x.moveTo(-40, 0); x.lineTo(-14, 10); x.lineTo(-4, -2); x.lineTo(16, 16); x.lineTo(40, 6); x.moveTo(-4, -2); x.lineTo(2, -16); x.moveTo(16, 16); x.lineTo(14, 30); x.stroke(); });
    x.fillStyle = 'rgba(120,90,60,.9)'; for (let k = 0; k < 7; k++) { x.beginPath(); x.arc(-30 + k * 10, -26 - (k % 3) * 7, 3, 0, 7); x.fill(); } x.restore(); icVig(x); },
  vigil: x => { icBg(x, '#2e2614', '#060503'); x.save(); x.translate(64, 64); const g = icMET[2];
    for (const y of [-40, 40]) { x.beginPath(); x.roundRect(-30, y - 5, 60, 10, 3); x.fillStyle = icSteel(x, -30, 0, 30, 0, g); x.fill(); icInk(x, 2); }
    const glass = () => { x.beginPath(); x.moveTo(-22, -35); x.lineTo(22, -35); x.quadraticCurveTo(22, -8, 4, 0); x.quadraticCurveTo(22, 8, 22, 35); x.lineTo(-22, 35); x.quadraticCurveTo(-22, 8, -4, 0); x.quadraticCurveTo(-22, -8, -22, -35); x.closePath(); };
    glass(); x.fillStyle = 'rgba(180,200,220,.12)'; x.fill(); x.strokeStyle = 'rgba(230,240,255,.6)'; x.lineWidth = 2; x.stroke();
    icGlow(x, '#ffc060', 12, () => { x.fillStyle = '#f0c070'; x.beginPath(); x.moveTo(-14, -26); x.lineTo(14, -26); x.lineTo(2, -4); x.lineTo(-2, -4); x.fill(); x.beginPath(); x.moveTo(-18, 34); x.quadraticCurveTo(0, 14, 18, 34); x.fill(); x.fillRect(-1, -4, 2, 30); });
    for (const s of [-1, 1]) { x.fillStyle = icSteel(x, s * 28 - 3, 0, s * 28 + 3, 0, g); x.fillRect(s * 28 - 3, -36, 6, 72); } x.restore(); icVig(x); },
  // status
  chill: x => { icBg(x, '#3a0a0a', '#060101'); x.save(); x.translate(64, 64); icStrokeGlow(x, '#b8261a', 4, 12, () => { x.beginPath(); x.arc(0, 0, 38, 0, 7); for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * 2.0944; x.moveTo(Math.cos(a) * 38, Math.sin(a) * 38); x.lineTo(Math.cos(a + 2.0944) * 38, Math.sin(a + 2.0944) * 38); } x.moveTo(0, -14); x.lineTo(0, 14); x.moveTo(-8, -4); x.lineTo(8, -4); }); x.restore(); icVig(x, 0.6); },
  buried: x => { icBg(x, '#241c14', '#050403'); x.save(); x.translate(64, 64); icGlow(x, '#7a6248', 10, () => { x.fillStyle = '#c9b89a'; x.fillRect(-9, -44, 18, 50); x.beginPath(); x.ellipse(0, 8, 13, 9, 0, 0, 7); x.fill(); });   // a leg sunk in a heap of grave earth
    x.fillStyle = icLG(x, 0, 6, 0, 44, [[0, '#6a5238'], [1, '#22190f']]); x.beginPath(); x.moveTo(-46, 44); x.quadraticCurveTo(-30, 4, -8, 10); x.quadraticCurveTo(0, 0, 10, 8); x.quadraticCurveTo(32, 2, 46, 44); x.closePath(); x.fill();
    x.fillStyle = '#4a3826'; for (const [a, b, r] of [[-24, 26, 5], [18, 22, 4], [2, 34, 6], [-8, 18, 3]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } x.restore(); icVig(x, 0.6); },
  daze: x => { icBg(x, '#1c2026', '#040506'); x.save(); x.translate(64, 64); icGlow(x, '#9aa4b4', 12, () => { x.strokeStyle = '#d6dce6'; x.lineCap = 'round'; for (const [r, w, a] of [[14, 7, 1], [28, 6, 0.8], [42, 5, 0.55]]) { x.globalAlpha = a; x.lineWidth = w; x.beginPath(); x.arc(-18, 0, r, -0.75, 0.75); x.stroke(); x.beginPath(); x.arc(18, 0, r, Math.PI - 0.75, Math.PI + 0.75); x.stroke(); } x.globalAlpha = 1; });   // sound waves pressing in from both sides
    x.fillStyle = '#e8ecf2'; x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fill(); x.restore(); icVig(x, 0.6); },
  bile: x => { icBg(x, '#262a0a', '#050601'); x.save(); x.translate(64, 68); x.scale(0.8, 0.8); icGlow(x, '#7a8a24', 14, () => { x.beginPath(); x.moveTo(0, -42); x.bezierCurveTo(10, -22, 30, -4, 30, 14); x.bezierCurveTo(30, 34, 14, 42, 0, 42); x.bezierCurveTo(-14, 42, -30, 34, -30, 14); x.bezierCurveTo(-30, -4, -10, -22, 0, -42); x.closePath(); x.fillStyle = icLG(x, 0, -40, 0, 42, [[0, '#9aa040'], [0.6, '#4a5210'], [1, '#1c2006']]); x.fill(); });
    x.fillStyle = 'rgba(210,220,140,.5)'; for (const [a, b, r] of [[-10, 8, 5], [8, 22, 3.5], [-4, 28, 2.5]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } x.restore(); icVig(x, 0.6); },
  vow: x => { icBg(x, '#26221d', '#060505'); x.save(); x.translate(64, 66);   // a gravestone with a cross cut into it, still wet
    x.beginPath(); x.moveTo(-34, 46); x.lineTo(-36, -14); x.quadraticCurveTo(-34, -46, 0, -48); x.quadraticCurveTo(34, -46, 35, -12); x.lineTo(33, 46); x.closePath(); x.fillStyle = icLG(x, -30, -48, 30, 46, [[0, '#b3a994'], [0.5, '#7b7264'], [1, '#38332b']]); x.fill(); x.lineWidth = 3; x.strokeStyle = '#0b0907'; x.stroke(); x.clip();
    x.lineCap = 'round'; x.strokeStyle = 'rgba(20,14,9,.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-36, 12); x.lineTo(-20, 18); x.lineTo(-24, 34); x.moveTo(36, -24); x.lineTo(24, -16); x.lineTo(27, 0); x.stroke();
    icGlow(x, '#7a140c', 8, () => { x.strokeStyle = '#6e130b'; x.lineWidth = 9; x.beginPath(); x.moveTo(0, -30); x.lineTo(0, 30); x.moveTo(-17, -12); x.lineTo(17, -12); x.stroke(); }); x.strokeStyle = '#2a0704'; x.lineWidth = 4; x.beginPath(); x.moveTo(-1, -30); x.lineTo(-1, 29); x.moveTo(-17, -13); x.lineTo(16, -13); x.stroke();
    x.strokeStyle = '#8a1a10'; x.lineWidth = 3; x.beginPath(); x.moveTo(2, 28); x.lineTo(2, 44); x.moveTo(-13, -10); x.lineTo(-13, 4); x.stroke(); x.restore(); icVig(x, 0.6); },
  rime: x => { icBg(x, '#16222c', '#04070a'); x.save(); x.translate(64, 64); icGlow(x, '#6f93aa', 12, () => { for (const [a, l, w] of [[-0.5, 30, 9], [0, 46, 13], [0.46, 34, 10], [-0.95, 19, 7], [0.92, 21, 7]]) { x.save(); x.translate(0, 38); x.rotate(a); x.beginPath(); x.moveTo(-w, 0); x.lineTo(-w * 0.8, -l * 0.95); x.lineTo(0, -l * 1.65); x.lineTo(w * 0.9, -l * 0.8); x.lineTo(w, 0); x.closePath(); x.fillStyle = icLG(x, -w, 0, w, 0, [[0, '#c9dbe6'], [0.45, '#8eabbd'], [0.5, '#4d6878'], [1, '#22323d']]); x.fill(); x.restore(); } });
    x.fillStyle = icLG(x, 0, 26, 0, 48, [[0, '#7f98a6'], [1, '#141d24']]); x.beginPath(); x.ellipse(0, 42, 44, 13, 0, 0, 7); x.fill(); x.restore(); icVig(x, 0.6); },   // frozen splinters
  wax: x => { icBg(x, '#2a1a0a', '#060301'); x.save(); x.translate(64, 68); x.scale(0.8, 0.8); icGlow(x, '#c07828', 14, () => { x.beginPath(); x.moveTo(0, -42); x.bezierCurveTo(10, -22, 30, -4, 30, 14); x.bezierCurveTo(30, 34, 14, 42, 0, 42); x.bezierCurveTo(-14, 42, -30, 34, -30, 14); x.bezierCurveTo(-30, -4, -10, -22, 0, -42); x.closePath(); x.fillStyle = icLG(x, 0, -40, 0, 42, [[0, '#e6d2a0'], [0.6, '#a88a56'], [1, '#4a3216']]); x.fill(); });
    x.fillStyle = 'rgba(255,240,205,.55)'; for (const [a, b, r] of [[-10, 8, 5], [8, 22, 3.5], [-4, 28, 2.5]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } x.restore(); icVig(x, 0.6); },
  lust: x => { icBg(x, '#4a0606', '#070101'); for (let k = 0; k < 3; k++) icStrokeGlow(x, '#ff6040', 3, 10, () => { x.beginPath(); x.moveTo(14, 44 + k * 18); x.lineTo(40, 44 + k * 18); }); x.save(); x.translate(72, 66); x.scale(0.85, 0.85); icDrop(x); x.restore(); icVig(x, 0.6); },
  regen: x => { icBg(x, '#3c0808', '#070202'); icGlow(x, '#ff4a30', 18, () => { x.fillStyle = '#ff8a6a'; x.fillRect(54, 26, 20, 76); x.fillRect(26, 54, 76, 20); }); x.fillStyle = '#fff0e6'; x.fillRect(58, 30, 12, 68); x.fillRect(30, 58, 68, 12); icVig(x, 0.6); },
  bless: x => { icBg(x, '#4a3a12', '#090703'); x.save(); x.translate(0, 8); icHelm(x, 3, 2); x.restore(); icGlow(x, '#ffd070', 20, () => { x.beginPath(); x.ellipse(64, 34, 34, 8, 0, 0, 7); x.strokeStyle = 'rgba(255,220,120,.9)'; x.lineWidth = 3; x.stroke(); }); icVig(x, 0.6); },
  // menu
  'm-char': x => { icBg(x, '#2a2016', '#060504'); x.save(); x.translate(0, 4); x.scale(1, 1); icHelm(x, 0, 2); x.restore(); icVig(x, 0.5); },
  'm-inv': x => { icBg(x, '#2a2016', '#060504'); x.save(); x.translate(64, 70); const bag = () => { x.beginPath(); x.moveTo(-34, -14); x.quadraticCurveTo(-40, 36, -26, 40); x.lineTo(26, 40); x.quadraticCurveTo(40, 36, 34, -14); x.closePath(); };
    x.save(); icShadow(x); bag(); x.fillStyle = icLG(x, -34, 0, 34, 0, [[0, '#2a170a'], [0.45, '#8a5a30'], [1, '#2a170a']]); x.fill(); x.restore(); bag(); icInk(x, 2.4);
    x.beginPath(); x.moveTo(-36, -14); x.quadraticCurveTo(0, -34, 36, -14); x.lineTo(30, 6); x.quadraticCurveTo(0, -6, -30, 6); x.closePath(); x.fillStyle = icLG(x, 0, -30, 0, 6, [[0, '#a87244'], [1, '#4a2a12']]); x.fill(); icInk(x, 2.2);
    x.beginPath(); x.arc(0, -30, 14, Math.PI, 0); x.strokeStyle = '#3a220e'; x.lineWidth = 4; x.stroke(); x.beginPath(); x.roundRect(-6, -2, 12, 12, 2); x.fillStyle = icSteel(x, -6, 0, 6, 0, icMET[2]); x.fill(); icInk(x, 1.6); x.restore(); icVig(x, 0.5); },
  'm-skill': x => { icBg(x, '#2a2016', '#060504'); x.save(); x.translate(64, 64); icGlow(x, '#ffc060', 18, () => { x.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28 - Math.PI / 2, r = k % 2 ? 14 : 44; k ? x.lineTo(Math.cos(a) * r, Math.sin(a) * r) : x.moveTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fillStyle = icLG(x, 0, -44, 0, 44, [[0, '#fff1c8'], [1, '#a77c45']]); x.fill(); });
    x.beginPath(); x.arc(0, 0, 30, 0, 7); x.strokeStyle = 'rgba(240,200,130,.7)'; x.lineWidth = 2; x.stroke(); x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fillStyle = '#2a1a08'; x.fill(); x.restore(); icVig(x, 0.5); },
  'm-quest': x => { icBg(x, '#2a2016', '#060504'); x.save(); x.translate(64, 64); x.rotate(-0.35); x.fillStyle = icLG(x, 0, -30, 0, 30, [[0, '#e8d6ac'], [1, '#a68a5a']]); x.fillRect(-28, -30, 56, 60); x.strokeStyle = 'rgba(0,0,0,.8)'; x.lineWidth = 2; x.strokeRect(-28, -30, 56, 60);
    x.strokeStyle = 'rgba(70,40,20,.75)'; x.lineWidth = 2; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(-20, -18 + k * 10); x.lineTo(18 - (k % 2) * 10, -18 + k * 10); x.stroke(); }
    for (const y of [-32, 32]) { x.beginPath(); x.roundRect(-34, y - 6, 68, 12, 6); x.fillStyle = icLG(x, 0, y - 6, 0, y + 6, [[0, '#c9a974'], [0.5, '#f1e0b8'], [1, '#7a5e36']]); x.fill(); icInk(x, 2); }
    icGlow(x, '#ff2a10', 8, () => { x.beginPath(); x.arc(14, 20, 7, 0, 7); x.fillStyle = '#9a120a'; x.fill(); }); x.restore(); icVig(x, 0.5); },
  'm-map': x => { icBg(x, '#2a2016', '#060504'); x.save(); x.translate(64, 64); x.beginPath(); x.arc(0, 0, 40, 0, 7); x.strokeStyle = icTRIM[2]; x.lineWidth = 3; x.stroke(); x.beginPath(); x.arc(0, 0, 33, 0, 7); x.strokeStyle = 'rgba(200,160,100,.4)'; x.lineWidth = 1.5; x.stroke();
    for (let k = 0; k < 4; k++) { x.save(); x.rotate(k * Math.PI / 2); x.beginPath(); x.moveTo(0, -44); x.lineTo(8, -8); x.lineTo(0, 0); x.lineTo(-8, -8); x.closePath(); x.fillStyle = k === 0 ? '#c9361f' : '#e8d6ac'; x.fill(); icInk(x, 1.6); x.restore(); }
    x.save(); x.rotate(Math.PI / 4); for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, -26); x.lineTo(5, -5); x.lineTo(-5, -5); x.closePath(); x.fillStyle = '#a68a5a'; x.fill(); } x.restore(); x.restore(); icVig(x, 0.5); },
  // camera view: an eye (close view / high view)
  'm-view': x => { icBg(x, '#2a2016', '#060504'); x.save(); x.translate(64, 64); x.beginPath(); x.moveTo(-46, 0); x.quadraticCurveTo(0, -42, 46, 0); x.quadraticCurveTo(0, 42, -46, 0); x.closePath(); x.fillStyle = icLG(x, 0, -30, 0, 30, [[0, '#f6e2b0'], [1, '#8a6332']]); x.fill(); icInk(x, 2.2);
    x.beginPath(); x.arc(0, 0, 19, 0, 7); x.fillStyle = '#1a1009'; x.fill(); x.beginPath(); x.arc(0, 0, 19, 0, 7); x.strokeStyle = 'rgba(0,0,0,.85)'; x.lineWidth = 2; x.stroke(); x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fillStyle = '#c9361f'; x.fill(); x.beginPath(); x.arc(-6, -7, 4, 0, 7); x.fillStyle = 'rgba(255,240,210,.85)'; x.fill();
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 50, -30); x.lineTo(s * 50, -46); x.lineTo(s * 34, -46); x.moveTo(s * 50, 30); x.lineTo(s * 50, 46); x.lineTo(s * 34, 46); x.strokeStyle = '#e0b766'; x.lineWidth = 4; x.stroke(); } x.restore(); icVig(x, 0.5); },
  // settings: a cogwheel
  'm-set': x => { icBg(x, '#2a2016', '#060504'); x.save(); x.translate(64, 64); const cog = () => { x.beginPath(); for (let i = 0; i < 8; i++) for (const [a, r] of [[-0.24, 31], [-0.15, 44], [0.15, 44], [0.24, 31]]) { const t = i / 8 * Math.PI * 2 + a; x.lineTo(Math.cos(t) * r, Math.sin(t) * r); } x.closePath(); x.moveTo(13, 0); x.arc(0, 0, 13, 0, Math.PI * 2, true); };
    x.save(); icShadow(x); cog(); x.fillStyle = icLG(x, 0, -44, 0, 44, [[0, '#f6e2b0'], [0.55, '#a77c45'], [1, '#5a3c1c']]); x.fill('evenodd'); x.restore(); cog(); icInk(x, 2.2); x.beginPath(); x.arc(0, 0, 22, 0, 7); x.strokeStyle = 'rgba(60,36,14,.7)'; x.lineWidth = 2.4; x.stroke(); x.restore(); icVig(x, 0.5); },
  'm-menu': x => { icBg(x, '#2a2016', '#060504'); x.save(); x.translate(64, 64); for (const y of [-22, 0, 22]) { x.beginPath(); x.roundRect(-30, y - 5, 60, 10, 4); x.fillStyle = icLG(x, 0, y - 5, 0, y + 5, [[0, '#f6e2b0'], [1, '#8a6332']]); x.fill(); icInk(x, 1.8);
    for (const s of [-1, 1]) { x.save(); x.translate(s * 38, y); x.rotate(Math.PI / 4); x.fillStyle = '#e0b766'; x.fillRect(-4, -4, 8, 8); x.restore(); } } x.restore(); icVig(x, 0.5); },
  'boss-em': x => { x.save(); x.translate(64, 70); x.scale(0.9, 0.9); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 20, -16); x.bezierCurveTo(s * 50, -20, s * 56, -44, s * 44, -60); x.bezierCurveTo(s * 40, -40, s * 30, -32, s * 22, -2); x.closePath(); x.fillStyle = icLG(x, s * 20, 0, s * 50, -60, [[0, '#3a0a04'], [1, '#e8c69a']]); x.fill(); icInk(x, 2); }
    icSkull(x); x.restore(); },
};
// Stained-glass skill tree pictures (UI style E, 12-12 22:20, Magnific): the skill tree shows these; other places keep the drawn icons.
const GLASS = new Set(['strike', 'judge', 'whirl', 'leap', 'trance', 'exec', 'font', 'storm2', 'oath', 'iron', 'quake2', 'vigil']);
function treeIcon(k) { return GLASS.has(k) || /_(s\d|atk)$/.test(k) ? `assets/ui/gl_${k}.webp` : skillIcon(k); }
// 12-28 (K148, user: the menu's pictures are too flat for this game): painted ones (Magnific) in place of the drawn. ?mnold
const MENUPIC = Q.has('mnold') ? new Set() : new Set(['m-char', 'm-inv', 'm-skill', 'm-quest', 'm-map', 'm-set', 'm-view', 'm-menu']);
function skillIcon(k) { if (MENUPIC.has(k)) return `assets/ui/mn_${k.slice(2)}.webp`; if (/_(s\d|atk)$/.test(k)) return `assets/ui/sk_${k}.webp`; return icon('sk-' + k, x => (SKILL_ICON[k] || SKILL_ICON.strike)(x)); }

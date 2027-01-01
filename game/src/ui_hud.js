// ================================================================ HUD
const UI2 = !Q.has('uiold'); document.body.classList.toggle('ui2', UI2); let BIG = 1;   // 12-24 UI pass (ui.css, last block); ?uiold = as before. BIG: how much windows, menus and labels grow with the screen (1080p: 1.16)
const ordinal = n => (['첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두'][n - 1] || n) + ' 번째';
const NOTALK = Q.has('talk73');   // 12-28 (user 13:29): the Stone King can be spoken to in a fight too; the game stands still while his window is open. ?talk73: the rule below
//   // 12-25 (K73): no 'talk to the Stone King' over a fight (the gamepad already kept to this: no foe within 7 m)
const NPC_POS = V3(-12.5, 0, -3), NPC_STAND = V3(-11, 0, -3); let NPCCAM = V3(-9.8, 2.7, -3), NPCLOOK = V3(-12.5, 2.35, -3);
// the Stone King's rune circle + spirit light (permanent, added before shader warm-up)
const runeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128); x.strokeStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 8;
  for (const [r, w] of [[118, 3], [104, 1.5], [70, 2]]) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }
  x.lineWidth = 2; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.28; x.save(); x.rotate(a); x.beginPath(); x.moveTo(0, -108); x.lineTo(k % 3 ? 4 : -4, -98); x.lineTo(0, -92); if (k % 2) { x.moveTo(-3, -100); x.lineTo(3, -100); } x.stroke(); x.restore(); }
  x.beginPath(); for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + k * Math.PI * 6 / 7; k ? x.lineTo(Math.cos(a) * 70, Math.sin(a) * 70) : x.moveTo(Math.cos(a) * 70, Math.sin(a) * 70); } x.closePath(); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
// 12-29 (K176): the circle at the Stone King's feet was a flat neon disc that turned over the snow. The same seal is now cut into the floor: dark worn grooves that catch the light, a few embers left in the bottom, and it does not turn. ?runeold: as before
const RUNECUT = !Q.has('runeold');
const runeCut = () => { const N = 512, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }, c = mk(), x = c.getContext('2d'), rn = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7717); x.translate(N / 2, N / 2); x.strokeStyle = '#fff'; x.lineCap = 'round';
  // hand-cut lines: every stroke is made of short pieces of uneven depth, some gone
  const cut = (P, w) => { for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / 9)); for (let k = 0; k < n; k++) { const u = k / n, v = (k + 1.08) / n; x.globalAlpha = 0.62 + rn() * 0.38; x.lineWidth = w * (0.75 + rn() * 0.5); x.beginPath(); x.moveTo(ax + (bx - ax) * u + (rn() - 0.5), ay + (by - ay) * u + (rn() - 0.5)); x.lineTo(ax + (bx - ax) * v, ay + (by - ay) * v); x.stroke(); } } };
  const ring = (R, w) => cut(Array.from({ length: 73 }, (_, k) => [Math.cos(k / 72 * 6.2832) * R, Math.sin(k / 72 * 6.2832) * R]), w); ring(236, 7); ring(206, 4); ring(140, 5);
  for (let k = 0; k < 24; k++) { const a = k / 24 * 6.2832, C = Math.cos(a), S = Math.sin(a), at = (u, v) => [u * C - v * S, u * S + v * C]; cut([at(0, -228), at(k % 3 ? 8 : -8, -218), at(0, -212)], 4); if (k % 2) cut([at(-7, -222), at(7, -222)], 3); }
  cut(Array.from({ length: 8 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI * 6 / 7; return [Math.cos(a) * 140, Math.sin(a) * 140]; }), 6);
  // worn away and filled with dirt in patches
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 70; i++) { const a = rn() * 6.2832, R = 70 + rn() * 180, q = 10 + rn() * 34, g = x.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.translate(Math.cos(a) * R, Math.sin(a) * R); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(-q, -q, q * 2, q * 2); x.restore(); }
  const H = x.getImageData(0, 0, N, N).data, h = (i, j) => H[(Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))) * 4 + 3] / 255, soft = (i, j) => (h(i, j) * 2 + h(i - 1, j) + h(i + 1, j) + h(i, j - 1) + h(i, j + 1)) / 6;
  const M = mk(), E = mk(), B = mk(), im = M.getContext('2d').createImageData(N, N), ie = E.getContext('2d').createImageData(N, N), ib = B.getContext('2d').createImageData(N, N), heat = Array.from({ length: 15 }, () => { const a = rn() * 6.2832, R = [236, 140, 206][Math.floor(rn() * 3)]; return [N / 2 + Math.cos(a) * R, N / 2 + Math.sin(a) * R, 26 + rn() * 34]; });
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = (j * N + i) * 4, d = soft(i, j), dx = (soft(i + 2, j) - soft(i - 2, j)), dy = (soft(i, j + 2) - soft(i, j - 2)), rim = Math.min(1, Math.hypot(dx, dy) * 1.6); im.data[o] = 58 * (1 - d) + 10; im.data[o + 1] = 54 * (1 - d) + 8; im.data[o + 2] = 50 * (1 - d) + 7; im.data[o + 3] = Math.min(255, (d * 0.86 + rim * 0.4) * 255);
    ib.data[o] = 128 + dx * 118; ib.data[o + 1] = 128 - dy * 118; ib.data[o + 2] = 215; ib.data[o + 3] = 255; let q = 0; for (const [X, Y, R] of heat) q = Math.max(q, 1 - Math.hypot(i - X, j - Y) / R); const e = d > 0.55 ? Math.max(0, q) * (d - 0.55) / 0.45 : 0; ie.data[o] = 255 * e; ie.data[o + 1] = 92 * e; ie.data[o + 2] = 22 * e; ie.data[o + 3] = 255; }
  M.getContext('2d').putImageData(im, 0, 0); E.getContext('2d').putImageData(ie, 0, 0); B.getContext('2d').putImageData(ib, 0, 0); const tx = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  return new THREE.MeshStandardMaterial({ map: tx(M, 1), normalMap: tx(B), normalScale: new THREE.Vector2(1.4, 1.4), emissiveMap: tx(E, 1), emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 1, roughness: 0.92, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); };
const runeM = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2), RUNECUT ? runeCut() : new THREE.MeshBasicMaterial({ map: runeTex, color: new THREE.Color(1.0, 0.5, 0.2), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
runeM.position.set(NPC_STAND.x - 0.3, 0.03, NPC_STAND.z); scene.add(runeM);
const npcLight = new THREE.PointLight(0xffa860, 5, 8, 1.8); npcLight.position.set(-10.6, 4.4, -3.6); scene.add(npcLight);

const H = { hpf: $('#ghp .f'), hpg: $('#ghp .g'), mpf: $('#gmp .f'), mpg: $('#gmp .g'), vit: $('#vit'), ghv: $('#ghv'), gmv: $('#gmv'), lvl: $('#lvl span'), xp: $('#xp i'), xpt: $('#xpt'), potc: $('#potc'), pot: $('#pot'), buffs: $('#buffs'), qt: $('#qt'), feed: $('#feed'), toast: $('#toast'),
  prompt: $('#prompt'), ptx: $('#ptx'), zw: $('#zw'), mm: $('#mmc'), bf: $('#bf'), bg: $('#bg'), bv: $('#bv'), wl: $('#wl'), spd: $('#spd') };
document.body.classList.toggle('pfold', Q.has('promptold'));   // K168
const actEls = [...document.querySelectorAll('#ab .sk[data-a]')];
const slotEls = Object.fromEntries(['s1', 's2', 's3'].map(k => { const s = $('.sk.' + k); return [k, { s, cd: s.querySelector('.cd'), ct: s.querySelector('.ct'), mc: s.querySelector('.mc'), was: 0 }]; }));
const potCdEl = H.pot.querySelector('.cd');
const dashEl = $('.sk.dash'), dashCd = dashEl.querySelector('.cd'), dashPips = [...dashEl.querySelectorAll('.rp i')];   // roll charges (P3)
const ghost = { hp: 1, mp: 1, hpT: 0, mpT: 0 };
// vitals are plain bars: the fill follows the value, a pale ghost bar lags behind sudden losses. DOM writes happen only when the text or width changes.
const setW = (el, f) => { const s = (clamp(f, 0, 1) * 100).toFixed(1) + '%'; if (el._w !== s) { el._w = s; el.style.width = s; } };
const setT = (el, s) => { if (el._t !== s) { el._t = s; el.textContent = s; } };

// feed + toast
const hudBoxes = { t: 0, r: [] };
function hudBoxRead() { const tn = performance.now(); if (tn - hudBoxes.t > 500) { hudBoxes.t = tn; hudBoxes.r = [...document.querySelectorAll('#vit, #ab .sk, #ab .pslot, #mic, #qt, #mm, #feed, #stick, #boss')].map(e => e.getBoundingClientRect()).filter(r => r.width > 0); } }
// 12-29 (K163): names of elites and damage numbers ran on under his own bars, the marks of what ails him, the wave line and the buttons, and neither could be read (worst on a phone held sideways). Near such a box they go out. ?hudlap: as before
document.body.classList.toggle('feedl', !Q.has('feedmid'));   // K164
const HUDCLR = !Q.has('hudlap'), hudQ = { t: -1e9, r: [] };
function hudRead() { const tn = performance.now(); if (tn - hudQ.t < 400) return; hudQ.t = tn; hudQ.r = [...document.querySelectorAll('#vit, #buffs > *, #mm .zone, #qt > *, #mic .mb, #ab .sk, #ab .pslot')].map(e => e.getBoundingClientRect()).filter(q => q.width > 0 && q.height > 0); }
const hudLap = (l, t, rr, b) => { let m = 0; for (const q of hudQ.r) { const d = Math.min(rr - q.left, q.right - l, b - q.top, q.bottom - t); if (d > m) m = d; } return m; };   // how deep a label lies in one of them
/* 01-01 (K279): the lines that say what a foe does and what to do against it stood bare on the ground, and on blood, fire or a pale grave they could not be read (the red ones least of all). Each has a soft dark ground of its own now, and no colour of theirs is darker than can be read on it. ?feedbare: as before */
const FEEDBK = !Q.has('feedbare'); document.body.classList.toggle('feedbk', FEEDBK);
const WORDBK = !Q.has('wordbare'); document.body.classList.toggle('wordbk', WORDBK);   /* K280: the same under the other words of the fight (end of ui.css) */
const feedCol = c => { if (!FEEDBK || !/^#[0-9a-f]{6}$/i.test(c)) return c; let v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const b = [246, 234, 212], l = q => { const f = q.map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; }; for (let i = 0; i < 12 && l(v) < .47; i++) v = v.map((x, k) => x + (b[k] - x) * .1); return `rgb(${v.map(Math.round).join()})`; };
function feed(html, col = '#e6d6b3') { const d = mkEl('div', 'fl', html); d.style.color = feedCol(col); H.feed.appendChild(d); while (H.feed.children.length > (IS_TOUCH && innerHeight > innerWidth ? 3 : 4)) H.feed.firstChild.remove(); feedLife(d); return d; }
const feedLife = d => { clearTimeout(d._t); d._t = setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 650); }, 4200); };
// 12-13 (user 01:53): gold picked up in a row adds into one line instead of one line per pile
let goldL = null;
function feedGold(a) { if (goldL?.isConnected && !goldL.classList.contains('out')) { goldL._a += a; goldL.innerHTML = `<span class="coin"></span>골드 +${fmt(goldL._a)}`; H.feed.appendChild(goldL); feedLife(goldL); return; } goldL = feed(`<span class="coin"></span>골드 +${fmt(a)}`, '#f0d38b'); goldL._a = a; }
const toastQ = []; let toastBusy = false;
function toast(h, p, rw) { toastQ.push([h, p, rw]); if (toastBusy) return; if (IS_TOUCH) { toastBusy = true; setTimeout(nextToast, 30); } else nextToast(); }   // (the talk that finishes a quest opens its window just after this call)
const toastWait = () => document.body.classList.contains('cine') || IS_TOUCH && !Q.has('toastold') && (openP.has('dlg') || openP.has('shop'));   // 12-25: on a phone it lay over what the Stone King says and over his wares
function nextToast() { if (toastQ.length && toastWait()) { toastBusy = true; setTimeout(nextToast, 300); return; }   // not over a boss's entrance
  const t = toastQ.shift(); if (!t) { toastBusy = false; document.body.classList.remove('toasting'); return; } toastBusy = true; document.body.classList.add('toasting'); const d = mkEl('div', 'ts', `<div class="rays"></div><h3>${t[0]}</h3><p>${t[1]}</p>${t[2] ? `<div class="rw">${t[2]}</div>` : ''}`); const slim = () => !(IS_TOUCH && Q.has('toastold')) && started && player.st !== 'dead' && enemies.some(e => e.alive && e.pos.distanceTo(player.pos) < 15), cp = slim(); d.classList.toggle('cp', cp); H.toast.classList.toggle('cp', cp);
  if (!cp && !Q.has('slimold')) { const iv = setInterval(() => { if (!d.isConnected || d.classList.contains('out')) { clearInterval(iv); return; } if (slim()) { clearInterval(iv); d.classList.add('cp', 'sl'); H.toast.classList.add('cp'); } }, 200); }   // K74: a wave that comes while the big card is up makes it slim too   // in a fight: one slim line under the boss's bar, off the enemies
  H.toast.innerHTML = ''; H.toast.appendChild(d);
  setTimeout(() => { if (toastWait()) { toastQ.unshift(t); d.remove(); nextToast(); return; } d.classList.add('out'); setTimeout(() => { d.remove(); nextToast(); }, 600); }, 2900); }

// K189: a level gained in the middle of a fight does not write across it: the level in the corner flares and a small line stands under it; the skill button keeps its mark
const lvQuiet = () => !Q.has('lvtoastold') && started && player.st !== 'dead' && enemies.some(e => e.alive && e.pos.distanceTo(player.pos) < 15);
let lvEl = null, lvTo = 0, lvDirty = false, lvY = null, lvN = 0;
// K211: its place was chosen once, when the level came: buffs that arrived later, and on a phone held sideways their seconds, lay on it. While it stands it keeps clear of what is really there: above it all on a PC, below it all on a phone. ?lvlapold: as before
// K215: and of the boss's name and bar, which on a phone held upright stand just under it. ?lvbossold: as before
function lvPlace() { lvDirty = false; if (!lvEl || !lvEl.classList.contains('on') || Q.has('lvlapold')) return; const v = H.vit.getBoundingClientRect(), k = v.width / (H.vit.offsetWidth || 1) || 1, l = lvEl.getBoundingClientRect(), h = lvEl.offsetHeight * k, down = IS_TOUCH; let y = down ? Math.max(v.bottom + 4, lvY ?? 0) : Math.min(v.top - 6, lvY ?? 1e9);   /* once moved it does not come back: it would hop */
  const R = [...document.querySelectorAll('#buffs > *, #buffs b, #ghp, #gmp, #xp, #zw, #hint.on' + (Q.has('lvbossold') ? '' : ', #boss .n, #boss .hpv, #boss .bar, #toast.cp .ts > *'))].map(e => e.getBoundingClientRect()).filter(q => q.width > 0 && q.height > 0 && q.right > l.left - 4 && q.left < l.right + 4).sort((a, b) => down ? a.top - b.top : b.bottom - a.bottom);
  for (const q of R) if (down ? q.top < y + h && q.bottom + 4 > y : q.bottom > y - h && q.top - 6 < y) y = down ? q.bottom + 4 : q.top - 6; lvY = y;
  if (down) { lvEl.style.top = ((y - v.top) / k).toFixed(1) + 'px'; lvEl.style.bottom = 'auto'; } else { lvEl.style.bottom = ((v.bottom - y) / k).toFixed(1) + 'px'; lvEl.style.top = 'auto'; } }
function lvMark() { const L = H.lvl.closest('.lvl') || H.lvl.parentElement; clearTimeout(lvTo); L.classList.remove('up'); void L.offsetWidth; L.classList.add('up');
  if (!lvEl) { lvEl = mkEl('div', 'lvup'); $('#vit').appendChild(lvEl); } lvEl.innerHTML = `<b>레벨 ${PS.level}</b> 스킬 포인트 ${PS.pts}`; lvEl.classList.remove('on'); lvEl.classList.toggle('hi', BUFFS.length > 0); lvEl.style.top = lvEl.style.bottom = ''; lvY = null; lvDirty = true; void lvEl.offsetWidth; lvEl.classList.add('on');
  lvTo = setTimeout(() => { L.classList.remove('up'); lvEl.classList.remove('on'); }, 4200); }

// buffs
function renderBuffs() { H.buffs.innerHTML = ''; for (const b of BUFFS) { const d = mkEl('div', 'bf' + (BUFF_DEF[b.k].debuff ? ' debuff' : ''), '<i></i><b></b>'); d.style.backgroundImage = `url(${skillIcon(b.k)})`; d.dataset.buff = b.k; b.el = d; H.buffs.appendChild(d); } lvDirty = true; vowMark(); }
// quest tracker
// In place of the quest tracker the screen carries the CC BY credit (the user's request, for gameplay video); the quests are still in the quest log (L).
const CRED_LINE = 'sanyaork, Fikso, everlasting17th, DJMaesen, dark_igorek, Mr.Prizz, Purple.Point, Muru, Calviking073, Kigha, Sousinho, That\'s Cool Jack, Magicmix, halkiridze, Tiia Tuulia, wolfgar74, denj666, looksfeels, Abimael Gonzalez, TheoClarke, Pigcraft, Aparicio Silva 3D, dabori, thegraphicsgeek, James Curtis, DivyeSh PanchAl';
function renderTracker() { H.qt.innerHTML = ''; return; /* the credit sits in its own box (#cbox, bottom right) */ let n = 0; for (const Q of QUESTS) { const s = qState(Q.id); if (s.st !== 'active' || n >= 3) continue; n++;
  const d = mkEl('div', 'qq', `<h4>${Q.n}</h4>` + Q.obj.map((o, i) => `<div class="qo${s.p[i] >= o.need ? ' done' : ''}">${o.t}${o.need > 1 ? `<span class="num">${s.p[i]}/${o.need}</span>` : ''}</div>`).join('')); H.qt.appendChild(d); } }

// minimap
const mmx = H.mm.getContext('2d'); let mmT = 0;
function drawMinimap() { const x = mmx, W = 320, C = W / 2, S = C / 26; const pp = player.pos; const w2m = (wx, wz) => [C + (wx - pp.x) * S, C + (wz - pp.z) * S];
  x.clearRect(0, 0, W, W); x.fillStyle = '#090a0b'; x.fillRect(0, 0, W, W);
  const [ax, az] = w2m(0, 0); x.beginPath(); x.arc(ax, az, ARENA * S, 0, 7); x.fillStyle = '#17181a'; x.fill(); x.strokeStyle = 'rgba(146,124,86,.6)'; x.lineWidth = 1.5; x.stroke();
  x.fillStyle = '#0d0e0f'; for (const t of trees) { const [tx, tz] = w2m(t.x, t.z); if (Math.abs(tx - C) < C + 6 && Math.abs(tz - C) < C + 6) { x.beginPath(); x.arc(tx, tz, 5 * t.s + 2, 0, 7); x.fill(); } }
  x.fillStyle = '#2b2c30'; for (const s of solids) { const [sx, sz] = w2m(s.x, s.z); const r = Math.max(1.5, s.r * S * 0.62); x.fillRect(sx - r, sz - r, r * 2, r * 2); }
  x.fillStyle = '#c9a55a'; for (const f of fires) { const [fx, fz] = w2m(f.x, f.z); x.fillRect(fx - 2, fz - 2, 4, 4); }
  { const [mx, mz] = w2m(MON.x, MON.z); x.save(); x.translate(mx, mz); x.rotate(Math.PI / 4); x.strokeStyle = '#d8d0c2'; x.lineWidth = 2; x.strokeRect(-5, -5, 10, 10); x.restore(); }
  { const [nx, nz] = w2m(NPC_POS.x, NPC_POS.z); x.strokeStyle = '#a9b6cb'; x.lineWidth = 2; x.strokeRect(nx - 6, nz - 6, 12, 12); x.fillStyle = '#a9b6cb'; x.fillRect(nx - 2, nz - 2, 4, 4); }
  for (const L of LOOT) { if (L.kind !== 'item') continue; const [lx, lz] = w2m(L.pos.x, L.pos.z); x.save(); x.translate(lx, lz); x.rotate(Math.PI / 4); x.fillStyle = RAR[L.item.rar].c; x.fillRect(-3.5, -3.5, 7, 7); x.restore(); }
  for (const e of enemies) { if (!e.alive) continue; const [ex, ez] = w2m(e.pos.x, e.pos.z); if (e.boss) { x.save(); x.translate(ex, ez); x.rotate(Math.PI / 4); x.fillStyle = '#a8261a'; x.fillRect(-8, -8, 16, 16); x.strokeStyle = '#d8d0c2'; x.lineWidth = 2; x.strokeRect(-8, -8, 16, 16); x.restore(); continue; }
    const r = e.elite ? 5 : 3.4; x.fillStyle = e.kind === 'apostate' ? '#cfc6b4' : '#b3261a'; x.fillRect(ex - r, ez - r, r * 2, r * 2); if (e.elite) { x.strokeStyle = '#c9a55a'; x.lineWidth = 2; x.strokeRect(ex - r, ez - r, r * 2, r * 2); } }
  const a = player.root.rotation.y; x.save(); x.translate(C, C); x.rotate(-a + Math.PI); x.beginPath(); x.moveTo(0, -12); x.lineTo(7.5, 9); x.lineTo(0, 4.5); x.lineTo(-7.5, 9); x.closePath(); x.fillStyle = '#efe6d6'; x.fill(); x.strokeStyle = '#000'; x.lineWidth = 1.5; x.stroke(); x.restore();
  // darkened rim and an engraved line that follows the chamfered frame
  x.fillStyle = icRG(x, C, C, C * 0.72, C * 1.3, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.72)']]); x.fillRect(0, 0, W, W);
  const k = IS_TOUCH ? 37 : 24, i = 9, q = k * 0.59; x.beginPath(); x.moveTo(i + q, i); x.lineTo(W - i - q, i); x.lineTo(W - i, i + q); x.lineTo(W - i, W - i - q); x.lineTo(W - i - q, W - i); x.lineTo(i + q, W - i); x.lineTo(i, W - i - q); x.lineTo(i, i + q); x.closePath();
  x.strokeStyle = 'rgba(0,0,0,.8)'; x.lineWidth = 2; x.stroke(); }

// world-space labels: enemy bars + loot names
const ebPool = new Map(); const tmpV = V3();
function toScreen(p, y) { tmpV.copy(p); tmpV.y += y; tmpV.project(camera); return [(tmpV.x + 1) / 2 * VW, (1 - tmpV.y) / 2 * VH, tmpV.z < 1 && Math.abs(tmpV.x) < 1.1 && Math.abs(tmpV.y) < 1.1]; }
// where the damage numbers stand on the screen: a number that would rise into the boss's name and bar stops under it (one that belongs far above it fades), and the bar of a foe steps back while a number lies on it
const NUMBAR = !Q.has('numbarold'), _ncR = []; let bossBox = null, bossBoxT = -1e9, tstBox = null, tstT = -1e9;   // tstBox: the slim line of news in a fight (a new level); numbers and bars go faint under it
// 12-29 (K162): one sweep through a pack put up a dozen numbers as big as a head and the fight went on behind them. The numbers over the foes share one fiftieth of the picture: past that all of them get smaller (not under what can be read),
// and then the least of them go first, for good. The big ones and what he himself takes always stay. ?numbusy: as before
const NUMCALM = !Q.has('numbusy'), _ncL = [], _ncP = [], ncS = { k: 1, n: 0, a: 0 };
/* K262 (12-31): a number over a foe that stands nearer to the eye than the hero was drawn up to twice as large as one of the same weight beside him, so the least blow at the bottom of the picture shouted loudest. How large a number
   is says how hard the blow was, nothing else: none is drawn larger than it would be where the hero stands. ?numnear: as before */
const NUMEVEN = !Q.has('numnear');
function numCalm(dt, F) { _ncL.length = 0; let A = 0; const mv = camera.matrixWorldInverse, hz = -tmpV.copy(player.pos).setY(2.7).applyMatrix4(mv).z; for (const s of DNL) { if (!s.parent || !s.visible || s.userData.own) continue; const D = s.userData, dz = -tmpV.copy(s.position).applyMatrix4(mv).z, m = F / dz * (D.nr = NUMEVEN && hz > 1 && dz > 0 ? Math.min(1, dz / hz) : 1); if (!(m > 0) || s.material.opacity < 0.05) continue; D.hp = D.dn[1] * m; D.ar = D.dn[0] * D.hp * m; if (!D.out) A += D.ar * s.material.opacity; _ncL.push(s); }
  const B = 0.02 * VW * VH, w = NUMCALM ? clamp(Math.sqrt(B / Math.max(A, 1)), 0.62, 1) : 1; ncS.k += (w - ncS.k) * (1 - Math.exp(-dt * (w < ncS.k ? 16 : 3))); let c = 0; ncS.n = ncS.a = 0; if (NUMCALM) _ncL.sort((a, b) => b.userData.dn[1] - a.userData.dn[1] || b.userData.dn[0] - a.userData.dn[0]);
  for (const s of _ncL) { const D = s.userData, k = D.k = Math.max(ncS.k, Math.min(1, (IS_TOUCH ? 17 : 19) / D.hp)); if (NUMCALM) { if (!D.out && (c += D.ar * k * k * s.material.opacity) > B * 1.1 && c > D.ar) D.out = true; if (D.out) D.nf = Math.max(0, (D.nf ?? (D.nf0 ? 1 : 0)) - dt * 7); D.nf0 = true; if (s.scale.y !== D.ls) D.s0 = s.scale.y; s.scale.set(D.s0 * 2 * k * D.nr, D.s0 * k * D.nr, 1); D.ls = s.scale.y; if (D.out) s.material.opacity *= D.nf; }
    if (s.material.opacity > 0.3) { ncS.n++; ncS.a += D.ar * k * k / (VW * VH); } } }
/* 12-31 (K257): where the bars and buttons stand was asked in five places in the middle of a picture, after the bars had been written to: each time the browser had to lay the whole page out again on the spot (several times a second a picture
   came late for it on a phone). All of it is asked at the very beginning of a picture now, when the page still lies as it was drawn. ?readold */
const READ1 = !Q.has('readold'); function hudReads() { if (!READ1 || titleOn) return; if (HUDCLR) hudRead(); hudBoxRead(); if (NUMBAR) barRead(); glassRead(); }
function numClear(dt) { _ncR.length = 0; if (HUDCLR && (!READ1 || hudQ.t < 0)) hudRead(); if (!NUMBAR) return; if (!READ1) barRead(); numClear2(dt); }
function barRead() { const tn = performance.now(); if (tn - bossBoxT > 400) { bossBoxT = tn; const q = $('#boss').getBoundingClientRect(), v = $('#boss .hpv')?.getBoundingClientRect(); bossBox = q.width > 0 ? { l: q.left - 6, r: q.right + 6, t: q.top, b: Math.max(q.bottom, v && v.width ? v.bottom : 0) + 4 } : null; }
  if (!document.body.classList.contains('toasting')) tstBox = null; else if (tn - tstT > 150) { tstT = tn; const q = Q.has('labelold') ? null : document.querySelector('#toast .ts.cp:not(.out)')?.getBoundingClientRect(); tstBox = q && q.width > 0 ? { l: q.left, r: q.right, t: q.top - 2, b: q.bottom + 2 } : null; } }
/* K265 (01-01): a number over a foe at the rim of the picture was cut in half by it (694 read as 69, on a phone held upright most of all): if any of it can be seen it is moved in until all of it can. ?numcut: as before */
const NUMEDGE = !Q.has('numcut'); const NUMITEM = !Q.has('numitem'), _itR = [];   /* the names of the fallen gear as they were last written: middle, half width, half height */
function numClear2(dt) {
  const cine = document.body.classList.contains('cine'), F = VH / (2 * Math.tan(camera.fov * Math.PI / 360)); let hb = null; if (NUMHERO && DNL.length && !cine) { const a = toScreen(player.pos, 1.85), b = toScreen(player.pos, 0.05), q = (b[1] - a[1]) * 0.24; hb = [b[0] - q, a[1], b[0] + q, b[1]]; } if (!cine) numCalm(dt || 0.016, F);   // K142: he walked into it: it steps back
  for (let i = DNL.length - 1; i >= 0; i--) { const s = DNL[i]; if (!s.parent) { DNL.splice(i, 1); continue; } if (!s.visible || s.material.opacity < 0.3) continue;
    tmpV.copy(s.position).applyMatrix4(camera.matrixWorldInverse); const m = F / -tmpV.z; if (!(m > 0)) continue; let x = VW / 2 + tmpV.x * m; let y = VH / 2 - tmpV.y * m, pu = 0; const dk = (NUMCALM && s.userData.k || 1) * (s.userData.nr || 1), w = s.userData.dn[0] * m / 2 * dk, h = s.userData.dn[1] * m / 2 * dk;
    if (NUMEDGE && !cine) { const vw = w * 0.92, r = x + vw - VW + 7, l = 7 - x + vw, u = 5 - y + h * 0.8; if (r > 0 && r < 2.5 * vw + 7 || l > 0 && l < 2.5 * vw + 7) { const d = r > 0 ? -r : l; s.position.addScaledVector(tmpV.setFromMatrixColumn(camera.matrixWorld, 0), d / m); x += d; pu = 1; } if (u > 0 && u < h * 1.85 + 5) { s.position.addScaledVector(tmpV.setFromMatrixColumn(camera.matrixWorld, 1), -u / m); y += u; pu = 1; } }
    if (bossBox && !cine && x + w > bossBox.l && x - w < bossBox.r && y - h < bossBox.b) { const d = bossBox.b - (y - h); s.position.addScaledVector(tmpV.setFromMatrixColumn(camera.matrixWorld, 1), -d / m); s.material.opacity *= Math.max(0, 1 - Math.max(0, d - 26) / 40); y += d; pu = 1; }
    if (tstBox && x + w > tstBox.l && x - w < tstBox.r && y + h > tstBox.t && y - h < tstBox.b) s.material.opacity *= 0.2;
    /* 01-01 (K278): a number lay on the name of a fallen weapon and neither could be read. The name is rare and stays, the number steps over or under it by the shorter way, and goes out where another name is in that way. ?numitem: as before */
    /* each picture the number is put back on its own way up, so what it has given way by is kept with it: one that comes from below stops under the name, one that begins on its upper half or over it stands on it */
    if (NUMITEM && !cine && (_itR.length || s.userData.no)) { const D = s.userData, v = 900 * (dt || 0.016); let t = y, c = 0; for (let j = 0; j < _itR.length && c < 4; j += 4) { const dx = w * 0.88 + _itR[j + 2] - Math.abs(x - _itR[j]), hh = h * 0.74 + _itR[j + 3] + 1, q = t - _itR[j + 1]; if (dx <= 0 || (D.nd === 1 ? q >= hh || q < -hh - 60 : Math.abs(q) >= hh)) continue; if (!D.nd) D.nd = q > 0 ? 1 : -1; t = _itR[j + 1] + D.nd * (hh + 0.2); c++; j = -4; }
      const o = D.no || 0, to = t - y; D.no = D.ns ? o + clamp(to - o, -v, v) : to; if (Math.abs(D.no) > 0.05) { if (Math.abs(to) > 90) s.material.opacity *= 0.3; s.position.addScaledVector(tmpV.setFromMatrixColumn(camera.matrixWorld, 1), -D.no / m); y += D.no; pu = 1; } else D.no = 0; D.ns = 1; }
    if (hb && !s.userData.own && x + w * 0.8 > hb[0] && x - w * 0.8 < hb[2] && y + h * 0.8 > hb[1] && y - h * 0.8 < hb[3]) s.material.opacity *= 0.3;
    if (HUDCLR && !cine) { const q = hudLap(x - w * 0.8, y - h * 0.7, x + w * 0.8, y + h * 0.7); if (q > 1) s.material.opacity *= Math.max(0, 1 - q / 9); }
    if (s.material.opacity > 0.3) { _ncR.push(x, y, w, h); if (HUDCLR && (bossBox || NUMEDGE)) _ncP.push([s, x, y, w, h, pu]); } }
  // stopped under the boss's bar they all stood on one line, over one another: there the biggest stays and the others go out
  if (_ncP.length > 1 && _ncP.some(a => a[5])) { _ncP.sort((a, b) => b[4] - a[4]); for (let i = 1; i < _ncP.length; i++) { const a = _ncP[i]; let q = 0; for (let j = 0; j < i; j++) { const b = _ncP[j]; if (b[6] || !a[5] && !b[5]) continue; q = Math.max(q, Math.min((a[3] + b[3]) * 0.85 - Math.abs(a[1] - b[1]), (a[4] + b[4]) * 0.7 - Math.abs(a[2] - b[2]))); } if (q > 0.5) { a[0].material.opacity *= Math.max(0, 1 - q / 5); a[6] = q > 3; } } } _ncP.length = 0; }
const numOn = (x, y, w, h) => { for (let i = 0; i < _ncR.length; i += 4) if (Math.abs(_ncR[i] - x) < _ncR[i + 2] + w && Math.abs(_ncR[i + 1] - y) < _ncR[i + 3] + h) return true; return false; };
// 12-26 (K97): the name of an elite does not lie on the boss's name and bar; names of gold and potions step back under a number or an elite's name; the mace's cracks are three marks beside the bar instead of a word over every foe. ?labelold: as before
const LABNEW = !Q.has('labelold'), _nmR = [], NMLAP = !Q.has('namelap'), _nmL = []; const nmOn = (x, y, w, h) => { for (let i = 0; i < _nmR.length; i += 4) if (Math.abs(_nmR[i] - x) < _nmR[i + 2] + w && Math.abs(_nmR[i + 1] - y) < _nmR[i + 3] + h) return true; return false; };
// 12-29 (K166): a name at the edge of the picture was cut in half (on an upright phone every second one): the name stays whole and stops at the edge while the thing itself is still in the picture. Gold and potions outside the picture have no name. ?edgeold: as before
const EDGE = !Q.has('edgeold'), edgeX = (x, hw) => { const m = hw + 5; return !EDGE || VW < m * 2 ? x : x < m ? m : x > VW - m ? VW - m : x; };
// K215: the name of an elite was eleven points high, without ground behind it and set between the points of the screen, so its strokes ran together ("stone" read as "play"). It is larger, stands on a soft dark band and on whole points. ?eltagold: as before
const ELTAG = !Q.has('eltagold'), ELUP = ELTAG ? 6 : 0; if (ELTAG) document.body.classList.add('eltag'); const px1 = v => ELTAG ? Math.round(v) : +v.toFixed(1);
const EH = { templar: 2.15, ghoul: 2.15, apostate: 2.45, knight: 2.3 };
// 12-29 (K176): when several elites stand together their names lay on top of one another and none could be read. Only the name of the one just hit or nearest is written; the others keep their bar. ?namelap: as before
function nmPick(dt) { _nmL.sort((a, b) => a.p - b.p); for (let i = 0; i < _nmL.length; i++) { const q = _nmL[i]; let on = true; for (let j = 0; j < i && on; j++) { const o = _nmL[j]; if (Math.abs(o.x - q.x) < (o.b.on ? o.w : (ELTAG ? 36 : 28) * BIG) + q.w + 4 && Math.abs(o.y - q.y) < (o.b.on ? 19 + ELUP : 13) * BIG) on = false; } q.b.on = on; const k = q.b.nk ?? 1, v = k + ((on ? 1 : 0) - k) * Math.min(1, dt * 9); if (Math.abs(v - k) > 0.002 || q.b.nk === undefined) { q.b.nk = v; q.b.n.style.opacity = v.toFixed(2); } } }
/* 01-01 (K273): an elite standing over a fallen weapon had his name and bar written across its name, and neither could be read. The name of the thing steps up over his while he stands there, softly, and comes back
   down after him (never onto the boss's own bar); where there is no room near the thing it goes faint. ?lootnameold: as before */
const _nmB = [], LABDOD = LABNEW && !Q.has('lootnameold');
function labOver(x, y, w, h, m) { const free = t => { for (let i = 0; i < _nmR.length; i += 4) if (Math.abs(_nmR[i] - x) < _nmR[i + 2] + w + m && t > _nmR[i + 1] - _nmR[i + 3] - m && t - h < _nmR[i + 1] + _nmR[i + 3] + m) return i; return -1; };
  let best = y, bd = h * 5.5; for (const d of [-1, 1]) { let t = y, i = -1; for (let k = 0; k < 5 && (i = free(t)) >= 0; k++) t = d < 0 ? _nmR[i + 1] - _nmR[i + 3] - m - 1 : _nmR[i + 1] + _nmR[i + 3] + h + m + 1; if (i < 0 && t - h >= 4 && !(bossBox && t !== y && x + w > bossBox.l && x - w < bossBox.r && t - h < bossBox.b)) { const c = Math.abs(t - y); if (c <= h * 4 && d < 0) return t; if (c < bd) { bd = c; best = t; } } } return best; }
function updateWorldLabels(dt) { numClear(dt); _nmR.length = 0; _nmB.length = 0; _nmL.length = 0; const seen = new Set(); const FBO = Q.has('barold'), FB = FBO ? 'all' : SETTINGS.foebar, show = !document.body.classList.contains('cine');
  for (const e of enemies) { if (!e.alive || e.boss || e.st === 'spawn' && e.stT < 0.8) continue; const age = now - (e.hitT ?? -9); const mk = LABNEW && !CRKB && !e.elite && FB !== 'all' && now < (e.sundU || 0) && e.sund > 0; if (!(e.elite ? FB !== 'off' || LABNEW : FB === 'all' ? e.hp < e.maxHp && age < 3.5 : mk)) continue; if (!show) continue;   // 12-13 (user 01:53): a common enemy's bar only while it is being hit, gone 3.5 s after the last blow (Elden Ring, PoE 2); elites keep name and bar (Diablo IV)
    let [sx, sy, vis] = toScreen(e.pos, (EH[e.kind] || 2.2) * (e.model.scale.x / (e.tp.k || 1))); if (!vis) continue; seen.add(e);
    let b = ebPool.get(e); if (!b) { b = { el: mkEl('div', 'eb' + (e.elite ? ' elite' : ''), `${e.elite ? `<div class="nm${LABNEW ? ' c' : ''}" style="color:${e.elc || '#f4c860'}">${e.disp}</div>` : ''}<div class="br"><div class="g"></div><div class="f"></div>${LABNEW ? '<div class="ck"><i></i><i></i><i></i></div>' : ''}</div>`) }; if (!FBO) { b.el.classList.add('thin'); if (mk) b.el.classList.add('mk'); } b.f = b.el.querySelector('.f'); b.g = b.el.querySelector('.g'); b.c = b.el.querySelector('.ck'); b.n = b.el.querySelector('.nm'); H.wl.appendChild(b.el); ebPool.set(e, b); if (b.n && LABNEW) b.w = b.n.offsetWidth / 2; } if (e.elite) sx = edgeX(sx, b.w || 0);
    const f = Math.max(0, e.hp / e.maxHp), full = f >= 1 || FB === 'off'; if (!FBO && full !== b.u) { b.u = full; b.el.classList.toggle('full', full && !mk); } b.f.style.width = (f * 100).toFixed(1) + '%'; b.g.style.width = (f * 100).toFixed(1) + '%'; if (LABNEW) { const s = now < (e.sundU || 0) ? e.sund || 0 : 0; if (s !== b.s) { b.s = s; b.c.className = 'ck n' + s; } if (b.n && !b.w) b.w = b.n.offsetWidth / 2; } { const hw = b.w || 28 * BIG, bx = LABNEW && (bossBox && sx + hw > bossBox.l && sx - hw < bossBox.r && sy - 18 - ELUP < bossBox.b || tstBox && sx + hw > tstBox.l && sx - hw < tstBox.r && sy + 8 > tstBox.t && sy - 18 - ELUP < tstBox.b), hx = HUDCLR && hudLap(sx - hw, sy - 20 - ELUP, sx + hw, sy - 6) > 2, on = bx || hx || numOn(sx, sy - 11, 28 * BIG, 5), k = b.k ?? 1; if (NMLAP && LABNEW && b.n) _nmL.push({ b, x: sx, y: sy, w: hw, p: e.pos.distanceTo(player.pos) - (age < 1.2 ? 2.5 : 0) - (b.on ? 1 : 0) + (bx || hx ? 99 : 0) }); if (LABNEW && b.n && !bx && !hx) { _nmR.push(sx, sy - 6 - ELUP / 2, hw, (10 + ELUP / 2) * BIG); _nmB.push(b); } b.k = k + ((bx || hx ? 0 : on ? 0.12 : 1) - k) * Math.min(1, dt * (on ? 45 : 7)); } b.el.style.opacity = ((e.elite ? 1 : mk ? Math.min(1, (e.sundU - now) / 0.4) : Math.min(1, (3.5 - age) / 0.6)) * b.k).toFixed(2); b.el.style.transform = `translate3d(${px1(sx)}px,${px1(sy - 16 - (e.elite ? ELUP : 0))}px,0)`; }
  if (NMLAP) nmPick(dt);
  if (LABDOD) for (let i = _nmB.length - 1; i >= 0; i--) { const b = _nmB[i]; if ((b.nk ?? 1) > 0.3) continue; if (b.u) _nmR.splice(i * 4, 4); else { _nmR[i * 4 + 1] += 6 * BIG; _nmR[i * 4 + 2] = 38 * BIG; _nmR[i * 4 + 3] = 7 * BIG; } }   /* a name not written takes no room: only its bar, if that is shown */
  for (const [e, b] of ebPool) if (!seen.has(e)) { b.el.remove(); ebPool.delete(e); }
  // the HUD's own boxes (bars, skill buttons, menu buttons, quest tracker, minimap, stick): a label that would land on one is not drawn there (labels sat over the menu buttons)
  if (!READ1) hudBoxRead();
  const onHud = (x, y) => hudBoxes.r.some(r => x > r.left - 50 && x < r.right + 50 && y > r.top - 6 && y < r.bottom + 22);
  const labs = []; for (const L of LOOT) { if (!L.lab) { L.lab = mkEl('div', 'loot' + (L.kind === 'item' ? ' r' + L.item.rar : ''), L.kind === 'gold' ? `<span class="coin"></span>${fmt(L.amt)} 골드` : L.kind === 'potion' ? '치유 물약' : L.item.name);
      L.lab.style.setProperty('--lc', L.kind === 'item' ? RAR[L.item.rar].c : L.kind === 'gold' ? '#f0d38b' : '#ff8a6a'); L.lab.onpointerdown = ev => { ev.stopPropagation(); ev.preventDefault(); if (L.pos.distanceTo(player.pos) < 1.6) pickLoot(L); else { walkTo = L; L.wl = 1e9; } uiSnd.click(); }; H.wl.appendChild(L.lab); if (EDGE) L.w = L.lab.offsetWidth; }
    let [sx, sy, vis0] = toScreen(L.pos, 0.85); if (EDGE && vis0 && L.kind !== 'item' && (sx < 0 || sx > VW)) vis0 = false; sx = edgeX(sx, (L.w || 0) / 2); const vis = vis0 && !onHud(sx, sy);
    L.lab.style.display = vis && !document.body.classList.contains('cine') ? '' : 'none'; if (vis) labs.push([L, sx, sy]); }
  _itR.length = 0;
  labs.sort((a, b) => a[2] - b[2]); const placed = [], LH = UI2 ? Math.round(17 * BIG) : 14;
  for (const [L, sx, sy0] of labs) { const w = L.w || (L.w = L.lab.offsetWidth) || 60, h = LH; let sy = sy0; for (let k = 0; k < 8; k++) { const hit = placed.find(p => Math.abs(p[0] - sx) < (p[2] + w) / 2 && Math.abs(p[1] - sy) < h); if (!hit) break; sy = hit[1] - h; }
    if (LABDOD && L.kind === 'item') { let top = sy; for (let k = 0; k < 6; k++) { const t0 = top; top = labOver(sx, top, w / 2 - 9 * BIG, h, L.oy < -2 ? 5 : 2); if (top === t0) break; for (let j = 0; j < 8; j++) { const hit = placed.find(p => Math.abs(p[0] - sx) < (p[2] + w) / 2 && Math.abs(p[1] - top) < h); if (!hit) break; top = hit[1] - h; } } if (Math.abs(top - sy) > h * 6) top = sy; const to = top - sy0; L.oy = L.oy === undefined ? to : Math.abs(to - L.oy) < 0.6 ? to : L.oy + clamp((to - L.oy) * Math.min(1, dt * 14), -410 * dt, 410 * dt); sy = top; placed.push([sx, sy, w]); sy = sy0 + L.oy; const on = nmOn(sx, sy - h / 2, w / 2 - 11 * BIG, h / 2 - 3), k = L.k ?? 1; L.k = k + ((on ? 0.25 : 1) - k) * Math.min(1, dt * (on ? 30 : 8)); L.lab.style.opacity = L.k.toFixed(2); } else placed.push([sx, sy, w]);
    L.lab.style.transform = `translate3d(${px1(sx - w / 2)}px,${px1(sy - h)}px,0)`; if (NUMITEM && L.kind === 'item' && (L.k ?? 1) > 0.5) _itR.push(sx, sy - h / 2, w / 2 - 6 * BIG, h / 2 - 1);
    if (LABNEW && L.kind !== 'item') { const on = numOn(sx, sy - h / 2, w / 2, h / 2) || nmOn(sx, sy - h / 2, w / 2, h / 2) || tstBox && sx + w / 2 > tstBox.l && sx - w / 2 < tstBox.r && sy > tstBox.t && sy - h < tstBox.b, k = L.k ?? 1; L.k = k + ((on ? 0.1 : 1) - k) * Math.min(1, dt * (on ? 45 : 5)); L.lab.style.opacity = L.k.toFixed(2); } } }

// portraits: rendered straight into the main canvas (same lights, fog, tone-mapping), copied out, then the frame is drawn over them
const portCam = new THREE.PerspectiveCamera(30, 190 / 276, 0.2, 60); let portT = 0;
// 12-26 (K110): what stood behind the sitter was in the picture too (a stone wing grew out of the hero's helmet like a horn). Everything behind him sinks into the dark, and the edges of the picture with it (?portold)
const PORTNEW = !Q.has('portold'), PORTC = new THREE.Color(0x060608), portF = new THREE.Color();
/* 12-27 (K136): drawn straight to the screen, every material needs a form of its own for it (the tone curve inside), fifty-five programs more to build before the title. The portraits are drawn like the game's own
   picture now, with the programs that are there already, and the tone curve comes after, in one pass. ?portscreen: before */
const PRTON = !Q.has('portscreen'), PRT = { rt: null, q: null, s: new THREE.Scene(), c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
function portRT(w, h) { if (!PRT.rt) { PRT.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: composer.renderTarget2.samples || 4 });
    PRT.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: null }, o: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D t; uniform float o; varying vec2 v; void main() { vec4 q = texture2D(t, v); float a = max(o, min(q.a, 1.0)); gl_FragColor = vec4(a > 0.0 ? q.rgb / a : vec3(0.0), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * a, a); }' })); PRT.q.frustumCulled = false; PRT.s.add(PRT.q); }
  if (PRT.rt.width !== w || PRT.rt.height !== h) PRT.rt.setSize(w, h); return PRT.rt; }
const _pcc = new THREE.Color();
function portScene(w, h, clear) { const a0 = renderer.getClearAlpha(); renderer.getClearColor(_pcc); renderer.setRenderTarget(portRT(w, h)); if (clear) renderer.setClearColor(0x000000, 0); renderer.render(scene, portCam); renderer.setClearColor(_pcc, a0); renderer.setRenderTarget(null);
  const ac = renderer.autoClear, au = renderer.shadowMap.autoUpdate; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; PRT.q.material.uniforms.t.value = PRT.rt.texture; PRT.q.material.uniforms.o.value = clear ? 0 : 1; renderer.render(PRT.s, PRT.c); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = au; }
function renderPortrait(cv, cw, ch, pos, look, fov, near = 0.2) { const hl0 = HLIFT.value; HLIFT.value = 1; try { return renderPortrait0(...arguments); } finally { HLIFT.value = hl0; } }
function renderPortrait0(cv, cw, ch, pos, look, fov, near = 0.2) { const ff = scene.fog.far, ds = pos.distanceTo(look); if (PORTNEW) { portF.copy(FOGC); FOGC.copy(PORTC); scene.fog.far = ds + 0.75; portCam.far = ds + 2.6; } else portCam.far = 60;
  const pr = renderer.getPixelRatio(), dc = renderer.domElement; portCam.fov = fov; portCam.near = near; portCam.aspect = cw / ch; portCam.updateProjectionMatrix(); portCam.position.copy(pos); portCam.lookAt(look);
  const hid = [...enemies.map(e => e.root), ...LOOT.map(l => l.g), ...(SKS.U ? [SKS.drops, SKS.splash, SKS.flakes] : [])].filter(o => o.visible); hid.forEach(o => o.visible = false); const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(null); renderer.setViewport(0, 0, cw, ch); renderer.setScissor(0, 0, cw, ch); renderer.setScissorTest(true);
  if (PRTON) portScene(Math.round(cw * pr), Math.round(ch * pr), false); else renderer.render(scene, portCam); renderer.setScissorTest(false); renderer.setViewport(0, 0, VW, VH); renderer.shadowMap.autoUpdate = au; hid.forEach(o => o.visible = true); if (PORTNEW) { FOGC.copy(portF); scene.fog.far = ff; }
  const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(dc, 0, dc.height - Math.round(ch * pr), Math.round(cw * pr), Math.round(ch * pr), 0, 0, cv.width, cv.height);
  if (PORTNEW) { const w = cv.width, h = cv.height, g = x.createRadialGradient(w / 2, h * 0.44, Math.min(w, h) * 0.34, w / 2, h * 0.44, Math.hypot(w, h) * 0.56); g.addColorStop(0, 'rgba(4,4,6,0)'); g.addColorStop(1, 'rgba(4,4,6,0.86)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } }
// 12-24: the bag's picture of the hero is taken from the first side on which no stone, statue or tree stands between him and the camera (front first)
let portKey = '', portSide = 0, portSw = 0.5;
function portPick(f) { const P = player.pos, key = [P.x, P.z, f.x, f.z].map(v => v.toFixed(1)).join(); if (key === portKey) return; portKey = key;
  const free = a => { const dx = f.x * Math.cos(a) - f.z * Math.sin(a), dz = f.x * Math.sin(a) + f.z * Math.cos(a); return !solids.some(s => { const x = s.x - P.x, z = s.z - P.z, t = Math.min(4.4, x * dx + z * dz); return t > 0.2 && Math.hypot(x - dx * t, z - dz * t) < s.r + 0.45; }); };
  const C = [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4, 3.1]; for (const w of [0.5, 0.2]) for (const a of C) if (free(a - w) && free(a) && free(a + w)) { portSide = a; portSw = w; return; } portSide = 0; portSw = 0.5; }
function uiPreRender() { if (performance.now() - portT < 50) return; let did = false;
  if (openP.has('inv') && STUDIO) { STQ.yaw += (STQ.y1 - STQ.yaw) * 0.35; studioShot($('#dollc')); did = true; } else if (openP.has('inv')) { const f = player.fwd(); if (UI2) portPick(f); const a = portSide + Math.sin(performance.now() / 2600) * portSw; const d = V3(f.x * Math.cos(a) - f.z * Math.sin(a), 0, f.x * Math.sin(a) + f.z * Math.cos(a));
    renderPortrait($('#dollc'), 172, 250, player.pos.clone().addScaledVector(d, 4.2).add(V3(0, 1.45, 0)), player.pos.clone().add(V3(0, 1.0, 0)), 30, UI2 ? 2.7 : 0.2); did = true; }   // 12-24: a tomb between this camera and the hero hid him in the bag; nothing nearer than 1.5 m in front of him is drawn
  if (openP.has('dlg')) { const t = performance.now() / 3000; renderPortrait($('#dlgc'), 120, 120, V3(NPCCAM.x + Math.sin(t) * 0.12, NPCCAM.y, NPCCAM.z + Math.cos(t) * 0.3), PORTNEW ? V3(NPCLOOK.x, NPCLOOK.y + 0.1, NPCLOOK.z) : NPCLOOK, PORTNEW ? 21 : 28); did = true; }
  if (did) portT = performance.now(); }

// title camera
let titleOn = false; const titleLook = V3(0, 1.4, -4);
// 12-27 (K124): one composed picture instead of a camera that circles the graveyard behind the words (fires, bone heaps and statues passed under the menu): over the hero's shoulder at the lord on the altar between two fires; the hero stands large on the right, the logo and the menu have
// the dark left side to themselves; upright phones: he stands between the logo and the menu. The picture only breathes. a = angle from his front, d = distance, h = height, ly = where it looks, sx / sy = how far he is moved off the middle (?titleold)
const TITLENEW = !Q.has('titleold'); document.body.classList.toggle('tnew', TITLENEW); const TCAM = { a: 3.0, d: 4.3, h: 1.35, ly: 1.42, sx: 0.54, sy: 0, fov: 34, k: 26 }, TCAMP = { a: 2.86, sx: 0.12, sy: -0.2, d: 7.4, ly: 1.2 };
// 12-28 (K150): from the front and from below: he kneels over his sword, the dead stand behind him in the mist (film.js)
if (FILMON) { Object.assign(TCAM, { a: 0.34, d: 3.9, h: 0.5, ly: 1.06, sx: 0.46, fov: 32, k: 9 }); Object.assign(TCAMP, { a: 0.19, sx: 0.02, sy: 0, d: 5.9, h: 0.6, ly: 0.52 }); }
let titleT0 = 0;   // the living picture sets out from where the still one was taken
function titleShot() { if (EMBER) heroLight.color.copy(EMBER.c0); if (VISTA) return vistaCam(); const o = camera.aspect < 0.9 ? { ...TCAM, ...TCAMP } : TCAM, t = performance.now() / 1000 - titleT0, P = player.pos, yaw = player.root.rotation.y + o.a + Math.sin(t * 0.11) * 0.05, d = o.d + Math.sin(t * 0.083 + 1) * 0.12, th = Math.tan(o.fov * Math.PI / 360) * d, ox = -o.sx * th * camera.aspect, oy = o.sy * th, rx = -Math.cos(yaw), rz = Math.sin(yaw);
  camera.position.set(P.x + Math.sin(yaw) * d + rx * -ox, o.h + oy + Math.sin(t * 0.17) * 0.03, P.z + Math.cos(yaw) * d + rz * -ox); titleLook.set(P.x + rx * -ox, o.ly + oy, P.z + rz * -ox); camera.lookAt(titleLook); if (Math.abs(camera.fov - o.fov) > 0.01) { camera.fov = o.fov; camera.updateProjectionMatrix(); }
  if (FILMON) return stageLight(yaw); heroLight.position.set(P.x + Math.sin(yaw + 0.75) * 2.6, 3.1, P.z + Math.cos(yaw + 0.75) * 2.6); heroLight.intensity = o.k; }
function titleCamera() { if (TITLENEW) return titleShot(); const t = performance.now() / 1000 * 0.05 + 2.2; camera.position.set(Math.sin(t) * 15, 4.2 + Math.sin(t * 1.7) * 0.6, -4 + Math.cos(t) * 15); camera.lookAt(titleLook); if (Math.abs(camera.fov - 42) > 0.01) { camera.fov = 42; camera.updateProjectionMatrix(); } }

// ---------------- per-frame HUD
let hudT = 0, lastMana = 100;
let hbT = 0;   // play heartbeat for the reload notice (see playState): a page Safari drops gets no event, so the last state is written every 3 s
function uiFrame(dt, paused) { rimTick(); padTick(DTR || Math.min(0.05, dt || 0.016)); hintTick(paused ? 0 : dt); if (started && performance.now() - hbT > 3000) { hbT = performance.now(); try { sessionStorage.setItem('av_hb', playState()); } catch (er) { } }
  if (titleOn && !GAL.on && !FILMON) titleCamera();   // the gallery's own camera (updateCamera) while it is open
  { const on = deadOn(); if (on !== document.body.classList.contains('dying')) document.body.classList.toggle('dying', on); deadG = on ? Math.min(1, deadG + dt / 3.2) : 0; grade.uniforms.dead.value = sm(0, 1, deadG); }
  grade.uniforms.pause.value += ((paused && !openP.has('dead') ? 1 : 0) - grade.uniforms.pause.value) * Math.min(1, dt * 8);
  if (uiDirty.all) { uiDirty.all = false; uiDirty.hud = uiDirty.buffs = uiDirty.quests = uiDirty.inv = uiDirty.stats = uiDirty.skills = true; }
  if (!paused && started) { updateLoot(dt); bossPhases(); }
  if (!RUNECUT) runeM.rotation.y += dt * 0.15; { const T = performance.now(); if (RUNECUT) runeM.material.emissiveIntensity = 0.9 + 0.35 * Math.sin(T / 900) + 0.12 * Math.sin(T / 210); else runeM.material.opacity = 0.36 + 0.1 * Math.sin(T / 700); npcLight.intensity = 4.6 + Math.sin(T / 90) * 0.35 + Math.sin(T / 37) * 0.25; }
  const Pl = player, hf = Pl.hp / Pl.maxHp, mf = Pl.mana / ST.maxMana, tt = performance.now() / 1000;
  // ghosts lag behind sudden drops
  if (hf < ghost.hp) { if (ghost.hpT <= 0) ghost.hpT = 0.45; ghost.hpT -= dt; if (ghost.hpT <= 0) ghost.hp = Math.max(hf, ghost.hp - dt * 0.6); } else { ghost.hp = hf; ghost.hpT = 0; }
  if (mf < ghost.mp) { ghost.mp = Math.max(mf, ghost.mp - dt * 0.5); } else ghost.mp = mf;
  setW(H.hpf, hf); setW(H.hpg, ghost.hp); setW(H.mpf, mf); setW(H.mpg, ghost.mp); H.vit.classList.toggle('low', hf < 0.3 && Pl.st !== 'dead');
  setT(H.ghv, `${fmt(Pl.hp)} / ${fmt(Pl.maxHp)}`); setT(H.gmv, `${fmt(Pl.mana)} / ${fmt(ST.maxMana)}`);
  const xf = PS.xp / xpNeed(PS.level); setW(H.xp, xf); setT(H.xpt, `레벨 ${PS.level} · 경험치 ${fmt(PS.xp)} / ${fmt(xpNeed(PS.level))}`); setT(H.lvl, '' + PS.level);
  // the button of the move being played glows (12-11, user: show which button is pressed and active); a skill on cooldown is dimmed under its sweep
  for (const s of actEls) s.classList.toggle('act', s.dataset.a === Pl.st);
  for (const k in slotEls) { const o = slotEls[k], cd = Pl.cds[k], CD = Pl.CD[k] || 1; o.cd.style.setProperty('--p', (cd > 0 ? cd / CD * 100 : 0).toFixed(1) + '%'); o.s.classList.toggle('cool', cd > 0); o.ct.textContent = cd > 0 ? (cd >= 1 ? Math.ceil(cd) : cd.toFixed(1)) : '';
    const c = skillCost(k); o.mc.textContent = c; o.s.classList.toggle('nomana', Pl.mana < c); if (o.was > 0 && cd <= 0) { o.s.classList.remove('ready'); void o.s.offsetWidth; o.s.classList.add('ready'); } o.was = cd; }
  { const r = Pl.rolls ?? ROLL_N, f = Pl.rolls < ROLL_N ? 1 - Pl.rollCd / ROLL_CD : 1; dashPips.forEach((e, i) => e.style.setProperty('--f', (i < r ? 100 : i === r ? f * 100 : 0).toFixed(0) + '%'));
    dashCd.style.setProperty('--p', (r <= 0 ? (1 - f) * 100 : 0).toFixed(1) + '%'); dashEl.classList.toggle('cool', r <= 0); if (dashEl._r === 0 && r > 0) { dashEl.classList.remove('ready'); void dashEl.offsetWidth; dashEl.classList.add('ready'); } dashEl._r = r; }
  H.potc.textContent = PS.potions; H.pot.classList.toggle('nomana', PS.potions <= 0); if (UI2) H.pot.classList.toggle('urge', hf < 0.35 && PS.potions > 0 && potCd <= 0 && Pl.st !== 'dead'); potCdEl.style.setProperty('--p', (potCd > 0 ? potCd / 1.2 * 100 : 0).toFixed(1) + '%');
  H.spd.textContent = PS.pts; $('.mb.skl').classList.toggle('on', PS.pts > 0); for (const e of $$('.htabs .hpt')) e.textContent = PS.pts > 0 ? PS.pts : ''; 
  if (uiDirty.buffs) { uiDirty.buffs = false; renderBuffs(); } for (const b of BUFFS) if (b.el) { b.el.querySelector('i').style.setProperty('--p', ((1 - b.t / b.dur) * 100).toFixed(1) + '%'); b.el.querySelector('b').textContent = b.t >= 10 ? Math.ceil(b.t) + 's' : b.t.toFixed(1); } if (lvDirty || lvEl && lvEl.classList.contains('on') && ++lvN % 12 === 0) lvPlace();
  if (uiDirty.quests) { uiDirty.quests = false; renderTracker(); if (openP.has('quest')) renderQuestLog(); }
  if (uiDirty.stats && openP.has('char')) renderChar(); uiDirty.stats = false;
  if (uiDirty.skills && openP.has('skill')) renderSkills(); uiDirty.skills = false;
  if (uiDirty.inv && openP.has('inv')) renderInv(); if (uiDirty.inv && openP.has('shop')) renderShop(); uiDirty.inv = false;
  // minimap removed at the user's request (the M map panel stays)
  const alive = enemies.filter(e => e.alive).length; H.zw.textContent = !started ? '파수가 시작된다' : wave === 0 ? '파수가 시작된다' : (alive + waveLeft > 0 ? `웨이브 ${wave} · 남은 적 ${alive + waveLeft}` : '종이 숨을 고른다…');
  { const bb = boss || mid || H.bb; if (bb) { H.bb = bb; const f = Math.max(0, bb.hp / bb.maxHp); H.bf.style.width = (f * 100).toFixed(2) + '%'; H.bg.style.width = (f * 100).toFixed(2) + '%'; H.bv.textContent = `${fmt(Math.max(0, bb.hp))} / ${fmt(bb.maxHp)}`; } }
  const near = started && !paused && Pl.st !== 'dead' && Pl.pos.distanceTo(NPC_POS) < 3.6 && !(NOTALK && (Pl.st === 'atk' || Pl.st === 'hurt' || enemies.some(e => e.alive && Math.hypot(e.pos.x - Pl.pos.x, e.pos.z - Pl.pos.z) < 7))); H.prompt.classList.toggle('on', near); if (near) H.prompt.classList.toggle('fight', enemies.some(e => e.alive && Math.hypot(e.pos.x - Pl.pos.x, e.pos.z - Pl.pos.z) < 7)); if (near) H.ptx.textContent = '돌의 왕과 대화하기';
  updateWorldLabels(dt); markTick();
  vignHit = Math.max(0, vignHit - dt * 2.5); const low = hf < 0.3 && Pl.st !== 'dead' ? 0.35 + 0.15 * Math.sin(now * 6) : 0; $('#vign').style.boxShadow = `inset 0 0 170px 50px rgba(140,0,0,${(REDNEW ? low : Math.max(vignHit * .6, low)).toFixed(2)})`;
  if (banT > 0) { banT -= dt; if (banT <= 0) banEl.style.opacity = 0; }
  if (started && !paused) { hudT += dt; if (hudT > 30) { hudT = 0; save(); } }
}
function uiResize() { const base = IS_TOUCH ? clamp(Math.min(innerWidth / 900, innerHeight / 480), 0.62, 1.1) : clamp(Math.min(innerWidth / 1280, innerHeight / 760), 0.62, 1.2) * (UI2 ? Math.max(1, Math.min(innerWidth / 1920, innerHeight / 1080)) : 1); BIG = UI2 && !IS_TOUCH ? Math.max(1, Math.min(innerWidth / 1650, innerHeight / 930)) : 1; let u = base * SETTINGS.uiScale;
  // 12-12: on a desktop the bottom row is three groups scaled from their own anchors: life and mana from the left, the action bar from the middle,
  // the menu buttons from the right. A large interface size on a small window pushed them into each other (at 120 % on 1280x720 the life numbers ran
  // 43 px under the attack button). The size is kept as chosen unless that happens; then it is cut just enough to leave a 12 px gap.
  if (!IS_TOUCH) { const v = $('#vit'), a = $('#ab'), m = $('#mic'); if (v && a && m && a.offsetWidth) { const W = innerWidth, g = 12, L = 22, R = 20;
    u = Math.min(u, (W / 2 - L - g) / (v.offsetWidth + a.offsetWidth / 2), (W / 2 - R - g) / (a.offsetWidth / 2 + m.offsetWidth)); } }
  document.documentElement.style.setProperty('--ui', u.toFixed(3)); if (IS_TOUCH) document.documentElement.style.setProperty('--tb', clamp(clamp(Math.min(innerWidth, innerHeight) / 390, 0.92, 1.35) * SETTINGS.uiScale, 0.8, Math.min(1.6, innerWidth / 390)).toFixed(3)); document.documentElement.style.setProperty('--big', BIG.toFixed(3)); for (const L of LOOT) L.w = 0; }
const THUMBOLD = Q.has('thumbold');   // ?thumbold = the stick before 12-28 (K149)
const MUI = IS_TOUCH && UI2 && !Q.has('muiold'); document.body.classList.toggle('mui', MUI); document.body.classList.toggle('top2', !Q.has('topold'));   // the phone layout of 12-26 (ui.css, last block)
addEventListener('resize', uiResize); uiResize();
/* 12-26: the stick comes to the thumb: a touch anywhere on the left of the screen (below the bars) sets it down there, it goes along when the thumb is dragged past its rim, and goes home when let go. On the right a touch
   that just misses a button counts for the nearest one, up to 1.45 times its size. */
const muiSt = { x: 0, y: 0 }; function muiAt(x, y) { muiSt.x = x; muiSt.y = y; stickEl.style.translate = x || y ? `${x.toFixed(1)}px ${y.toFixed(1)}px` : ''; }
let muiMine = false;   // the last touch was taken by the stick or by a button: the mouse press the browser makes up after a tap is then no blow
if (MUI) { const end = () => { if (stick.id === null) { stickEl.classList.remove('on'); stickEl.style.transition = ''; muiAt(0, 0); } };
  const mid = () => { const r = stickEl.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2]; };
  /* 12-28 (K149, user: "the controls do as they like, when held sideways"): the stick was kept wholly on the screen, so a thumb in the corner lay beside its middle and pushed it just by resting there. The middle is now always where the thumb came down
     (stick.cx, cy); only the drawing stays near the edge. */
  const place = (x, y) => { stick.cx = x; stick.cy = y; stickEl.style.transition = 'none'; const [cx, cy, R] = mid(), k = R * 0.4; muiAt(muiSt.x + Math.max(k, x) - cx, muiSt.y + Math.min(innerHeight - k, y) - cy); };
  stickEl.addEventListener('pointerdown', () => stickEl.classList.add('on')); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) stickEl.addEventListener(k, e => { if (k === 'lostpointercapture') endStick(e); if (stick.id === null && !THUMBOLD) { stick.cx = null; const l = stick.lab; stick.lab = null; if (l && k === 'pointerup' && l.isConnected && e.timeStamp - stick.t0 < 280 && Math.hypot(e.clientX - stick.sx, e.clientY - stick.sy) < 12) l.onpointerdown(e); } end(); });
  // a finger whose release never came (a call, another app, the phone turned round) held the stick or the blow down for good
  const drop = () => { if (THUMBOLD || PAD_ON && PAD.on) return; stick.id = null; stick.cx = stick.lab = null; stick.x = stick.y = 0; knob.style.transform = ''; held.clear(); for (const b of document.querySelectorAll('#ab .down')) b.classList.remove('down'); end(); };
  for (const k of ['blur', 'orientationchange', 'pagehide']) addEventListener(k, drop); document.addEventListener('visibilitychange', drop); for (const k of ['touchend', 'touchcancel']) document.addEventListener(k, e => { if (e.touches && !e.touches.length && (stick.id !== null || held.size)) drop(); }, true);
  stickEl.addEventListener('pointermove', e => { if (e.pointerId !== stick.id) return; if (!THUMBOLD) { const R = stickEl.offsetWidth / 2 * (stickEl.getBoundingClientRect().width / stickEl.offsetWidth || 1), dx = e.clientX - stick.cx, dy = e.clientY - stick.cy, l = Math.hypot(dx, dy); if (l > R * 1.12) { const k = (l - R * 1.12) / l; place(stick.cx + dx * k, stick.cy + dy * k); } return; } const [cx, cy, R] = mid(), dx = e.clientX - cx, dy = e.clientY - cy, l = Math.hypot(dx, dy); if (l > R * 1.12) { const k = (l - R * 1.12) / l; stickEl.style.transition = 'none'; muiAt(muiSt.x + dx * k, muiSt.y + dy * k); } });
  addEventListener('mousedown', e => { if (muiMine && e.target === renderer.domElement) e.stopPropagation(); }, true);
  addEventListener('pointerdown', e => { muiMine = false; if (e.pointerType === 'mouse' || !started || uiPaused() || player.st === 'dead' || cineT > 0) return; const lab = THUMBOLD ? null : e.target.closest?.('.loot'), onS = !THUMBOLD && stickEl.contains(e.target); if (!(e.target === renderer.domElement || e.target.id === 'hud' || e.target.id === 'ab' || lab || onS)) return; const W = innerWidth, Hh = innerHeight; if (e.isPrimary && stick.id !== null) drop();
    if (!THUMBOLD && (onS || e.clientX < W * 0.42 && (lab || e.clientY > Hh * 0.27))) { muiMine = true; e.stopPropagation(); e.preventDefault(); if (stick.id !== null) return; stick.id = e.pointerId; stick.lab = lab; stick.t0 = e.timeStamp; stick.sx = e.clientX; stick.sy = e.clientY; place(e.clientX, e.clientY); stickEl.classList.add('on'); stickEl.setPointerCapture(e.pointerId); moveStick(e); void stickEl.offsetWidth; stickEl.style.transition = ''; return; }
    if (e.clientX < W * 0.42 && e.clientY > Hh * 0.27) { muiMine = true; if (stick.id !== null) return; stickEl.style.transition = 'none'; const [cx, cy, R] = mid(), x = Math.max(R * 0.75, e.clientX), y = Math.min(Hh - R * 0.7, e.clientY); muiAt(muiSt.x + x - cx, muiSt.y + y - cy); stick.id = e.pointerId; stickEl.classList.add('on'); stickEl.setPointerCapture(e.pointerId); moveStick(e); void stickEl.offsetWidth; stickEl.style.transition = ''; e.stopPropagation(); return; }
    let best = null, bd = lab ? 1.15 : 1.45; for (const b of document.querySelectorAll('#ab .sk[data-a], #ab .pslot')) { const r = b.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) / (r.width / 2); if (d < bd) { bd = d; best = b; } }
    if (best) { muiMine = true; e.stopPropagation(); best.setPointerCapture(e.pointerId); best.dispatchEvent(new PointerEvent('pointerdown', { pointerId: e.pointerId, pointerType: 'touch', clientX: e.clientX, clientY: e.clientY })); } }, true); }

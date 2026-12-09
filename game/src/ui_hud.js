// ================================================================ HUD
const ordinal = n => ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth'][n - 1] || n + 'th';
const NPC_POS = V3(-12.5, 0, -3), NPC_STAND = V3(-11, 0, -3); let NPCCAM = V3(-9.8, 2.7, -3), NPCLOOK = V3(-12.5, 2.35, -3);
// the Stone King's rune circle + spirit light (permanent, added before shader warm-up)
const runeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128); x.strokeStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 8;
  for (const [r, w] of [[118, 3], [104, 1.5], [70, 2]]) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }
  x.lineWidth = 2; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.28; x.save(); x.rotate(a); x.beginPath(); x.moveTo(0, -108); x.lineTo(k % 3 ? 4 : -4, -98); x.lineTo(0, -92); if (k % 2) { x.moveTo(-3, -100); x.lineTo(3, -100); } x.stroke(); x.restore(); }
  x.beginPath(); for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + k * Math.PI * 6 / 7; k ? x.lineTo(Math.cos(a) * 70, Math.sin(a) * 70) : x.moveTo(Math.cos(a) * 70, Math.sin(a) * 70); } x.closePath(); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const runeM = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: runeTex, color: new THREE.Color(1.0, 0.5, 0.2), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
runeM.position.set(NPC_STAND.x - 0.3, 0.03, NPC_STAND.z); scene.add(runeM);
const npcLight = new THREE.PointLight(0xffa860, 5, 8, 1.8); npcLight.position.set(-10.6, 4.4, -3.6); scene.add(npcLight);

const H = { ghp: $('#ghp canvas'), gmp: $('#gmp canvas'), ghv: $('#ghv'), gmv: $('#gmv'), lvl: $('#lvl span'), xp: $('#xp i'), xpt: $('#xpt'), potc: $('#potc'), pot: $('#pot'), buffs: $('#buffs'), qt: $('#qt'), feed: $('#feed'), toast: $('#toast'),
  prompt: $('#prompt'), ptx: $('#ptx'), zw: $('#zw'), mm: $('#mmc'), bf: $('#bf'), bg: $('#bg'), bv: $('#bv'), wl: $('#wl'), tlv: $('#tlv'), txp: $('#txp i'), tmpf: $('#tmpf'), spd: $('#spd') };
const slotEls = Object.fromEntries(['s1', 's2', 's3'].map(k => { const s = $('.sk.' + k); return [k, { s, cd: s.querySelector('.cd'), ct: s.querySelector('.ct'), mc: s.querySelector('.mc'), was: 0 }]; }));
const potCdEl = H.pot.querySelector('.cd');
const GPAL = { hp: { bg0: '#260605', bg1: '#060101', l0: '#d85a44', l1: '#90140c', l2: '#300303', sw: 'rgba(220,70,45,.18)', bub: 'rgba(255,200,180,.35)', top: 'rgba(255,200,170,.75)', ghost: 'rgba(255,232,205,.42)' },
  mp: { bg0: '#0a1022', bg1: '#020306', l0: '#8a9cc0', l1: '#2a3a6c', l2: '#070b1e', sw: 'rgba(120,135,180,.2)', bub: 'rgba(200,208,230,.32)', top: 'rgba(200,208,230,.7)', ghost: 'rgba(215,220,236,.35)' } };
const ghost = { hp: 1, mp: 1, hpT: 0, mpT: 0 };
function drawGlobe(cv, f, gf, pal, t) { const x = cv.getContext('2d'), W = cv.width, R = W / 2; x.clearRect(0, 0, W, W);
  x.save(); x.beginPath(); x.arc(R, R, R - 1, 0, 7); x.clip(); x.fillStyle = icRG(x, R, R * 0.9, R * 0.1, R, [[0, pal.bg0], [1, pal.bg1]]); x.fillRect(0, 0, W, W);
  const wave = (i, lv, amp, ph) => lv + Math.sin(i * 0.035 + t * 2.1 + ph) * amp + Math.sin(i * 0.08 - t * 2.9 + ph) * amp * 0.4;
  const surf = (lv, amp, ph) => { x.beginPath(); x.moveTo(0, W); for (let i = 0; i <= W; i += 6) x.lineTo(i, wave(i, lv, amp, ph)); x.lineTo(W, W); x.closePath(); };
  const lv = W * (1 - f), gl = W * (1 - gf), amp = f > 0.985 || f < 0.015 ? 1 : 3.5;
  if (gf > f + 0.003) { surf(gl, 2, 1.3); x.fillStyle = pal.ghost; x.fill(); }
  if (f > 0.002) { surf(lv, amp, 0); x.fillStyle = icLG(x, 0, lv - 4, 0, W, [[0, pal.l0], [0.22, pal.l1], [1, pal.l2]]); x.fill();
    x.save(); surf(lv, amp, 0); x.clip(); x.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) { const a = t * (0.3 + k * 0.17) + k * 2.1; const cx = R + Math.cos(a) * R * 0.45, cy = R * 1.25 + Math.sin(a * 1.3) * R * 0.35; x.fillStyle = icRG(x, cx, cy, 0, R * 0.6, [[0, pal.sw], [1, 'rgba(0,0,0,0)']]); x.fillRect(0, 0, W, W); }
    x.fillStyle = pal.bub; for (let k = 0; k < 8; k++) { const ph = (t * (0.16 + k * 0.03) + k * 0.37) % 1; const bx = R + Math.sin(k * 7.3 + t * 0.7) * R * 0.55, by = W - ph * (W - lv); x.beginPath(); x.arc(bx, by, 1.6 + (k % 3), 0, 7); x.fill(); }
    x.restore(); x.beginPath(); for (let i = 0; i <= W; i += 6) { const y = wave(i, lv, amp, 0); i ? x.lineTo(i, y) : x.moveTo(i, y); } x.strokeStyle = pal.top; x.lineWidth = 2.2; x.stroke(); }
  x.restore(); x.beginPath(); x.arc(R, R, R, 0, 7); x.fillStyle = icRG(x, R, R, R * 0.55, R, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.72)']]); x.fill();
  x.beginPath(); x.ellipse(R * 0.7, R * 0.52, R * 0.42, R * 0.24, -0.6, 0, 7); x.fillStyle = icLG(x, R * 0.35, R * 0.3, R * 0.95, R * 0.8, [[0, 'rgba(255,255,255,.34)'], [1, 'rgba(255,255,255,0)']]); x.fill();
  x.beginPath(); x.arc(R, R, R * 0.86, 0.35, 1.2); x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 3; x.stroke(); }

// feed + toast
function feed(html, col = '#e6d6b3') { const d = mkEl('div', 'fl', html); d.style.color = col; H.feed.appendChild(d); while (H.feed.children.length > 6) H.feed.firstChild.remove(); setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 650); }, 4200); }
const toastQ = []; let toastBusy = false;
function toast(h, p, rw) { toastQ.push([h, p, rw]); if (!toastBusy) nextToast(); }
function nextToast() { const t = toastQ.shift(); if (!t) { toastBusy = false; document.body.classList.remove('toasting'); return; } toastBusy = true; document.body.classList.add('toasting'); const d = mkEl('div', 'ts', `<div class="rays"></div><h3>${t[0]}</h3><p>${t[1]}</p>${t[2] ? `<div class="rw">${t[2]}</div>` : ''}`); H.toast.innerHTML = ''; H.toast.appendChild(d);
  setTimeout(() => { d.classList.add('out'); setTimeout(() => { d.remove(); nextToast(); }, 600); }, 2900); }

// buffs
function renderBuffs() { H.buffs.innerHTML = ''; for (const b of BUFFS) { const d = mkEl('div', 'bf' + (BUFF_DEF[b.k].debuff ? ' debuff' : ''), '<i></i><b></b>'); d.style.backgroundImage = `url(${skillIcon(b.k)})`; d.dataset.buff = b.k; b.el = d; H.buffs.appendChild(d); } }
// quest tracker
function renderTracker() { H.qt.innerHTML = ''; let n = 0; for (const Q of QUESTS) { const s = qState(Q.id); if (s.st !== 'active' || n >= 3) continue; n++;
  const d = mkEl('div', 'qq', `<h4>${Q.n}</h4>` + Q.obj.map((o, i) => `<div class="qo${s.p[i] >= o.need ? ' done' : ''}">${o.t}${o.need > 1 ? `<span class="num">${s.p[i]}/${o.need}</span>` : ''}</div>`).join('')); H.qt.appendChild(d); } }

// minimap
const mmx = H.mm.getContext('2d'); let mmT = 0;
function drawMinimap() { const x = mmx, W = 320, C = W / 2, S = C / 26; const pp = player.pos; const w2m = (wx, wz) => [C + (wx - pp.x) * S, C + (wz - pp.z) * S];
  x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(C, C, C, 0, 7); x.clip(); x.fillStyle = '#07090b'; x.fillRect(0, 0, W, W);
  const [ax, az] = w2m(0, 0); x.beginPath(); x.arc(ax, az, ARENA * S, 0, 7); x.fillStyle = icRG(x, ax, az, ARENA * S * 0.2, ARENA * S, [[0, '#2a2a22'], [1, '#1b1c18']]); x.fill(); x.strokeStyle = 'rgba(200,170,120,.35)'; x.lineWidth = 2; x.stroke();
  x.fillStyle = '#0b0d0c'; for (const t of trees) { const [tx, tz] = w2m(t.x, t.z); if (Math.abs(tx - C) < C + 6 && Math.abs(tz - C) < C + 6) { x.beginPath(); x.arc(tx, tz, 5 * t.s + 2, 0, 7); x.fill(); } }
  x.fillStyle = '#4a463d'; for (const s of solids) { const [sx, sz] = w2m(s.x, s.z); x.beginPath(); x.arc(sx, sz, Math.max(2, s.r * S * 0.8), 0, 7); x.fill(); }
  for (const f of fires) { const [fx, fz] = w2m(f.x, f.z); x.fillStyle = icRG(x, fx, fz, 0, 9, [[0, 'rgba(255,170,60,.9)'], [1, 'rgba(255,120,20,0)']]); x.fillRect(fx - 9, fz - 9, 18, 18); }
  { const [mx, mz] = w2m(MON.x, MON.z); x.save(); x.translate(mx, mz); x.rotate(Math.PI / 4); x.fillStyle = '#e0b766'; x.fillRect(-5, -5, 10, 10); x.strokeStyle = '#000'; x.lineWidth = 1.5; x.strokeRect(-5, -5, 10, 10); x.restore(); }
  { const [nx, nz] = w2m(NPC_POS.x, NPC_POS.z); x.beginPath(); x.arc(nx, nz, 8, 0, 7); x.strokeStyle = '#8fb0ff'; x.lineWidth = 2; x.stroke(); x.beginPath(); x.arc(nx, nz, 4, 0, 7); x.fillStyle = '#cfe0ff'; x.fill(); }
  for (const L of LOOT) { if (L.kind !== 'item') continue; const [lx, lz] = w2m(L.pos.x, L.pos.z); x.save(); x.translate(lx, lz); x.rotate(Math.PI / 4); x.fillStyle = RAR[L.item.rar].c; x.fillRect(-3.5, -3.5, 7, 7); x.restore(); }
  for (const e of enemies) { if (!e.alive) continue; const [ex, ez] = w2m(e.pos.x, e.pos.z); if (e.boss) { const r = 9 + Math.sin(now * 6) * 2; x.beginPath(); x.arc(ex, ez, r, 0, 7); x.fillStyle = '#ff3a1a'; x.fill(); x.strokeStyle = '#ffd28a'; x.lineWidth = 2; x.stroke(); continue; }
    x.beginPath(); x.arc(ex, ez, e.elite ? 5.5 : 3.6, 0, 7); x.fillStyle = e.kind === 'apostate' ? '#d9c7a4' : '#c0281a'; x.fill(); if (e.elite) { x.strokeStyle = '#ffd060'; x.lineWidth = 2; x.stroke(); } }
  const a = player.root.rotation.y; x.save(); x.translate(C, C); x.rotate(-a + Math.PI); x.beginPath(); x.moveTo(0, -11); x.lineTo(7, 8); x.lineTo(0, 4); x.lineTo(-7, 8); x.closePath(); x.fillStyle = '#fff3d6'; x.shadowColor = '#ffcc70'; x.shadowBlur = 10; x.fill(); x.restore();
  x.restore(); x.fillStyle = icRG(x, C, C, C * 0.7, C, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.7)']]); x.fillRect(0, 0, W, W); }

// world-space labels: enemy bars + loot names
const ebPool = new Map(); const tmpV = V3();
function toScreen(p, y) { tmpV.copy(p); tmpV.y += y; tmpV.project(camera); return [(tmpV.x + 1) / 2 * innerWidth, (1 - tmpV.y) / 2 * innerHeight, tmpV.z < 1 && Math.abs(tmpV.x) < 1.1 && Math.abs(tmpV.y) < 1.1]; }
const EH = { templar: 2.15, ghoul: 2.15, apostate: 2.45, knight: 2.3 };
function updateWorldLabels(dt) { const seen = new Set(); const show = SETTINGS.bars && !document.body.classList.contains('cine');
  for (const e of enemies) { if (!e.alive || e.boss || e.st === 'spawn' && e.stT < 0.8) continue; if (!(e.hp < e.maxHp || e.elite)) continue; if (!show) continue;
    const [sx, sy, vis] = toScreen(e.pos, (EH[e.kind] || 2.2) * (e.model.scale.x / (e.tp.k || 1))); if (!vis) continue; seen.add(e);
    let b = ebPool.get(e); if (!b) { b = { el: mkEl('div', 'eb' + (e.elite ? ' elite' : ''), `${e.elite ? `<div class="nm" style="color:#f4c860">${e.disp}</div>` : ''}<div class="br"><div class="g"></div><div class="f"></div></div>`) }; b.f = b.el.querySelector('.f'); b.g = b.el.querySelector('.g'); H.wl.appendChild(b.el); ebPool.set(e, b); }
    const f = Math.max(0, e.hp / e.maxHp); b.f.style.width = (f * 100).toFixed(1) + '%'; b.g.style.width = (f * 100).toFixed(1) + '%'; b.el.style.transform = `translate3d(${sx.toFixed(1)}px,${(sy - 16).toFixed(1)}px,0)`; }
  for (const [e, b] of ebPool) if (!seen.has(e)) { b.el.remove(); ebPool.delete(e); }
  const labs = []; for (const L of LOOT) { const [sx, sy, vis] = toScreen(L.pos, 0.85); if (!L.lab) { L.lab = mkEl('div', 'loot' + (L.kind === 'item' ? ' r' + L.item.rar : ''), L.kind === 'gold' ? `<span class="coin"></span>${fmt(L.amt)} Gold` : L.kind === 'potion' ? 'Healing Draught' : L.item.name);
      L.lab.style.setProperty('--lc', L.kind === 'item' ? RAR[L.item.rar].c : L.kind === 'gold' ? '#f0d38b' : '#ff8a6a'); L.lab.onpointerdown = ev => { ev.stopPropagation(); ev.preventDefault(); if (L.pos.distanceTo(player.pos) < 1.6) pickLoot(L); else walkTo = L; uiSnd.click(); }; H.wl.appendChild(L.lab); }
    L.lab.style.display = vis && !document.body.classList.contains('cine') ? '' : 'none'; if (vis) labs.push([L, sx, sy]); }
  labs.sort((a, b) => a[2] - b[2]); const placed = [];
  for (const [L, sx, sy0] of labs) { const w = L.w || (L.w = L.lab.offsetWidth) || 90, h = 22; let sy = sy0; for (let k = 0; k < 8; k++) { const hit = placed.find(p => Math.abs(p[0] - sx) < (p[2] + w) / 2 && Math.abs(p[1] - sy) < h); if (!hit) break; sy = hit[1] - h; }
    placed.push([sx, sy, w]); L.lab.style.transform = `translate3d(${(sx - w / 2).toFixed(1)}px,${(sy - h).toFixed(1)}px,0)`; } }

// portraits: rendered straight into the main canvas (same lights, fog, tone-mapping), copied out, then the frame is drawn over them
const portCam = new THREE.PerspectiveCamera(30, 190 / 276, 0.2, 60); let portT = 0;
function renderPortrait(cv, cw, ch, pos, look, fov) { const pr = renderer.getPixelRatio(), dc = renderer.domElement; portCam.fov = fov; portCam.aspect = cw / ch; portCam.updateProjectionMatrix(); portCam.position.copy(pos); portCam.lookAt(look);
  const hid = [...enemies.map(e => e.root), ...LOOT.map(l => l.g)].filter(o => o.visible); hid.forEach(o => o.visible = false); const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(null); renderer.setViewport(0, 0, cw, ch); renderer.setScissor(0, 0, cw, ch); renderer.setScissorTest(true);
  renderer.render(scene, portCam); renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); renderer.shadowMap.autoUpdate = au; hid.forEach(o => o.visible = true);
  const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(dc, 0, dc.height - Math.round(ch * pr), Math.round(cw * pr), Math.round(ch * pr), 0, 0, cv.width, cv.height); }
function uiPreRender() { if (performance.now() - portT < 50) return; let did = false;
  if (openP.has('inv')) { const f = player.fwd(), a = Math.sin(performance.now() / 2600) * 0.5; const d = V3(f.x * Math.cos(a) - f.z * Math.sin(a), 0, f.x * Math.sin(a) + f.z * Math.cos(a));
    renderPortrait($('#dollc'), 172, 250, player.pos.clone().addScaledVector(d, 4.2).add(V3(0, 1.45, 0)), player.pos.clone().add(V3(0, 1.0, 0)), 30); did = true; }
  if (openP.has('dlg')) { const t = performance.now() / 3000; renderPortrait($('#dlgc'), 120, 120, V3(NPCCAM.x + Math.sin(t) * 0.12, NPCCAM.y, NPCCAM.z + Math.cos(t) * 0.3), NPCLOOK, 28); did = true; }
  if (did) portT = performance.now(); }

// title camera
let titleOn = false; const titleLook = V3(0, 1.4, -4);
function titleCamera() { const t = performance.now() / 1000 * 0.05 + 2.2; camera.position.set(Math.sin(t) * 15, 4.2 + Math.sin(t * 1.7) * 0.6, -4 + Math.cos(t) * 15); camera.lookAt(titleLook); if (Math.abs(camera.fov - 42) > 0.01) { camera.fov = 42; camera.updateProjectionMatrix(); } }

// ---------------- per-frame HUD
let hudT = 0, lastMana = 100;
function uiFrame(dt, paused) {
  if (titleOn) titleCamera();
  grade.uniforms.pause.value += ((paused && !openP.has('dead') ? 1 : 0) - grade.uniforms.pause.value) * Math.min(1, dt * 8);
  if (uiDirty.all) { uiDirty.all = false; uiDirty.hud = uiDirty.buffs = uiDirty.quests = uiDirty.inv = uiDirty.stats = uiDirty.skills = true; }
  if (!paused && started) { updateLoot(dt); bossPhases(); }
  runeM.rotation.y += dt * 0.15; { const T = performance.now(); runeM.material.opacity = 0.36 + 0.1 * Math.sin(T / 700); npcLight.intensity = 4.6 + Math.sin(T / 90) * 0.35 + Math.sin(T / 37) * 0.25; }
  const Pl = player, hf = Pl.hp / Pl.maxHp, mf = Pl.mana / ST.maxMana, tt = performance.now() / 1000;
  // ghosts lag behind sudden drops
  if (hf < ghost.hp) { if (ghost.hpT <= 0) ghost.hpT = 0.45; ghost.hpT -= dt; if (ghost.hpT <= 0) ghost.hp = Math.max(hf, ghost.hp - dt * 0.6); } else { ghost.hp = hf; ghost.hpT = 0; }
  if (mf < ghost.mp) { ghost.mp = Math.max(mf, ghost.mp - dt * 0.5); } else ghost.mp = mf;
  drawGlobe(H.ghp, hf, ghost.hp, GPAL.hp, tt); if (!IS_TOUCH) drawGlobe(H.gmp, mf, ghost.mp, GPAL.mp, tt + 3);
  H.ghv.textContent = `${fmt(Pl.hp)} / ${fmt(Pl.maxHp)}`; H.gmv.textContent = `${fmt(Pl.mana)} / ${fmt(ST.maxMana)}`; H.tmpf.style.width = (mf * 100).toFixed(1) + '%';
  const xf = PS.xp / xpNeed(PS.level); H.xp.style.width = H.txp.style.width = (xf * 100).toFixed(2) + '%'; H.xpt.textContent = `LEVEL ${PS.level} · ${fmt(PS.xp)} / ${fmt(xpNeed(PS.level))} XP`; H.lvl.textContent = PS.level; H.tlv.textContent = 'LEVEL ' + PS.level;
  for (const k in slotEls) { const o = slotEls[k], cd = Pl.cds[k], CD = Pl.CD[k] || 1; o.cd.style.setProperty('--p', (cd > 0 ? cd / CD * 100 : 0).toFixed(1) + '%'); o.ct.textContent = cd > 0 ? (cd >= 1 ? Math.ceil(cd) : cd.toFixed(1)) : '';
    const c = skillCost(k); o.mc.textContent = c; o.s.classList.toggle('nomana', Pl.mana < c); if (o.was > 0 && cd <= 0) { o.s.classList.remove('ready'); void o.s.offsetWidth; o.s.classList.add('ready'); } o.was = cd; }
  H.potc.textContent = PS.potions; H.pot.classList.toggle('nomana', PS.potions <= 0); potCdEl.style.setProperty('--p', (potCd > 0 ? potCd / 1.2 * 100 : 0).toFixed(1) + '%');
  H.spd.textContent = PS.pts; $('.mb.skl').classList.toggle('on', PS.pts > 0); $('.mb.menu').classList.toggle('on', IS_TOUCH && PS.pts > 0); $('.mb.menu .dot').textContent = PS.pts;
  if (uiDirty.buffs) { uiDirty.buffs = false; renderBuffs(); } for (const b of BUFFS) if (b.el) { b.el.querySelector('i').style.setProperty('--p', ((1 - b.t / b.dur) * 100).toFixed(1) + '%'); b.el.querySelector('b').textContent = b.t >= 10 ? Math.ceil(b.t) + 's' : b.t.toFixed(1); }
  if (uiDirty.quests) { uiDirty.quests = false; renderTracker(); if (openP.has('quest')) renderQuestLog(); }
  if (uiDirty.stats && openP.has('char')) renderChar(); uiDirty.stats = false;
  if (uiDirty.skills && openP.has('skill')) renderSkills(); uiDirty.skills = false;
  if (uiDirty.inv && openP.has('inv')) renderInv(); if (uiDirty.inv && openP.has('shop')) renderShop(); uiDirty.inv = false;
  $('#mm').style.display = SETTINGS.minimap ? '' : 'none'; mmT -= dt; if (SETTINGS.minimap && mmT <= 0) { mmT = 1 / 15; drawMinimap(); }
  const alive = enemies.filter(e => e.alive).length; H.zw.textContent = !started ? 'The vigil begins' : wave === 0 ? 'The vigil begins' : (alive + waveLeft > 0 ? `${ordinal(wave)} Tolling · ${alive + waveLeft} remain` : 'The bell gathers breath…');
  if (boss) { const f = Math.max(0, boss.hp / boss.maxHp); H.bf.style.width = (f * 100).toFixed(2) + '%'; H.bg.style.width = (f * 100).toFixed(2) + '%'; H.bv.textContent = `${fmt(Math.max(0, boss.hp))} / ${fmt(boss.maxHp)}`; }
  const near = started && !paused && Pl.st !== 'dead' && Pl.pos.distanceTo(NPC_POS) < 3.6; H.prompt.classList.toggle('on', near); if (near) H.ptx.textContent = 'Speak with the Stone King';
  updateWorldLabels(dt);
  vignHit = Math.max(0, vignHit - dt * 2.5); const low = hf < 0.3 && Pl.st !== 'dead' ? 0.35 + 0.15 * Math.sin(now * 6) : 0; $('#vign').style.boxShadow = `inset 0 0 170px 50px rgba(140,0,0,${Math.max(vignHit * .6, low).toFixed(2)})`;
  if (banT > 0) { banT -= dt; if (banT <= 0) banEl.style.opacity = 0; }
  if (started && !paused) { hudT += dt; if (hudT > 30) { hudT = 0; save(); } }
}
function uiResize() { const base = IS_TOUCH ? clamp(Math.min(innerWidth / 900, innerHeight / 480), 0.62, 1.1) : clamp(Math.min(innerWidth / 1280, innerHeight / 760), 0.62, 1.2); document.documentElement.style.setProperty('--ui', (base * SETTINGS.uiScale).toFixed(3)); }
addEventListener('resize', uiResize); uiResize();

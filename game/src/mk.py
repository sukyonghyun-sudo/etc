import os,sys
D=os.path.dirname(os.path.abspath(__file__)); J=lambda f: os.path.join(D,f)
OUT=sys.argv[1] if len(sys.argv)>1 else 'index.html'
src=open(J('old_index.html')).read().split('\n')
L=lambda a,b:'\n'.join(src[a-1:b])
t=open(J('tpl.html')).read()
inp=L(427,445).replace("stick.x = x; stick.y = y;","const sl = Math.hypot(x, y), sm2 = sl < 0.12 ? 0 : Math.min(1, (sl - 0.12) / 0.4) / sl; stick.x = x * sm2; stick.y = y * sm2;").replace("if (IS_TOUCH) { stickEl.style.display = 'block'; document.getElementById('btns').style.display = 'block'; document.getElementById('keys').style.display = 'none'; }\n","").replace("querySelectorAll('.b')","querySelectorAll('.sk')")
# keys are read by position (e.code), so they work whatever the keyboard language or input method is; held keys are dropped when the window loses focus
a="addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (!keys.has(k)) pressed.add(k); keys.add(k);"; assert inp.count(a)==1; inp=inp.replace(a,"const keyOf = e => { const c = e.code || ''; return /^Key[A-Z]$/.test(c) ? c[3].toLowerCase() : /^Digit\\d$/.test(c) ? c[5] : c === 'Space' ? ' ' : (e.key || '').toLowerCase(); };\naddEventListener('keydown', e => { const fa = document.activeElement; if (fa && fa.tagName === 'BUTTON' && fa.closest('#hud')) { fa.blur(); if (e.code === 'Space' || e.code === 'Enter') e.preventDefault(); } const k = keyOf(e); if (!keys.has(k)) pressed.add(k); keys.add(k);")
a="addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));"; assert inp.count(a)==1; inp=inp.replace(a,"addEventListener('keyup', e => keys.delete(keyOf(e)));\naddEventListener('blur', () => keys.clear()); document.addEventListener('visibilitychange', () => keys.clear());   // a key held while the window loses focus never sends its keyup")
t=t.replace('{{SCATTERFN}}',L(185,206)).replace('{{FX}}',L(249,311).replace('function puff(pos, n, spread = 1.5, life = 0.9) {','function puffFlat(pos, n, spread = 1.5, life = 0.9) {').replace('function ringFX(p, c, r0, r1, life = 0.5, w = 0.08) {','function ringFX(p, c, r0, r1, life = 0.5, w = 0.08) { return; ').replace('function discFX(p, c, r, life = 0.35) {','function discFX(p, c, r, life = 0.35) { return; ')+'\n'+open(J('smoke_block.js')).read()).replace('{{INPUT}}',inp)
t=t.replace('o.scale.set(1.5 * big * pop, 0.75 * big * pop, 1)','o.scale.set(0.9 * big * pop, 0.45 * big * pop, 1)')
a="x.font = 'bold 78px Georgia, serif'; x.textAlign = 'center'; x.lineWidth = 10; x.strokeStyle = 'rgba(10,5,2,.9)';"; assert t.count(a)==1; t=t.replace(a,"x.font = '700 74px Cinzel, Georgia, serif'; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 7; x.strokeStyle = 'rgba(8,5,3,.92)';")
a="function dmgNum(p, val, col = '#f4ecd8', big = 1) {"; assert t.count(a)==1; t=t.replace(a,a+" if (!SETTINGS.nums) return;")
# damage numbers that land on top of each other step up and aside instead of stacking into a blot
a="const ox = (RS() - .5) * 0.8, base = p.clone().add(V3(ox, 2.2, 0)); s.position.copy(base);"; assert t.count(a)==1; t=t.replace(a,"const ox = (RS() - .5) * 0.8, base = p.clone().add(V3(ox, 2.2, 0)); { let lane = 0; for (let i = _dnum.length - 1; i >= 0; i--) { const q = _dnum[i]; if (now - q.t > 0.4 || now < q.t) { _dnum.splice(i, 1); continue; } if (Math.abs(q.x - base.x) < 1.3 && Math.abs(q.z - base.z) < 1.6) lane = Math.max(lane, q.l + 1); } lane %= 5; _dnum.push({ x: base.x, z: base.z, t: now, l: lane }); base.y += lane * 0.5; if (lane) base.x += lane & 1 ? 0.5 : -0.5; } s.position.copy(base);")
a="function dmgNum(p, val, col = '#f4ecd8', big = 1) {"; assert t.count(a)==1; t=t.replace(a,"const _dnum = [];\n"+a)
a="gl_PointSize = (1.4 + (1.0-a)*2.2) * scale / -mv.z; gl_Position=projectionMatrix*mv; }"; assert t.count(a)==1; t=t.replace(a,"float ps = 1.4 + (1.0-a)*2.2; gl_PointSize = ps * scale / -mv.z; gl_Position=projectionMatrix*mv; vec4 pb = projectionMatrix * vec4(mv.xy, min(mv.z + ps * 0.4, -0.2), 1.); gl_Position.z = pb.z / pb.w * gl_Position.w; }")   # dust puffs: depth taken nearer than the centre, so the floor does not cut them along a straight line
css=open(J('fonts.css') if os.path.exists(J('fonts.css')) else J('../fonts/fonts.css')).read()+open(J('ui.css')).read()
ui='\n'.join(open(J(f)).read() for f in ['ui_icons.js','ui_sys.js','ui_hud.js','ui_panels.js'])
t=t.replace('{{CSS}}',css).replace('{{HTML}}',open(J('ui.html')).read()).replace('{{UI}}',ui)
assert '{{' not in t.replace('${{','')
open(OUT,'w').write(t)
print(len(t))

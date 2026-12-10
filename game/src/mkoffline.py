# Offline build: one HTML file that runs by double-click (file://), no server, no network. PC models only (the phone set is left out).
# usage: python mkoffline.py [pubDir built by mkpub.py] [out.html]
import os, re, sys, base64, json
D = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(D)
PUB = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(G, 'pub')); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(G, 'AshenVale_offline.html')
t = open(os.path.join(PUB, 'index.html'), encoding='utf-8').read()
def rep(a, b):
    global t; assert t.count(a) == 1, a[:80]; t = t.replace(a, b)
rep("const s = await (await fetch(A + f + '.txt')).text();", "const s = document.getElementById('av:' + f).textContent;")
rep("const t = await tl.loadAsync(A + 'tex/' + f);", "const t = await tl.loadAsync(document.getElementById('av:tex/' + f).textContent);")
rep("const MOB = (IS_TOUCH && !HQ) || Q.has('mob');", "const MOB = false;")
# offline build only: a shorter header and a smaller credit window
rep("<h3>3D models <span>Sketchfab · CC BY 4.0 · modified</span></h3>", "<h3>Sketchfab <span>CC BY 4.0 · modified</span></h3>")
rep("width:380px;padding:0 9px 9px", "width:316px;padding:0 7px 7px")
rep("#cbox .say{font-family:var(--fb);font-size:15.5px;font-weight:700;line-height:1.32;", "#cbox .say{font-family:var(--fb);font-size:13px;font-weight:700;line-height:1.3;")
rep("#cbox .pg{padding:11px 15px 9px;", "#cbox .pg{padding:8px 12px 6px;")
rep("font-style:italic;font-weight:600;font-size:13px;color:#5d4428}", "font-style:italic;font-weight:600;font-size:11.5px;color:#5d4428}")
im = re.search(r'<script type="importmap">.*?</script>', t, re.S).group(0); t = t.replace(im, '')
m = re.search(r'<script type="module">(.*?)</script>', t, re.S); main = m.group(1)
# three.js modules: relative imports become bare names, every name maps to a blob made at start-up
libs = {}
for root, _, fs in os.walk(os.path.join(PUB, 'lib')):
    for f in fs:
        rel = os.path.relpath(os.path.join(root, f), os.path.join(PUB, 'lib')).replace(os.sep, '/')
        key = 'three' if rel == 'build/three.module.js' else 'three/core' if rel == 'build/three.core.js' else 'three/addons/' + rel[4:] if rel.startswith('jsm/') else None
        if not key: continue
        src = open(os.path.join(root, f), encoding='utf-8').read()
        def fix(mm):
            s = mm.group(2)
            if s.startswith('.'):
                p = os.path.normpath(os.path.join(os.path.dirname(rel), s)).replace(os.sep, '/')
                s = 'three/core' if p == 'build/three.core.js' else 'three' if p == 'build/three.module.js' else 'three/addons/' + p[4:]
            return mm.group(1) + s + mm.group(3)
        libs[key] = re.sub(r"""(from\s*['"])([^'"]+)(['"])""", fix, src)
used = set(re.findall(r"""from\s*['"](three[^'"]*)['"]""", main))
for k in list(libs): used |= set(re.findall(r"""from\s*['"](three[^'"]*)['"]""", libs[k]))
miss = [u for u in used if u not in libs]; assert not miss, miss
data = []
def emb(key, payload): data.append('<script type="text/plain" id="av:%s">%s</script>' % (key, payload))
for root, _, fs in os.walk(os.path.join(PUB, 'assets')):
    for f in fs:
        rel = os.path.relpath(os.path.join(root, f), os.path.join(PUB, 'assets')).replace(os.sep, '/')
        if rel.startswith('m/'): continue
        p = os.path.join(root, f)
        if rel.endswith('.txt'): emb(rel[:-4], open(p, encoding='ascii').read().strip())
        elif rel.endswith('.webp'): emb(rel, 'data:image/webp;base64,' + base64.b64encode(open(p, 'rb').read()).decode())
for k, s in libs.items(): data.append('<script type="text/plain" id="lib:%s">%s</script>' % (k, s.replace('</script', '<\\/script')))
data.append('<script type="text/plain" id="av-main">%s</script>' % main.replace('</script', '<\\/script'))
boot = ("<script>(() => { const im = { imports: {} }; for (const s of document.querySelectorAll('script[id^=\"lib:\"]')) im.imports[s.id.slice(4)] = URL.createObjectURL(new Blob([s.textContent], { type: 'text/javascript' }));\n"
        "  const a = document.createElement('script'); a.type = 'importmap'; a.textContent = JSON.stringify(im); document.head.append(a);\n"
        "  const m = document.createElement('script'); m.type = 'module'; m.textContent = document.getElementById('av-main').textContent; document.body.append(m); })();</script>")
t = t.replace(m.group(0), '\n'.join(data) + '\n' + boot)
open(OUT, 'w', encoding='utf-8', newline='\n').write(t); print(OUT, round(os.path.getsize(OUT) / 1048576, 1), 'MiB', len(libs), 'libs')

# Artifact build that works straight from the repo layout (Windows or Linux): python mkpub.py [outDir]
# outDir is deleted and rebuilt: keep nothing else in it (QA screenshots go elsewhere).
# Writes outDir/index.html (assets fetched as base64 .txt and decoded in the page), every asset the game loads, the three.js files,
# and manifest.json: the files grouped into batches under the publish size limit (first batch holds index.html).
import os, re, sys, base64, shutil, json
D = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(D)
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(G, 'pub')); LIMIT = 56 * 1024 * 1024
t = open(os.path.join(G, 'index.html'), encoding='utf-8').read(); tpl = open(os.path.join(D, 'tpl.html'), encoding='utf-8').read()
a = "if (Q.has('credits') || window.AV_CRED)"; assert t.count(a) == 1; t = t.replace(a, "if (true)")   # artifact and offline builds are for video: the credit window shows
a = "const loadG = f => gl.loadAsync(A + f);"; assert t.count(a) == 1
t = t.replace(a, "const b64buf = async f => { const s = await (await fetch(A + f + '.txt')).text(); const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };\n"
  "const loadG = async f => gl.parseAsync(await b64buf(f), '');\n"
  "const loadHDR = async f => { const d = new HDRLoader().parse(await b64buf(f)); const x = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type); x.colorSpace = THREE.LinearSRGBColorSpace; x.minFilter = x.magFilter = THREE.LinearFilter; x.generateMipmaps = false; x.flipY = true; x.needsUpdate = true; return x; };")
a = "const loadSnd = f => fetch(A + 'sfx/' + f).then(r => r.arrayBuffer());"; assert t.count(a) == 1; t = t.replace(a, "const loadSnd = f => b64buf('sfx/' + f);")   # sound files travel as base64 like the models
a = "track(new HDRLoader().loadAsync(A + 'tex/misty_pines.hdr'))"; assert t.count(a) == 1; t = t.replace(a, "track(loadHDR('tex/misty_pines.hdr'))")
if os.path.exists(OUT): shutil.rmtree(OUT)
os.makedirs(OUT); open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8', newline='\n').write(t)
files = [('index.html', os.path.join(OUT, 'index.html'))]
def put(rel, data):
    p = os.path.join(OUT, rel.replace('/', os.sep)); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(data); files.append((rel, p))
def b64(rel):
    put('assets/' + rel + '.txt', base64.b64encode(open(os.path.join(G, 'assets', rel.replace('/', os.sep)), 'rb').read()))
names = lambda key: re.findall(r"'([A-Za-z0-9_.]+)'", re.search(r'const ' + key + r' = \[(.*?)\]', tpl, re.S).group(1))
glbs = ['chr2/%s.glb' % n for n in ('warrior', 'stelae', 'king', 'heroanim')] + ['chr3/' + f for f in sorted(os.listdir(os.path.join(G, 'assets', 'chr3'))) if f.endswith('.glb')]
glbs += ['props/%s.glb' % n for n in names('PROPS')] + ['env/%s.glb' % n for n in names('ENV')]
for g in glbs: b64(g); b64('m/' + g)
b64('tex/misty_pines.hdr')
for f in sorted(os.listdir(os.path.join(G, 'assets', 'sfx'))):
    if f.endswith('.mp3'): b64('sfx/' + f)
for n in ('burned_ground_01', 'brown_mud_rocks_01', 'monastery_stone_floor'):
    for s in ('_ch', '_nra', '_1k_ch', '_1k_nra'): put('assets/tex/%s%s.webp' % (n, s), open(os.path.join(G, 'assets', 'tex', n + s + '.webp'), 'rb').read())
for root, _, fs in os.walk(os.path.join(G, 'lib')):
    for f in fs:
        p = os.path.join(root, f); put('lib/' + os.path.relpath(p, os.path.join(G, 'lib')).replace(os.sep, '/'), open(p, 'rb').read())
batches, cur, size = [], [], 0
for rel, p in files:
    n = os.path.getsize(p)
    if cur and (size + n > LIMIT or len(cur) >= 250): batches.append(cur); cur, size = [], 0
    cur.append({'as': rel, 'path': p.replace(os.sep, '/')}); size += n
batches.append(cur)
json.dump(batches, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=0)
tot = sum(os.path.getsize(p) for _, p in files)
print(len(files), 'files', round(tot / 1048576, 1), 'MiB in', len(batches), 'batches:', [(len(b), round(sum(os.path.getsize(x['path']) for x in b) / 1048576, 1)) for b in batches])

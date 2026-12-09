import json, os, sys, urllib.request
o = urllib.request.build_opener(); o.addheaders = [("User-Agent", "asset-fetch/1.0")]; urllib.request.install_opener(o)
out = sys.argv[1]; res = sys.argv[2]
def get(u, p):
    if os.path.exists(p): return
    os.makedirs(os.path.dirname(p), exist_ok=True); urllib.request.urlretrieve(u, p)
for spec in sys.argv[3:]:
    kind, aid = spec.split(':')
    f = json.load(urllib.request.urlopen(f'https://api.polyhaven.com/files/{aid}'))
    if kind == 'm':
        g = f['gltf'][res]['gltf']; d = f'{out}/m/{aid}'
        get(g['url'], f'{d}/{aid}.gltf')
        for path, v in g.get('include', {}).items(): get(v['url'], f'{d}/{path}')
    elif kind == 'h':
        get(f['hdri'][res]['hdr']['url'], f'{out}/h/{aid}.hdr')
    elif kind == 't':
        for m in ['Diffuse', 'nor_gl', 'Rough', 'AO', 'arm']:
            if m in f and res in f[m]:
                fm = f[m][res]; ext = 'jpg' if 'jpg' in fm else 'png'; get(fm[ext]['url'], f'{out}/t/{aid}/{m}.{ext}')
    print('ok', spec, flush=True)

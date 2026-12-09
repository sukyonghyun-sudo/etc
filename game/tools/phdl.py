# usage: python3 phdl.py id [res] -> ph/m/<id>/<id>.gltf + bin + textures
import json,sys,os,urllib.request,ssl
ctx=ssl.create_default_context(cafile='/root/.ccr/ca-bundle.crt')
get=lambda u: urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'asset-fetch/1.0'}),context=ctx,timeout=60).read()
i=sys.argv[1]; res=sys.argv[2] if len(sys.argv)>2 else '1k'
d=json.loads(get('https://api.polyhaven.com/files/'+i)); g=d['gltf'][res]['gltf']
o='ph/m/'+i; os.makedirs(o,exist_ok=True)
open(o+'/'+i+'.gltf','wb').write(get(g['url']))
for p,v in g.get('include',{}).items():
    os.makedirs(os.path.dirname(o+'/'+p) or o,exist_ok=True); open(o+'/'+p,'wb').write(get(v['url']))
info=json.loads(get('https://api.polyhaven.com/info/'+i)); print(i, info.get('name'), list(info.get('authors',{}).keys()), 'tris?', info.get('polycount'))

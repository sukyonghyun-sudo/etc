t=open('index.html').read()
pub=open('pub/index.html').read().split('\n')
b64=[l for l in pub if l.startswith('const b64buf') or l.startswith('const loadHDR')]
assert len(b64)==2
t=t.replace("const loadG = f => gl.loadAsync(A + f);","\n".join([b64[0],"const loadG = async f => gl.parseAsync(await b64buf(f), '');",b64[1]]))
t=t.replace("track(new HDRLoader().loadAsync(A + 'tex/misty_pines.hdr'))","track(loadHDR('tex/misty_pines.hdr'))")
assert 'loadHDR(' in t and 'parseAsync' in t
open('pub/index.html','w').write(t)
print('pub built')

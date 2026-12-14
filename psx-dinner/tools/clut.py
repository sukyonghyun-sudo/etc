# PS1식 텍스처 변환: CLUT 팔레트(16/256색) + 15비트 색(채널당 5비트) → 내장 glTF JSON
import sys, json, struct, base64, io
from PIL import Image
def ps1(img, colors):
    img = img.convert('RGB')
    # 15비트 색으로 먼저 깎고(채널 32단계), 그 다음 팔레트 양자화 (텍스처 안에는 디더링 없음)
    img = img.point(lambda v: (v >> 3) << 3 | (v >> 5))
    q = img.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    pal = q.getpalette()[:colors * 3]
    q.putpalette([((v >> 3) << 3) | (v >> 5) for v in pal])
    out = io.BytesIO(); q.save(out, 'PNG', optimize=True); return out.getvalue()
src, dst, colors = sys.argv[1], sys.argv[2], int(sys.argv[3])
b = open(src, 'rb').read(); off = 12; js = binb = None
while off < len(b):
    ln, typ = struct.unpack('<II', b[off:off+8]); d = b[off+8:off+8+ln]; off += 8+ln
    if typ == 0x4E4F534A: js = json.loads(d)
    elif typ == 0x004E4942: binb = d
imgviews = {im['bufferView']: im for im in js.get('images', []) if 'bufferView' in im}
new = bytearray()
for i, bv in enumerate(js['bufferViews']):
    data = binb[bv.get('byteOffset', 0): bv.get('byteOffset', 0) + bv['byteLength']]
    if i in imgviews:
        data = ps1(Image.open(io.BytesIO(data)), colors); imgviews[i]['mimeType'] = 'image/png'
    while len(new) % 4: new.append(0)
    bv['byteOffset'] = len(new); bv['byteLength'] = len(data); new += data
js['buffers'][0]['byteLength'] = len(new)
for t in js.get('textures', []):
    ext = t.get('extensions', {}).pop('EXT_texture_webp', None)
    if ext: t['source'] = ext['source']
    if 'extensions' in t and not t['extensions']: del t['extensions']
for k in ('extensionsUsed', 'extensionsRequired'):
    if k in js:
        js[k] = [e for e in js[k] if e != 'EXT_texture_webp']
        if not js[k]: del js[k]
js['buffers'][0]['uri'] = 'data:application/octet-stream;base64,' + base64.b64encode(bytes(new)).decode()
open(dst, 'w').write(json.dumps(js, separators=(',', ':')))
print(dst, len(imgviews), 'textures', colors, 'colors')

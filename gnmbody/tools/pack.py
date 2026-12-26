"""Copies the page into a folder for hosts that serve only text files: python pack.py <out folder>
The model goes in as base64 in JSON (one string per line) and the page is told so by data-pack on <html>."""
import base64, json, pathlib, shutil, sys

here = pathlib.Path(__file__).resolve().parent.parent; out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
for d in ('js', 'vendor'): shutil.copytree(here / d, out / d, dirs_exist_ok=True)
shutil.copy(here / 'shapes.json', out)
page = (here / 'index.html').read_text(encoding='utf8'); assert page.count('<html lang="ko">') == 1
(out / 'index.html').write_text(page.replace('<html lang="ko">', '<html lang="ko" data-pack="text">'), encoding='utf8')
for f in ('gnm_body.glb', 'shapes.bin'):
    b = (here / f).read_bytes(); n = 49152
    (out / (f + '.json')).write_text('[' + ',\n'.join(json.dumps(base64.b64encode(b[i:i + n]).decode()) for i in range(0, len(b), n)) + ']')

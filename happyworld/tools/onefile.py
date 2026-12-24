"""Folds the whole game into one index.html that runs from any address, or by double-clicking it.

usage: python3 tools/onefile.py ../index.html
"""
import base64, os, re, sys
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game'); rd = lambda p: open(os.path.join(G, p), encoding='utf8').read(); b64 = lambda p: base64.b64encode(open(os.path.join(G, p), 'rb').read()).decode()


def swap(s, a, b):
    if s.count(a) != 1: raise SystemExit(f'expected exactly one {a!r}, found {s.count(a)}')
    return s.replace(a, b)


def module(p):
    s = rd(p); names = re.findall(r'^export (?:async )?(?:const|class|function) (\w+)', s, re.M); s = re.sub(r'^import .*$', '', s, flags=re.M); s = re.sub(r'^export ', '', s, flags=re.M)
    return f"const {{ {', '.join(names)} }} = (() => {{\n{s}\nreturn {{ {', '.join(names)} }};\n}})();\n" if names else f'{{\n{s}\n}}\n'


files = sorted(os.path.relpath(os.path.join(d, f), G).replace(os.sep, '/') for d, _, fs in os.walk(G) for f in fs); data = [p for p in files if p.endswith(('.json', '.webp', '.mp3')) and p != 'img/sign.webp']; page = rd('index.html')
page = swap(page, 'src="img/sign.webp"', f'src="data:image/webp;base64,{b64("img/sign.webp")}"')
body = "const held = u => document.getElementById('f:' + u)?.textContent, bytes = u => Uint8Array.from(atob(held(u)), c => c.charCodeAt(0)).buffer;\nconst fetch = async u => ({ ok: held(u) != null, json: async () => JSON.parse(held(u)), arrayBuffer: async () => bytes(u) });   // everything is already in this page\n" + module('engine.js') + module('puppets.js') + module('show.js') + module('last.js') + module('opening.js') + module('game.js')
body = swap(body, 'i.src = u; }', "i.src = 'data:image/webp;base64,' + held(u); }")
if '</script' in body.lower(): raise SystemExit('script end inside a module')
pack = ''.join(f'<script type="text/plain" id="f:{p}">' + (rd(p).replace('</', '<\\/') if p.endswith('.json') else b64(p)) + '</script>\n' for p in data)
wait = "<script>{ const b = document.getElementById('load').firstElementChild, t = setInterval(() => { const n = document.querySelectorAll('script[id^=\"f:\"]').length; b.style.width = n / %d * 95 + '%%'; if (document.readyState !== 'loading') clearInterval(t); }, 120); }</script>\n" % len(data)
page = swap(page, '<script type="module" src="game.js"></script>', wait + pack + '<script type="module">\n' + body + '</script>')
page = page.replace('<!DOCTYPE html>', '<!DOCTYPE html>\n<!-- built from happyworld/game by happyworld/tools/onefile.py; edit the sources, not this file -->', 1)
open(sys.argv[1], 'w', encoding='utf8').write(page); print(sys.argv[1], round(len(page.encode()) / 1e6, 1), 'MB,', len(data), 'files inside')

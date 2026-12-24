"""Writes game/list.js: how heavy every file is, unpacked and on the wire, so that the loading bar can tell the truth.
usage: python3 tools/weigh.py        after pack.py, whenever a file in game/3d or a script of a show has changed"""
import glob, gzip, json, os
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game')
S = {}
for f in sorted(glob.glob('**/*.json', root_dir=G, recursive=True) + glob.glob('3d/**/*.webp', root_dir=G, recursive=True)):
    b = open(os.path.join(G, f), 'rb').read(); S[f] = [len(b), len(gzip.compress(b, 6, mtime=0)) if f.endswith('.json') else len(b)]
with open(os.path.join(G, 'list.js'), 'w') as o:
    o.write('// written by tools/weigh.py: how heavy each file is, unpacked and as it travels; and which cloth lies on which shelf\nexport const CLOTH = ' + json.dumps(json.load(open(os.path.join(G, '3d/look.json')))['cloth']) + ';\nexport const SIZE = {\n' + ',\n'.join(f"  '{k}': {v}" for k, v in S.items()) + '\n};\n')
print(len(S), 'files,', round(sum(v[1] for v in S.values()) / 1e6, 1), 'MB on the wire')

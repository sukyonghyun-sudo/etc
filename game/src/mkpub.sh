#!/bin/bash
# Rebuild the artifact copy in pub/: index.html with base64 loaders, and every asset the game loads (glb/hdr as base64 .txt, webp as-is).
set -e; cd "$(dirname "$0")"
python3 build_pub.py
rm -rf pub/assets; mkdir -p pub/assets/{chr2,chr3,props,env,tex} pub/assets/m/{chr2,chr3,props,env}
b() { base64 -w0 "assets/$1" > "pub/assets/$1.txt"; case "$1" in *.glb) base64 -w0 "assets/m/$1" > "pub/assets/m/$1.txt";; esac; }
for n in warrior stelae king; do b chr2/$n.glb; done
for f in assets/chr3/*.glb; do b chr3/$(basename $f); done
for n in $(python3 -c "import re; s=open('tpl.html').read(); print(' '.join(re.findall(r\"'([a-z0-9]+)'\", re.search(r'const PROPS = \[(.*?)\]', s, re.S).group(1))))"); do b props/$n.glb; done
for n in $(python3 -c "import re; s=open('tpl.html').read(); print(' '.join(re.findall(r\"'([a-z0-9_.]+)'\", re.search(r'const ENV = \[(.*?)\]', s, re.S).group(1))))"); do b env/$n.glb; done
b tex/misty_pines.hdr
for n in burned_ground_01 brown_mud_rocks_01 monastery_stone_floor; do cp assets/tex/${n}_ch.webp assets/tex/${n}_nra.webp assets/tex/${n}_1k_ch.webp assets/tex/${n}_1k_nra.webp pub/assets/tex/; done
rm -rf pub/lib && cp -r lib pub/lib
find pub -type f | wc -l; du -sh pub

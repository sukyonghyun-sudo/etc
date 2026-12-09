#!/bin/bash
# usage: sfdl.sh uid name  -> props_dl/name.glb (+ name.json license info)
u=$1; n=$2; D=/tmp/claude-0/s/912867456068/scratchpad/props_dl
curl -s "https://api.sketchfab.com/v3/models/$u" > $D/$n.json
python3 -c "import json; d=json.load(open('$D/$n.json')); print('$n |', d.get('name'), '|', d['user']['displayName'], '|', d['license']['label'] if d.get('license') else None, '| faces', d.get('faceCount'))"
url=$(curl -s "https://api.sketchfab.com/v3/models/$u/download" | python3 -c "import json,sys; d=json.load(sys.stdin); print((d.get('glb') or {}).get('url',''))")
[ -n "$url" ] && curl -s -o $D/$n.glb "$url" && ls -la $D/$n.glb | awk '{print "  size", $5}' || echo "  no glb"

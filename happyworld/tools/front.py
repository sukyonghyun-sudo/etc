"""How high the three tall ones stand, so that nothing below the sleeves shows: python tools/front.py game/3d
Run it whenever the friends are made again; then tools/pack.py. The low wall and its flowers are in tools/felt.py, wall()."""
import sys, json
D = sys.argv[1]; SPOT = dict(band=.72, chuk=.70, nugu=.72)
for n, y in SPOT.items(): j = json.load(open(f'{D}/{n}.json')); j['spot'][1] = y; json.dump(j, open(f'{D}/{n}.json', 'w'))

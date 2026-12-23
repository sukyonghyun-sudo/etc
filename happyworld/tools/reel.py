"""All the voices of one episode on one reel: python tools/reel.py e1   voice/e1/*.mp3 -> game/snd/e1.mp3 (one after another) and where each begins, in game/snd/e1.json"""
import sys, os, glob, json
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); e = sys.argv[1]; J, o = {}, 0
with open(f'{R}/game/snd/{e}.mp3', 'wb') as w:
    for f in sorted(glob.glob(f'{R}/voice/{e}/*.mp3')): b = open(f, 'rb').read(); w.write(b); J[os.path.basename(f)[:-4]] = [o, len(b)]; o += len(b)
json.dump(J, open(f'{R}/game/snd/{e}.json', 'w'), separators=(',', ':')); print(len(J), 'voices', o // 1000, 'KB')

# bake_icons.py <atlas.png> <out.webp>: lifts the photographs a little (they are seen at 38-80 px on a near-black cell) and packs them
import sys
from PIL import Image, ImageFilter
import numpy as np
a = np.asarray(Image.open(sys.argv[1]).convert('RGBA')).astype(np.float32) / 255
c = a[..., :3]; c = np.clip(c, 0, 1) ** 0.86 * 1.1
o = np.dstack([np.clip(c, 0, 1), a[..., 3]])
im = Image.fromarray((o * 255 + 0.5).astype(np.uint8), 'RGBA'); s = im.filter(ImageFilter.UnsharpMask(1.1, 55, 2)); s.putalpha(im.getchannel('A'))
s.save(sys.argv[2], quality=80, method=6, alpha_quality=85)
import os; print(sys.argv[2], im.size, os.path.getsize(sys.argv[2]))

# contact sheet: python gt_sheet.py out.png cols scale label1=file1 label2=file2 ...
import sys
from PIL import Image, ImageDraw
out, cols, sc = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]); items = [a.split('=', 1) for a in sys.argv[4:]]
ims = [(l, Image.open(f).convert('RGB')) for l, f in items]; w = int(ims[0][1].width * sc); h = int(ims[0][1].height * sc); rows = (len(ims) + cols - 1) // cols
S = Image.new('RGB', (cols * w, rows * h), (20, 20, 20)); d = ImageDraw.Draw(S)
for i, (l, im) in enumerate(ims):
    x, y = (i % cols) * w, (i // cols) * h; S.paste(im.resize((w, h), Image.LANCZOS), (x, y)); d.rectangle([x, y, x + 8 + 7 * len(l), y + 16], fill=(0, 0, 0)); d.text((x + 4, y + 2), l, fill=(255, 230, 120))
S.save(out); print('sheet', out, S.size)

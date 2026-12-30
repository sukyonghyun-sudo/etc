# Korean UI font (2026-12-11, user DM 14:53/17:19: all text in Korean with a fitting font). Nanum Myeongjo (SIL OFL 1.1, Google Fonts repo ofl/nanummyeongjo)
# subset to the Hangul and Korean punctuation that the game's source text uses, as WOFF2 in game/src/fonts_ko.css (inlined by mk.py after fonts.css).
# Latin letters and digits keep Cinzel / Cormorant Garamond: the Korean face only fills in the glyphs those lack. Re-run after changing UI text.
# usage: python kfont.py [font dir]     (fonts kept outside the repo, default D:/claude-work/_tools/fonts)
import sys, os, re, base64, io
from fontTools import subset
from fontTools.ttLib import TTFont
FD = sys.argv[1] if len(sys.argv) > 1 else 'D:/claude-work/_tools/fonts'; SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src')
txt = ''.join(open(os.path.join(SRC, f), encoding='utf-8').read() for f in ['ui.html', 'film.js', 'ui_sys.js', 'ui_hud.js', 'ui_panels.js', 'ui_pad.js', 'ui_icons.js','boss.js', 'fall.js', 'strikes.js', 'slam.js', 'smash.js', 'wax.js', 'crow.js', 'king.js', 'entry.js', 'elite.js', 'giant.js', 'weight.js', 'flail.js', 'studio.js', 'things.js', 'oath.js', 'tpl.html', 'mk.py'])
chars = sorted(set(c for c in txt if '\uac00' <= c <= '\ud7a3' or '\u3131' <= c <= '\u318e' or c in '·…「」『』〈〉《》※—–’‘“”'))
# keep every glyph also used by Latin fallback text inside Korean strings (spaces, digits, punctuation)
extra = ''.join(chr(i) for i in range(0x20, 0x7f))
css = []
for w, f, adj in [(400, 'NanumMyeongjo-Regular.ttf', 94), (700, 'NanumMyeongjo-Bold.ttf', 94), (800, 'NanumMyeongjo-ExtraBold.ttf', 94)]:
    font = TTFont(os.path.join(FD, f)); o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']; o.name_IDs = ['*']; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(text=''.join(chars) + extra); s.subset(font); b = io.BytesIO(); font.flavor = 'woff2'; font.save(b)
    data = b.getvalue(); print(f, len(chars), 'chars', len(data) // 1024, 'KB')
    # unicode-range keeps the browser from using this face for Latin text even where Cinzel is missing a glyph
    css.append("@font-face{font-family:'Nanum Myeongjo';font-style:normal;font-weight:%d;font-display:block;size-adjust:%d%%;unicode-range:U+AC00-D7A3,U+3131-318E,U+00B7,U+2010-2027,U+3008-300F,U+203B;src:url(data:font/woff2;base64,%s) format('woff2')}" % (w, adj, base64.b64encode(data).decode()))
open(os.path.join(SRC, 'fonts_ko.css'), 'w', encoding='utf-8', newline='\n').write('\n'.join(css) + '\n')
open(os.path.join(SRC, 'fonts_ko.txt'), 'w', encoding='utf-8', newline='\n').write(''.join(chars))   # mk.py compares the source text with this and stops when a syllable is missing

"""Build game-msw/index.html: the game page as it is in ../game/index.html, plus bridge.js.

The copy loads models, textures and three.js from ../game/ (through <base>), so nothing large is
duplicated and ../game/ itself is never changed. Run again after ../game/index.html changes:

    python build.py
"""
from pathlib import Path

here = Path(__file__).resolve().parent
src = (here.parent / "game" / "index.html").read_text(encoding="utf-8")
bridge = (here / "bridge.js").read_text(encoding="utf-8")

anchor = '<meta charset="utf-8">'
assert src.count(anchor) == 1, "expected exactly one charset meta tag"
assert "<base" not in src, "the source page already has a <base> tag"
assert "</script>" not in bridge

out = src.replace(anchor, anchor + '\n<base href="../game/">\n<script>\n' + bridge + "</script>")
(here / "index.html").write_text(out, encoding="utf-8", newline="\n")
print("wrote", here / "index.html", len(out), "bytes")

# Code that has slipped into the end of a // comment (12-12: twice a patch joined the next statement onto a comment line and it silently stopped running:
# the death bursts for two days, health/mana regeneration for an hour). Flags a // comment that holds a call ending in ';' or a property assignment.
import re
PAT = re.compile(r"[A-Za-z_$][\w.$]*\([^;]*\);|\b[a-z]\w*(\.\w+)+ = [^=]")
def scan(files):
    out = []
    for fn in files:
        for i, l in enumerate(open(fn, encoding='utf-8'), 1):
            m = None; q = None
            for j, ch in enumerate(l):
                if q:
                    if ch == q and l[j - 1] != '\\': q = None
                    continue
                if ch in "'\"`": q = ch; continue
                if l.startswith('//', j) and (j == 0 or l[j - 1] != ':'): m = j; break
            if m is not None and PAT.search(l[m + 2:]): out.append(f"{fn.split('/')[-1].split(chr(92))[-1]}:{i}: {l[m:].strip()[:120]}")
    return out

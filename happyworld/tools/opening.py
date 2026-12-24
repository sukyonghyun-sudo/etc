"""The titles of the programme: who comes up when, what they shout on the beat, what is on the felt cards. python tools/opening.py -> game/open.json
Times are bars of the theme (tools/theme.py): four beats, 144 to the minute. A card is rows of (words, size); its lines are read out by the producer, who hates this."""
import json, os
BPM, BAR = 144, 240 / 144
L = lambda at, who, e, t, **d: dict(at=at, w=who, e=e, t=t, **d)
LINES = [
 L(.0, 'bang', 'whoop', '하나, 둘, 셋, 넷!'),
 L(6.05, 'bang', 'bright', '웃어요! 저는 완전 괜찮아요!', tag='언제나 괜찮음'),
 L(8.05, 'nubi', 'bright', '누비예요! 아홉 살이에요! 22년째요!', tag='2004년부터 아홉 살'),
 L(10.1, 'band', 'flat', '반듯입니다. 저희는 룸메이트입니다.', tag='룸메이트'),
 L(12.1, 'chuk', 'smug', '11년째, 침대 하나 쓰는 룸메이트.', tag='룸메이트'),
 L(14.05, 'yeong', 'sly', '영영이에요! 어젯밤 일, 다 들었어요!', tag='다 들었음'),
 L(16.1, 'nugu', 'shy', '저는요, 제 이름은,', tag='누구?'),
 L(18.1, 'pd', 'flat', '연출. 아무것도 못 본 사람.', off=1),
 L(20.1, 'pd', 'flat', '보풀 제공. 사장님 콧구멍.', off=1),
 L(22.1, 'pd', 'dry', '의상. 남의 침실 바닥에서 주운 것.', off=1),
 L(24.1, 'pd', 'dry', '애정 장면 지도. 첫날 그만둠.', off=1),
 *[L(28.0 + d, w, 'whoop', '웃어요! 생방송입니다!', all=1) for w, d in (('bang', 0), ('nubi', .01), ('yeong', .02), ('band', .04), ('chuk', .05), ('nugu', .16))],
 L(32.6, 'nugu', 'hush', '저, 이거 언제 꺼져요?'),
 L(33.95, 'pd', 'cold', '웃어. 아직 생방송이야.', off=1),
 L(26.05, 'pd', 'warm', '만든 사람. SUK YONG HYUN.', off=1)]   # the one true credit
CARDS = [   # name, from bar, to bar, rows, colour of the board, on whom the camera is
 ('family', 4, 6, [('A FAMILY SHOW', .36), ('WITHOUT THE FAMILY', .22)], 'teal', 'wide'),
 ('bang', 6, 8, [('BANG-GEUL', .46), ('ALWAYS FINE', .23)], 'red', 'bang'),
 ('nubi', 8, 10, [('NUBI', .56), ('AGE 9 SINCE 2004', .22)], 'yellow', 'nubi'),
 ('pair', 10, 14, [('BANDEUT', .34), ('& DR. CHUKCHUK', .34), ('JUST ROOMMATES', .21)], 'blue', 'pair'),
 ('yeong', 14, 16, [('YEONG-YEONG', .40), ('HEARD EVERYTHING', .22)], 'pink', 'yeong'),
 ('nugu', 16, 18, [('AND ALSO', .24), ('WHO?', .60)], 'teal', 'nugu'),
 ('direct', 18, 20, [('DIRECTED BY', .24), ('A MAN WHO', .36), ('SAW NOTHING', .36)], 'plum', 'crew'),
 ('fluff', 20, 22, [('FLUFF SUPPLIED BY', .22), ("THE BOSS'S", .38), ('NOSE', .46)], 'blue', 'crew'),
 ('clothes', 22, 24, [('WARDROBE FOUND ON', .22), ('A BEDROOM', .38), ('FLOOR', .42)], 'green', 'crew'),
 ('coach', 24, 26, [('INTIMACY COACH', .24), ('QUIT ON', .40), ('DAY ONE', .42)], 'red', 'crew'),
 ('created', 26, 28, [('CREATED BY', .26), ('SUK YONG HYUN', .46)], 'cream', 'crew')]
def spoken(): return {l['v']: (l['w'], l['e'], l['t']) for l in named()}
def named():
    n = {}; o = []
    for l in LINES: n[l['w']] = n.get(l['w'], -1) + 1; o.append({**l, 'v': f"{l['w']}_op_{n[l['w']]}"})
    return sorted(o, key=lambda l: l['at'])
if __name__ == '__main__':
    f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../game/open.json')
    json.dump(dict(bpm=BPM, lines=named(), cards=[dict(k=k, a=a, b=b, on=w) for k, a, b, _, _, w in CARDS]), open(f, 'w'), ensure_ascii=False, separators=(',', ':')); print(len(LINES), 'lines', len(CARDS), 'cards')

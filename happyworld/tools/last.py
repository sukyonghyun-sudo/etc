"""The last broadcast, "오늘의 낱말: 차": the tea party and what follows, played as the sixth friend. python tools/last.py -> game/last.json
A scene is a list of steps. A line is L(who, how it is said, words, stage directions as in ep1.py). Everything else is something the player does:
 say   hold to speak. t what he means to say, secs how long it takes, cut the share of it after which somebody talks over him, by those lines, out what comes out if nobody does
 cups  move a cup. ask, pick 'any' | free
 watch the shell game: moves [[slot, slot], ...]
 rod   work the dead man. want 'nod' | 'shake' | 'wave' | 'any', n how many, secs, late what is said if nothing moves
 pick  a choice, opts [(key, words, lines)]
 smile hold a smile while the camera has him"""
import json, os
L = lambda who, e, t, **d: dict(w=who, t=t, e=e, **({'d': d} if d else {}))
S = [
 # ---------------------------------------------------------------- half an hour before: the only one who sees
 dict(id='a', title='방송 삼십 분 전', stage='alone', lines=[
  L('nugu', 'shy', '22년째 제일 먼저 옵니다. 인사를 받으려고요. 아직 못 받았습니다.', c='nugu'),
  L('pd', 'hush', '영영이 잔이 어느 거야. 분홍. 분홍이지.', c='pink', on='hand', sfx='creak', p=.4),
  L('pd', 'cold', '남의 바지 속을 녹음해서 돈을 달래? 그래, 마셔라. 실컷 마셔.', c='pink', on='powder', sfx='flop', p=.8),
  L('nugu', 'hush', '저거, 보풀인데. 저만큼이면 말도 재우는데.', c='nugu', off='hand', p=.5),
  dict(do='say', t='연출님, 지금 뭐 하셨어요?', secs=2.0, cut=.6, by=[L('pd', 'ham', '어, 거기 옷걸이! 테이블 좀 닦아!', c='wide')], out=[], none=[L('pd', 'ham', '뭐야, 옷걸이가 왜 눈이 달렸어.', c='wide')], hint=1),
  L('nugu', 'shy', '네. 닦겠습니다.', c='nugu', p=.8)]),
 # ---------------------------------------------------------------- on air
 dict(id='b', title='생방송: 다과회', stage='party', lines=[
  L('bang', 'bright', '안녕하세요, 어린이 여러분! 웃어요, 생방송입니다! 오늘이 마지막 방송이에요! 22년 동안 감사했습니다!', c='wide', air=1, sfx='jingle'),
  L('bang', 'crack', '마지막이래요! 하하! 저는 이제 어디서 자죠!', c='bang', gaze='bang'),
  L('band', 'flat', '대본에 없는 말입니다.', c='band'),
  L('bang', 'bright', '오늘의 낱말은, 차! 따뜻한 차!', c='bang', sfx='ding'),
  L('chuk', 'dry', '차는 마시는 차도 있고, 타는 차도 있고, 어제까지 만나던 놈을 차는 차도 있지.', c='chuk'),
  L('yeong', 'sly', '난 세 가지 다 뒷자리에서 해 봤어.', c='yeong'),
  L('nubi', 'whoop', '나는 뒷자리에서 토해 봤어!', c='nubi', p=.4),
  dict(do='say', t='저기, 그 차…', secs=2.2, cut=.5, by=[L('bang', 'bright', '맞아요! 차! 저기 씨도 차를 좋아한대요!', c='bang')], out=[], none=[L('bang', 'bright', '어머, 저기 씨는 오늘도 조용하네요!', c='bang')]),
  L('yeong', 'bored', '저 사람 말도 해?', c='yeong', gaze='nugu'),
  L('chuk', 'dry', '22년 동안 네 번 했네. 두 번은 재채기였고.', c='chuk'),
  L('bang', 'scold', '잠깐만요. 화면이 안 예뻐요. 분홍 잔은 케이크 옆이죠!', c='wide', swap=['yeong', 'bang'], sfx='pick'),
  L('band', 'scold', '색 배열이 틀렸습니다. 파랑, 분홍, 노랑. 22년째 말씀드립니다.', c='wide', swap=['bang', 'chuk'], sfx='pick'),
  L('chuk', 'smug', '저 사람은 침대에서도 순서가 있어. 양말, 안경, 나.', c='chuk', gaze='band'),
  L('band', 'prim', '방송 중입니다. 그리고 안경이 먼저입니다.', c='band', p=.6),
  L('yeong', 'gossip', '둘이 룸메이트라며. 룸메이트가 안경을 왜 벗겨?', c='yeong', gaze='band'),
  L('band', 'flat', '김이 서려서 그렇습니다.', c='band', p=.7),
  L('nubi', 'whoop', '야바위 하자! 하얀 거 묻은 컵 찾기! 잘 봐!', c='table', do=dict(nubi='flail')),
  dict(do='watch', ask='분홍 잔을 눈으로 따라간다', moves=[['chuk', 'nubi'], ['bang', 'chuk'], ['nubi', 'band'], ['band', 'chuk'], ['nubi', 'bang'], ['chuk', 'bang'], ['bang', 'nubi']]),
  L('nubi', 'laugh', '짠! 이제 나도 몰라!', c='nubi', p=.3),
  L('bang', 'crack', '누비 씨가 잔을 전부 뒤집어썼네요! 색깔이 하나도 안 보여요! 하하!', c='bang'),
  L('nubi', 'hush', '근데 진짜로, 한 잔에 하얀 거 묻었어. 나 봤어.', c='nubi'),
  L('yeong', 'bored', '쟤는 맨날 봤대. 지난주엔 유에프오도 봤잖아.', c='yeong', p=.4)]),
 dict(id='c', title='잔 하나', stage='party', lines=[
  L('nugu', 'hush', '하나만 옮기면 돼. 딱 하나만.', c='nugu', p=.3),
  dict(do='cups', ask='독이 든 잔을 골라 멀리 옮긴다', hint=2),
  L('band', 'scold', '누가 줄을 건드렸습니까. 제가 다시 맞추겠습니다.', c='band', fix=1, sfx='pick', p=.4),
  L('nugu', 'hush', '아.', c='nugu', p=.9, gaze='band'),
  L('band', 'prim', '이 잔은 제가 쓰겠습니다. 얼룩이 있는 건 제가 씁니다. 남한테 줄 수는 없으니까요.', c='pink', p=.8),
  L('chuk', 'warm', '저런 걸 보고 반했지. 얼룩 있는 것만 골라 쓰는 사람이라서.', c='chuk', gaze='band'),
  L('yeong', 'sly', '그래서 박사님을 골랐구나.', c='yeong', p=.5),
  dict(do='say', t='그 잔은 안 됩니다. 마시지 마세요.', secs=3.4, cut=.42, by=[L('bang', 'bright', '안 되긴요! 마지막 방송인데 다 되죠! 자, 건배사 하실 분!', c='bang')], out=[], none=[L('bang', 'bright', '자, 건배사 하실 분!', c='bang')]),
  L('yeong', 'sly', '내가 할게. 우리를 거쳐 간 모든 남자와, 우리가 거쳐 온 모든 침대를 위하여.', c='yeong'),
  L('band', 'flat', '어린이 방송입니다.', c='band'),
  L('yeong', 'bored', '그 어린이들 지금 다 마흔이야. 이혼 소송하면서 보고 있어.', c='yeong', p=.5),
  L('bang', 'laugh', '하하하! 양육권 없는 아빠들, 안녕하세요!', c='bang', p=.4),
  dict(do='smile', ask='2번 카메라가 나를 잡았다. 웃는다.', secs=4.2, good=[L('bang', 'bright', '저기 씨도 저렇게 웃고 있잖아요!', c='bang')], bad=[L('band', 'hush', '웃으십시오. 월세 내셔야죠.', c='band')]),
  L('band', 'flat', '그럼, 잘 마시겠습니다.', c='band', lift=1, p=.6),
  dict(do='say', t='반듯 씨. 잔 내려놓으세요. 거기 독이 들었습니다.', secs=5.0, cut=.36, by=[L('nubi', 'whoop', '원샷! 원샷! 원샷!', c='nubi')], out=[], none=[L('nubi', 'whoop', '원샷! 원샷! 원샷!', c='nubi')])]),
 # ---------------------------------------------------------------- the four seconds
 dict(id='d', title='사 초', stage='party', lines=[
  L('band', 'worry', '저기. 방금 저한테 하실 말씀 있으셨습니까?', c='band', gaze='nugu', p=.8),
  dict(do='say', t='거기 독이 들었습니다.', secs=3.6, quiet=1, by=[], out=[L('nugu', 'confess', '아닙니다. 드세요. 드세요.', c='nugu', p=1.6)], none=[L('nugu', 'confess', '아닙니다. 드세요. 드세요.', c='nugu', p=1.6)]),
  L('chuk', 'cold', '잠깐.', c='chuk', gaze='band', p=.9),
  L('chuk', 'dry', '그거 내 거야. 이리 주게.', c='chuk'),
  L('band', 'prim', '박사님 잔은 노란색입니다.', c='band'),
  L('chuk', 'warm', '자네는 카페인 마시면 밤새 서 있잖아. 나만 고생이지.', c='chuk', p=.4),
  L('yeong', 'gossip', '밤새 서 있대!', c='yeong'),
  L('band', 'prim', '불면증 말씀입니다.', c='band', swap=['band', 'chuk'], sfx='pick', p=.6),
  L('chuk', 'dry', '이 가루, 내가 단골이라 아는데. 이건 두 번 살 물건이 아니야.', c='pink', p=.9),
  L('chuk', 'cold', '자네도 알지?', c='chuk', gaze='nugu', p=1.8),
  dict(do='say', t='알아요. 알고 있었어요.', secs=4.4, cut=.5, by=[L('chuk', 'warm', '그래. 방송 중이지.', c='chuk')], out=[], none=[L('chuk', 'warm', '그래. 방송 중이지.', c='chuk')]),
  L('chuk', 'smug', '11년 동안 이 사람 옆에서 잤네. 코를 골아. 그게 제일 좋았어.', c='chuk', gaze='band', p=.5),
  L('band', 'hush', '대본에 없는 말씀입니다.', c='band', p=.4),
  L('chuk', 'giddy', '건배.', c='chuk', drink=1, sfx='flop', p=2.2),
  L('chuk', 'warm', '음. 마지막 잔치고는 싸구려군.', c='chuk', p=1.4),
  L('nubi', 'whoop', '와! 박사님 원샷!', c='nubi', dead=1, p=1.0),
  L('bang', 'bright', '박수! 광고 보고 올게요!', c='wide', sfx='clap', air=0, p=1.0)]),
 # ---------------------------------------------------------------- the show goes on
 dict(id='e', title='방송은 계속됩니다', stage='party', lines=[
  L('band', 'scold', '박사님. 광고 끝나 갑니다. 일어나십시오.', c='chuk'),
  L('yeong', 'bored', '또 약에 취했네. 저 영감 하루 이틀이야?', c='yeong'),
  L('nubi', 'hush', '숨 안 쉬는데. 나 봤어. 아까부터 안 쉬어.', c='nubi', gaze='chuk', p=.6),
  L('bang', 'crack', '누비 씨, 그런 말 하면 안 돼요. 9분 남았어요. 딱 9분이요.', c='bang'),
  L('yeong', 'cold', '잠깐. 저 잔, 내 거였잖아. 분홍은 내 거잖아.', c='yeong', p=1.0),
  L('pd', 'ham', '자, 30초 전! 누가 죽어도 방송은 나간다! 박사 똑바로 세워!', c='wide'),
  L('bang', 'hush', '저기 씨. 저기 씨는 화면에 안 나와도 아무도 모르죠? 식탁 밑으로 들어가요. 막대를 잡아요.', c='nugu', gaze='nugu', p=.4),
  dict(do='pick', ask='죽은 사람의 막대를 잡으라고 한다.', opts=[
   ['no', '못 합니다', [L('nugu', 'worry', '저는, 못 하겠습니다.', c='nugu'), L('bang', 'cold', '저기 씨. 아까 뭐 봤어요? 봤죠. 근데 아무 말 안 했죠.', c='bang', p=.9), L('nugu', 'shy', '잡겠습니다.', c='nugu', p=.6)]],
   ['yes', '잡겠습니다', [L('nugu', 'shy', '네. 잡겠습니다.', c='nugu', p=.4), L('bang', 'warm', '착하다. 우리 저기 씨는 참 착해요.', c='bang', p=.6)]]]),
  L('nugu', 'hush', '아직 따뜻하다.', c='under', under=1, p=1.0),
  dict(do='rod', ask='막대를 끌어 고개를 들어 올린다', want='up', n=1, secs=14, hint=3, late=[L('pd', 'ham', '고개! 고개 들어!', c='chuk')]),
  L('bang', 'bright', '다녀왔습니다! 우리 박사님, 차 맛이 어떠셨어요?', c='wide', air=1, sfx='jingle'),
  dict(do='rod', ask='고개를 끄덕인다', want='nod', n=2, secs=9, late=[L('bang', 'crack', '너무 맛있어서 굳으셨대요!', c='bang')]),
  L('bang', 'laugh', '하하하! 끄덕끄덕! 맛있으셨대요!', c='bang', sfx='clap'),
  L('yeong', 'crack', '어머. 박사님 오늘 되게, 유연하시다.', c='yeong', p=.4),
  L('nubi', 'dizzy', '박사님 목이 빙글빙글 돌아!', c='nubi'),
  L('bang', 'bright', '시청자 전화가 왔어요! 박사님, 어린이가 물어봐요. 사람은 죽으면 어디로 가나요?', c='wide', sfx='ring', p=.6),
  dict(do='rod', ask='손을 흔들어 넘긴다', want='wave', n=2, secs=10, late=[L('band', 'flat', '생각 중이십니다.', c='band')]),
  L('bang', 'bright', '안녕! 안녕이래요! 정말 철학적이다!', c='bang', p=.4),
  L('call', 'ice', '우리 남편은요? 우리 그이는 지금 어디 있어요?', c='yeong', p=.5),
  L('yeong', 'hush', '사모님, 어제는 저희 집에 있었어요.', c='yeong', p=.6),
  L('pd', 'panic', '끊어! 끊어! 전화 끊어!', c='wide', sfx='click', p=.5)]),
 # ---------------------------------------------------------------- eleven years
 dict(id='f', title='룸메이트', stage='party', lines=[
  L('band', 'flat', '다음 순서는, 알려 드릴 말씀입니다. 제가 읽겠습니다.', c='band', p=.5),
  L('band', 'flat', '반듯 씨는 봄부터 단독 프로그램을 맡습니다. 조건은 하나입니다. 룸메이트는 룸메이트로 남을 것.', c='band', p=1.0),
  L('band', 'confess', '서명했습니다. 어제요. 박사님께 아직 말씀을 못 드렸습니다.', c='band', gaze='chuk', p=1.2),
  dict(do='rod', ask='반듯이 박사를 보고 있다', want='any', n=1, secs=9, late=[L('band', 'worry', '화나셨군요.', c='band')], by=dict(nod=[L('band', 'worry', '알고 계셨습니까.', c='band')], shake=[L('band', 'worry', '서운하셨군요.', c='band')], wave=[L('band', 'worry', '손 흔들지 마십시오. 헤어지는 것 같습니다.', c='band')])),
  L('band', 'confess', '저도 하나 더 있습니다. 반년 전에, 아래층에서 하룻밤 잤습니다.', c='band', p=1.0),
  L('nubi', 'hush', '나 봤어.', c='nubi', p=.5),
  L('yeong', 'gossip', '아래층이면, 저기?', c='yeong', gaze='nugu', p=.9),
  dict(do='rod', ask='박사는 알고 있었다', want='any', n=1, secs=10, quiet=1, late=[L('band', 'confess', '아무 말씀 안 하시는군요. 그게 더 무섭습니다.', c='band')], by=dict(nod=[L('band', 'confess', '아셨군요. 아시면서, 매일 아침 커피를 타 주셨군요.', c='band')], shake=[L('band', 'confess', '아니라고 해 주시는군요. 거짓말도 못하시면서.', c='band')], wave=[L('band', 'confess', '괜찮다고요. 제가 안 괜찮습니다.', c='band')])),
  L('band', 'cold', '대본을 덮겠습니다.', c='band', p=1.4),
  L('band', 'confess', '시청자 여러분. 이분은 제 룸메이트가 아닙니다.', c='band', p=1.3, gaze='you'),
  L('band', 'confess', '남편입니다. 11년 됐습니다. 하와이는 출장이 아니었습니다.', c='wide', p=2.0),
  L('pd', 'panic', '화면 조정! 화면 조정 내보내!', c='wide', p=.4),
  L('bang', 'confess', '안 돼요. 놔두세요. 시청률이, 처음으로 올라가요.', c='bang', p=1.0),
  L('band', 'worry', '왜 아무 말씀이 없으십니까.', c='band', gaze='chuk', p=1.4),
  L('band', 'warm', '졸고 계십니까.', c='band', p=1.8),
  dict(do='pick', ask='박사의 손이 내 손안에 있다.', secs=16, opts=[
   ['nod', '고개를 끄덕여 준다', [L('band', 'warm', '그럴 줄 알았습니다. 끝나면 깨워 드리겠습니다.', c='band', act='nod', p=1.6), L('band', 'lull', '집에 가서 마저 주무십시오.', c='band', p=2.0)]],
   ['hold', '반듯의 손을 잡아 준다', [L('band', 'worry', '손이 차십니다.', c='band', act='hold', p=1.6), L('band', 'hush', '박사님. 손이, 왜 이렇게 차십니까.', c='band', p=2.4)]],
   ['drop', '막대를 놓는다', [L('nubi', 'cold', '거봐. 나 봤다니까.', c='chuk', act='drop', sfx='flop', p=2.2), L('band', 'panic', '박사님. 박사님! 여보!', c='band', p=2.4)]]]),
  L('bang', 'crack', '네, 여러분. 오늘의 낱말은, 차였어요.', c='bang', p=1.2),
  L('bang', 'confess', '식기 전에 말하세요.', c='bang', p=2.0, air=0),
  dict(do='say', t='제가 봤습니다.', secs=6.5, quiet=1, by=[], out=[L('nugu', 'confess', '제가, 봤습니다.', c='nugu', p=2.4)], none=[L('nugu', 'shy', '아닙니다.', c='nugu', p=2.4)], final=1)])]
for s_ in S:   # what he starts to say is recorded too, and cut off where they cut him off
    for q_ in s_['lines']:
        if q_.get('do') == 'say': q_['me'] = L('nugu', 'confess' if q_.get('quiet') else 'shy', q_['t'])
def named(o, pre):   # every line has a name of its own, made of where it stands
    n = [0]
    def go(x):
        if isinstance(x, dict) and 'w' in x: x['v'] = f"{x['w']}_{'lb'}_{pre}{n[0]}"; n[0] += 1; yield x; return
        for y in (x.values() if isinstance(x, dict) else x if isinstance(x, (list, tuple)) else ()): yield from go(y)
    return list(go(o))
def every(): return [l for s in S for l in named(s['lines'], s['id'])]
def spoken(): return {l['v']: (l['w'], l['e'], l['t']) for l in every()}
if __name__ == '__main__':
    q = every(); json.dump(dict(id='lb', no='마지막 방송', title='오늘의 낱말: 차', scenes=S), open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'last.json'), 'w'), ensure_ascii=False, separators=(',', ':')); v = [l['v'] for l in q]; assert len(set(v)) == len(v); print(len(q), 'lines', sum(len(l['t']) for l in q), 'letters')

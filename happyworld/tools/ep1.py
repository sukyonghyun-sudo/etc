"""Episode 1, "오늘의 낱말: 안녕": the script. python tools/ep1.py  ->  game/ep1.json (then tools/voices.py records the new lines)
A line is (who, words, stage directions). Directions: c camera (wide, a friend, legs, phone) | do {friend: bit} | on / off props | kick prop | sfx | p pause after | air 1/0 | gaze everybody looks at"""
import json, os
L = lambda who, t, **d: dict(w=who, t=t, **({'d': d} if d else {}))
COVER, LAUGH, SING, TRUTH = 'cover', 'laugh', 'sing', 'truth'
O = lambda k, t, lines, keep, **d: dict(k=k, t=t, lines=lines, keep=keep, **d)
S = [
 dict(id='0', lines=[
  L('bang', '연출님! 들리세요? 아주 작은 문제가 생겼어요. 백칠십팔 센티미터예요.', c='bang'),
  L('band', 'PD님이십니다. 꽃 상자에 심겨 계십니다. 거꾸로요.', c='legs', on='legs', p=.5),
  L('nubi', '방글이가 때렸어! 나 봤어! 소리 진짜 예뻤어! 퍽!', c='nubi', sfx='hit'),
  L('bang', '때린 거 아니에요. 인사했어요. 조금 세게.', c='bang'),
  L('yeong', '왜 그랬는데?', c='wide'),
  L('bang', '저보고 요즘 표정이 어둡대요.', c='bang', gaze='bang', p=1.3),
  L('chuk', '맥은 뛰어. 누구 맥인지는 모르겠지만.', c='chuk'),
  L('nugu', '저기, 구급차를 부르면 어떨까요? 아, 아닙니다. 하세요, 하세요.', c='nugu'),
  L('band', '방송이 안 나가면 출연료도 안 나갑니다.', c='band'),
  L('yeong', '그럼 방송부터 하고, 슬퍼하자.', c='yeong', p=.4),
  L('band', '연출님. 30초 뒤에 생방송입니다. 저 다리, 어떻게 할까요?', c='wide')],
  cue=dict(ask='꽃 상자에 PD의 다리가 나와 있다. 방송 30초 전.', opts=[
   O(COVER, '소풍 천을 씌운다', [L('nubi', '짠! 소풍이에요! 아무도 안 죽었어요!', c='legs', on='cloth', sfx='flop'), L('bang', '누비 씨, 뒤에 그 말은 빼요.', c='bang')], '소풍 천에 밴 얼룩'),
   O(LAUGH, '신발에 꽃을 꽂는다', [L('chuk', '음. 봄에 심은 것치고는 잘 자랐군.', c='legs', on='blooms', sfx='pop'), L('yeong', '양말이 짝짝이네. 부인이 이래서 그랬구나.', c='yeong')], '꽃을 신은 구두 한 켤레'),
   O(SING, '여는 노래를 두 번 부른다', [L('bang', '안녕, 안녕, 안녕! 오늘도 안녕!', c='wide', sing=1), L('nubi', '다리도 안녕!', c='nubi', sing=1), L('band', '가사에 다리는 없습니다.', c='band')], '머리에서 안 나가는 노래'),
   O(TRUTH, '구급차를 부른다', [L('band', '불렀습니다. 38분 걸린답니다.', c='band'), L('yeong', '우리 방송이 몇 분이지?', c='yeong'), L('band', '38분입니다.', c='band', p=.5), L('bang', '딱 맞네요!', c='bang')], '오고 있는 구급차', flag='amb')],
   none=[L('nubi', '연출님이 말이 없어.', c='nubi'), L('band', '승인으로 알겠습니다.', c='band')])),
 dict(id='1', lines=[
  L('bang', '안녕하세요, 어린이 여러분! 22년 동안 봐 주셔서 이제 평균 마흔한 살이 되신, 어린이 여러분!', c='wide', air=1, sfx='jingle'),
  L('nubi', '대출은 다 갚았어요?', c='nubi'),
  L('bang', '오늘의 낱말은, 안녕!', c='bang', sfx='ding'),
  L('chuk', '안녕은 만날 때도 하고, 헤어질 때도 하고, 맞기 직전에도 하지.', c='chuk'),
  L('bang', '하하하! 박사님은 정말 상상력이 풍부하세요!', c='bang', do=dict(nubi='laugh', yeong='laugh')),
  L('bang', '안녕은 친구끼리도 해요. 반듯 씨랑 박사님은, 아주 친한 친구죠?', c='wide'),
  L('chuk', '11년째 한 침대를 쓰는, 아주 친한 친구지.', c='chuk'),
  L('band', '대본에 매트리스가 하나라서 그렇습니다.', c='band'),
  L('chuk', '대본에 결혼반지도 있나?', c='chuk'),
  L('band', '소품입니다. 잃어버리지 마세요.', c='band', p=.7),
  L('nubi', '어? 다리가 인사했어.', c='legs', off='cloth', kick='legs', sfx='creak', pre=.7),
  L('band', '연출님. 2번 카메라에 찍혔습니다.', c='wide')],
  cue=dict(ask='PD의 다리가 움직였다. 전국에 나갔다.', opts=[
   O(LAUGH, '특별 손님이라고 소개한다', [L('bang', '오늘의 특별 손님! 다리 친구예요!', c='wide', sfx='clap'), L('nubi', '안녕, 다리야! 어디서 왔어?', c='nubi', kick='legs'), L('chuk', '골반에서 왔겠지.', c='chuk')], '다리 친구에게 온 팬레터'),
   O(COVER, '누비를 앞에 세운다', [L('nubi', '저 지금 아무것도 안 가리고 있어요! 진짜 아무것도요!', c='nubi', do=dict(nubi='flail')), L('yeong', '쟤는 거짓말을 참 솔직하게 해.', c='yeong')], '뭔가 가렸다는 소문'),
   O(SING, '다리에 맞춰 춤춘다', [L('bang', '왼발 안녕, 오른발 안녕! 왼발 안녕, 오른발 안녕!', c='wide', sing=1, kick='legs'), L('nugu', '박자가 저희보다 좋으신데요.', c='nugu')], '유행이 된 다리 춤'),
   O(TRUTH, '사람이 쓰러졌다고 말한다', [L('bang', '여러분, 사실 여기 사람이 쓰러져 있어요.', c='bang', p=1.5, gaze='you'), L('band', '시청률이 올랐습니다.', c='band', sfx='ding'), L('bang', '잠시 후에 더 쓰러질 예정이에요!', c='bang')], '더 쓰러지길 기다리는 시청자')],
   none=[L('bang', '하하. 하하하. 하하하하하.', c='bang', p=.4), L('yeong', '쟤 고장 났다.', c='yeong')])),
 dict(id='2', lines=[
  L('bang', '다음은 간식 시간이에요! 누비 씨, 오늘의 간식은 뭐죠?', c='wide'),
  L('nubi', '솜사탕! 영영 언니 가방에서 꺼냈어! 하얗고 포근하고, 나는 지붕이야!', c='nubi', do=dict(nubi='flail'), on='fluff', high=1),
  L('yeong', '그거 솜사탕 아니야.', c='yeong'),
  L('nubi', '맛있던데?', c='nubi'),
  L('yeong', '맛있으면 안 되는데.', c='yeong', p=.6),
  L('band', '보풀입니까? 방송국에 보풀을 들고 오신 겁니까?', c='band'),
  L('yeong', '내 거 아니야. 파는 거야.', c='yeong'),
  L('band', '연출님. 누비 씨 털이 서고 있습니다.', c='nubi', do=dict(nubi='bop'))],
  cue=dict(ask='누비가 생방송 중에 보풀을 먹었다.', opts=[
   O(LAUGH, '체조 시간으로 바꾼다', [L('nubi', '팔 벌려 뛰기! 내 팔이 여섯 개야! 다 내 거야!', c='nubi', do=dict(nubi='flail')), L('chuk', '두 개만 네 거다. 하나는 내 거고.', c='chuk')], '누비가 돌려주지 않는 팔 하나'),
   O(COVER, '무대 뒤로 내린다', [L('nubi', '여기 되게 넓다! PD님 얼굴도 있어! 거꾸로야!', c='wide', do=dict(nubi='under'), sfx='hit'), L('band', '누비 씨는 지금 사색 중입니다.', c='band')], '무대 밑을 본 누비'),
   O(SING, '자장가를 부른다', [L('yeong', '자장자장, 우리 누비. 심장아, 천천히 가라.', c='yeong', sing=2), L('nubi', '안 자! 나 앞으로 영원히 안 자!', c='nubi', do=dict(nubi='flail'))], '나흘째 깨어 있는 누비'),
   O(TRUTH, '보풀은 나쁘다고 말한다', [L('yeong', '여러분, 보풀은 하지 마세요. 인생 망해요. 저를 보세요.', c='yeong', gaze='yeong'), L('nubi', '언니 집 세 채잖아!', c='nubi'), L('yeong', '그러니까 보지 마.', c='yeong')], '영영을 찾는 전화 마흔 통')],
   none=[L('nubi', '나는 안녕이야! 내가 바로 안녕이야!', c='nubi', do=dict(nubi='flail')), L('chuk', '오늘 방송 중에 제일 정확했어.', c='chuk')])),
 dict(id='3', lines=[
  L('band', '시청자 전화 연결입니다. 대본에 있었습니다.', c='phone', on='phone', off='fluff', sfx='ring', pre=1.6),
  L('bang', '안녕하세요! 어디 사는 누구세요?', c='wide', sfx='pick'),
  L('call', '저, 거기 PD 안사람인데요. 남편이 어젯밤에 집에 안 들어와서요.', c='phone', p=.4),
  L('nugu', '왜 다들 영영 씨를 보세요?', c='wide', gaze='yeong', pre=.9),
  L('yeong', '어젯밤엔 멀쩡했어.', c='yeong', p=.5),
  L('band', '연출님. 전화, 아직 안 끊겼습니다.', c='band')],
  cue=dict(ask='PD의 부인이 생방송에 연결됐다.', opts=[
   O(LAUGH, '꽃밭에 있다고 한다', [L('bang', '남편분은 지금 꽃밭에 계세요!', c='legs'), L('call', '어머. 그이 꽃 알레르기 있는데.', c='phone', p=.4), L('chuk', '그래서 조용하군.', c='chuk')], '부어오르는 PD'),
   O(COVER, '전화를 끊는다', [L('bang', '어머, 전화가 끊겼네요!', c='wide', off='phone', sfx='click'), L('nugu', '방금 직접 끊으셨는데요.', c='nugu', p=.5), L('bang', '어머. 전화가. 끊겼네요.', c='bang', gaze='nugu', p=.6)], '스물세 번 온 부재중 전화'),
   O(SING, '신청곡을 받는다', [L('call', '그럼 신청곡 하나 할게요. 돌아와요, 요.', c='phone'), L('bang', '돌아와요, 돌아와요! 어디로 돌아와요?', c='wide', sing=1, kick='legs'), L('call', '집이요.', c='phone', p=.6)], '돌아가지 못하는 남편'),
   O(TRUTH, '어젯밤 일을 말한다', [L('yeong', '어젯밤엔 저랑 있었어요.', c='yeong', p=1.1), L('call', '영영 씨? 저랑은 목요일이잖아요.', c='phone', gaze='yeong', p=.7), L('yeong', '사모님. 지금 방송 중이에요.', c='yeong')], '아주 바쁜 목요일')],
   none=[L('call', '여보세요? 웃음소리만 들리는데. 아, 그이 방송 맞네요.', c='phone', do=dict(bang='laugh'))])),
 dict(id='4', lines=[
  L('pd', '으으, 여기 어디야. 왜 꽃 냄새가 나.', c='legs', on='hand', off='phone', kick='legs', sfx='creak', pre=.8),
  L('nubi', '폈다! PD님이 폈다!', c='nubi', do=dict(nubi='flail')),
  L('band', '방송 끝나기 40초 전입니다.', c='band'),
  L('bang', '연출님. 저 어떡해요? 저 지금 웃고 있어요?', c='bang', p=.4)],
  cue=dict(ask='PD가 깨어나고 있다. 남은 방송 40초.', last=1, opts=[
   O(LAUGH, '박수로 맞이한다', [L('bang', '오늘의 낱말을 온몸으로 보여 주신, PD님이세요!', c='wide', sfx='clap'), L('pd', '나, 지금 방송 나가?', c='legs', kick='hand'), L('band', '시청률이 두 배입니다.', c='band'), L('pd', '안녕하세요, 여러분!', c='legs', kick='hand', sfx='clap')], '자기가 스타인 줄 아는 PD'),
   O(COVER, '다시 재운다', [L('bang', '여러분. 안녕은, 헤어질 때도 해요.', c='bang', p=.5), L('bang', '안녕!', c='legs', off='hand', kick='legs', sfx='hit', p=1.2)], '두 번째 혹'),
   O(SING, '끝 노래를 부른다', [L('bang', '안녕, 안녕, 오늘은 그만!', c='wide', sing=1), L('pd', '안녕, 안녕.', c='legs', kick='hand', sing=1), L('chuk', '화음이 되네. 재울 수가 없군.', c='chuk')], '여섯 명 같은 일곱 명의 화음'),
   O(TRUTH, '방글이가 고백한다', [L('bang', '제가 때렸어요. 22년을 웃었는데, 표정이 어둡대서요.', c='bang', gaze='bang', p=1.0), L('pd', '방금 그 표정이야. 그거 좋다. 한 번 더 해 봐.', c='legs', kick='hand'), L('yeong', '더 맞아야겠네.', c='yeong')], '방글이의 새 표정')],
   none=[L('pd', '아무도 없어요?', c='legs', kick='hand', p=.4), L('nugu', '저도 그 말 자주 해요.', c='nugu')])),
 dict(id='5', lines=[
  L('bang', '지금까지 해피 리틀 월드였어요! 여러분, 안녕!', c='wide', sfx='jingle', do=dict(nubi='wave', chuk='wave', yeong='wave', nugu='wave', band='wave'), p=.8),
  L('band', '방송 끝났습니다.', c='wide', air=0, sfx='click', gaze='floor', p=1.0),
  L('band', '구급차 왔습니다. 몇 분 다치셨냐고 묻는데요.', c='band', need='amb'),
  L('yeong', '아직은 한 명이라고 해.', c='yeong', need='amb'),
  L('nubi', '맥주 마실 사람? 나! 나! 나!', c='nubi'),
  L('band', '잠깐만요. PD님 주머니에서 우리 계약서가 나왔습니다.', c='band', p=.3),
  L('band', '다섯 장입니다.', c='band', p=1.2),
  L('nugu', '왜 다들 저를 보세요?', c='nugu', gaze='nugu', pre=1.3, p=1.6)])]
FAIL = [L('band', '방송 사고입니다. 정확히는, 사고 방송입니다.')]
def every():   # each line with its own name, so the voice and the mouth can be found
    for s in S:
        for i, l in enumerate(s['lines']): yield f"{s['id']}_{i}", l
        for o in s.get('cue', {}).get('opts', []): yield from ((f"{s['id']}{o['k'][0]}_{i}", l) for i, l in enumerate(o['lines']))
        yield from ((f"{s['id']}n_{i}", l) for i, l in enumerate(s.get('cue', {}).get('none', [])))
    yield from ((f"f_{i}", l) for i, l in enumerate(FAIL))
if __name__ == '__main__':
    for k, l in every(): l['v'] = f"{l['w']}_e1_{k}"
    json.dump(dict(id='e1', no='1화', title='오늘의 낱말: 안녕', scenes=S, fail=FAIL), open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'ep1.json'), 'w'), ensure_ascii=False, separators=(',', ':')); n = list(every()); print(len(n), 'lines', len({l['v'] for _, l in n}))

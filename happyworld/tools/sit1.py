"""Sitcom, episode one, "계약서상 부부" (married on paper): six friends, one flat, one lease. python tools/sit1.py -> game/sit1.json
Taped in front of an audience. Ben and Max have been a couple for eleven years; the lease says Ben is married to Lucy. Betty has sold the building and wants
to see who lives here. Sam has been trying to say since breakfast that it was he who bought it. The story is HAPPY_WORLD_SITCOM.md.

The scenes are played in order; one with a need is skipped unless the answers so far are those: [question, answer, ...any of these].
A line is L(who, how, words, stage directions): c camera, p pause after it, gaze, do, sfx, need, cap other words on screen, as [name] the take of another line,
 lol 1..3 how hard they laugh, aud 'gasp' | 'ooh' | 'aww' | 'clap'
The rest is something the player does with whoever has the rods (w):
 punch  a set-up line, then a button to press on the beat. hit | early | late
 pick   a decision; the story remembers it under its id
 ear    Sam puts his hand up. Whoever presses on him in time hears him; two out of three change the end
 stash  slap the cosies down on what must not be seen. good | bad
 arm    move his hand and let go. shoulder | head | face | none
 hold   keep somebody's mouth shut while the others go on. good | bad
 drown  hold to sing louder than the thing under the cosy. good | bad
 guess  lift a cosy and explain what is under it, until it is toast
 say    one press and he says it; by: who talks over him after cut of it"""
import json, os
L = lambda who, e, t, **d: dict(w=who, t=t, e=e, **({'d': d} if d else {}))
NOBODY = [L('bang', 'bright', '어? 방금 누가 말했어요?', c='bang', p=.25), L('nubi', 'flat', '냉장고.', c='nubi', lol=3)]
BEN, MAX, JOSH = (['hus', k] for k in ('ben', 'max', 'josh'))
ear = lambda q, a: dict(do='ear', q=q, a=a)
S = [
 dict(id='a', title='아침 일곱 시', stage='home', lines=[
  L('bang', 'bright', '좋은 아침! 다들 잘 잤어요? 전 한숨도 못 잤어요! 벽이 밤새 박수를 쳤거든요!', c='wide', lol=2),
  L('chuk', 'dry', '미안하네. 허리가 나갔어.', c='chuk'),
  L('band', 'flat', '허리가 아닙니다. 침대가 나갔습니다.', c='band', lol=2),
  dict(do='punch', w='yeong', say='몇 분 버텼냐고 묻는다', first=1, setup=L('band', 'flat', '11년 쓴 침대입니다. 수명이 다한 겁니다.', c='band'),
   hit=[L('yeong', 'sly', '침대는 11년을 버텼는데, 맥스는 몇 분 버텼어?', c='yeong', lol=3), L('chuk', 'dry', '쉬는 시간도 쳐 주나?', c='chuk', lol=2), L('band', 'prim', '쉬는 시간이 더 길었습니다.', c='band', lol=3)],
   early=[L('yeong', 'sly', '침대는, 아, 뭐야. 아직 안 끝났어?', c='yeong', p=.3), L('band', 'flat', '그 말 때문에 세 번 이혼하셨잖습니까.', c='band', lol=3)],
   late=[L('yeong', 'bored', '아, 방금 되게 야한 거 생각났었는데.', c='yeong', lol=1), L('chuk', 'dry', '나이 들면 타이밍이 제일 먼저 죽어.', c='chuk', lol=2)]),
  L('nubi', 'whoop', '난 냉장고에서 잤어! 이 집에서 제일 조용해!', c='nubi'),
  L('band', 'scold', '그래서 우유가 따뜻했군요.', c='band', lol=2),
  L('nugu', 'shy', '저기, 저 할 말이 있는데요. 석 달 전부터요.', c='nugu', p=.7), *NOBODY]),
 dict(id='b', title='인터폰', cut='title', stage='home', lines=[
  L('oks', 'ham', '나야, 베티. 이 건물 팔았다. 새 주인이 누가 사는지 보자네. 5분 뒤에 올라간다.', c='wide', sfx='ring', wire=1, aud='gasp', p=.5),
  L('bang', 'panic', '5분이면 충분해요! 뭐가 충분한지는 모르겠어요!', c='bang', lol=1),
  L('band', 'prim', '계약서 제1조. 이 집에는 부부 한 쌍만 산다. 어기면 그날로 나간다.', c='band'),
  L('nubi', 'worry', '우리 여섯인데?', c='nubi', p=.2),
  L('yeong', 'bored', '여섯이 부부 한 쌍이면 그건 집이 아니라 유료 사이트지.', c='yeong', lol=3),
  L('band', 'prim', '그리고 계약서에 적힌 그 부부가, 저와 루시 씨입니다.', c='band', aud='gasp', p=.6),
  L('chuk', 'cold', '나만 모르는 결혼이 있었네.', c='chuk', gaze='band', lol=2),
  L('band', 'worry', '11년 전엔 남자 둘한테 방을 안 줬습니다. 그래서 루시 씨 도장을 빌렸습니다.', c='band'),
  dict(do='punch', w='yeong', say='왜 오래갔는지 말한다', setup=L('yeong', 'smug', '내 네 번째 결혼이지. 그게 제일 오래갔어.', c='yeong'),
   hit=[L('yeong', 'sly', '한 번도 안 했거든.', c='yeong', lol=3), L('chuk', 'smug', '그럼 내가 11년 동안 불륜이었나? 이 나이에? 뿌듯하네.', c='chuk', lol=3)],
   early=[L('yeong', 'laugh', '한 번도 안, 아, 내가 내 말을 끊었네.', c='yeong', lol=2)],
   late=[L('nubi', 'worry', '왜 오래갔는데?', c='nubi'), L('yeong', 'bored', '됐어. 설명하면 재미없어. 결혼이랑 똑같아.', c='yeong', lol=2)]),
  L('chuk', 'cold', '하나만 묻지. 그 할머니한테 나는 뭐라고 할 건가?', c='two', gaze='band', p=.7),
  L('band', 'prim', '시간이 없습니다.', c='two', gaze='down', aud='ooh', p=.4),
  ear(L('nugu', 'shy', '저, 샘인데요. 그 새 주인 말인데요.', c='nugu'), [L('bang', 'panic', '지금 바빠요, 팀! 이따가요!', c='bang', lol=2), L('nugu', 'shy', '샘이요.', c='nugu', lol=2)]),
  L('bang', 'crack', '자, 남편부터 정해요! 루시 옆에 누가 서죠?', c='wide'),
  dict(do='pick', id='hus', w='yeong', ask='집주인 앞에서 누구를 남편으로 세울까?', secs=14, none=0, opts=[
   ('ben', '벤. 계약서에 적힌 대로', [L('band', 'prim', '제가 하겠습니다. 여자는 모르지만 서류는 압니다.', c='band', lol=2), L('yeong', 'sly', '걱정 마. 여자도 서류랑 비슷해. 아래쪽에 사인할 데가 있어.', c='yeong', lol=3)]),
   ('max', '맥스. 거짓말을 제일 잘한다', [L('chuk', 'smug', '내가 하지. 젊었을 때 연극을 했어. 신랑도 해 보고, 신부도 해 보고. 하룻밤에.', c='chuk', lol=3), L('band', 'cold', '처음 듣는 얘기입니다.', c='band', lol=2)]),
   ('josh', '조쉬. 벌써 신났다', [L('bang', 'bright', '저요! 저 결혼 처음이에요! 애는 몇 명이에요?', c='bang', lol=2), L('yeong', 'bored', '벌써 이혼하고 싶네.', c='yeong', lol=3)])])]),
 dict(id='c', title='들키면 안 되는 것들', cut='sting2', stage='table', lines=[
  L('bang', 'panic', '3분 남았어요! 들키면 안 되는 거 전부 덮어요!', c='table', show=1),
  L('yeong', 'gossip', '내 안마기 조심해! 그거 한번 켜지면 건전지 나갈 때까지 안 꺼져!', c='yeong'),
  L('chuk', 'smug', '주인을 닮았군.', c='chuk', lol=3),
  L('band', 'scold', '버터는 만지지 마십시오. 박사님이 보풀을 섞었습니다.', c='band'),
  L('chuk', 'dry', '아침은 든든하게 먹어야지.', c='chuk', lol=2),
  dict(do='stash', w='bang', ask='튀어나오는 물건을 눌러서 덮는다', secs=17, good=[L('bang', 'bright', '완벽해요! 그냥 모자를 모으는 식탁이에요!', c='bang', lol=2)], bad=[L('band', 'flat', '덜 덮였습니다. 제 인생처럼요.', c='band', lol=2)])]),
 dict(id='d', title='집주인', cut='sting0', stage='visit', lines=[
  L('oks', 'ham', '아이고, 이 집은 왜 식탁이 모자를 썼어?', c='hand', sfx='creak', hand=1, pre='clap', lol=2),
  L('bang', 'panic', '요즘 식탁은 추위를 타요!', c='bang', lol=1),
  L('oks', 'sly', '그래서, 신랑이 누구야?', c='hand', p=.8)]),
 dict(id='db', title='집주인', stage='visit', need=BEN, hand=1, lines=[
  L('band', 'panic', '접니다. 저는 여자를 좋아합니다. 여자의, 그, 성실한 납세를요.', c='band', lol=3),
  L('oks', 'sly', '저 양반은 누구고?', c='hand', gaze='chuk', p=.3),
  L('band', 'prim', '제 사촌입니다.', c='band', aud='gasp', p=.4),
  L('oks', 'sly', '사촌. 아, 사촌.', c='hand', p=.3),
  L('chuk', 'cold', '먼 사촌이오. 어젯밤엔 좀 가까웠고.', c='chuk', lol=3),
  L('oks', 'gossip', '11년 산 부부가 왜 그렇게 뚝 떨어져 있어? 색시 어깨 좀 안아 봐.', c='pair', gaze='band', aud='ooh'),
  dict(do='arm', w='band', ask='벤의 손을 끌어서 루시의 어깨에 올린다', secs=14,
   shoulder=[L('yeong', 'hush', '떨지 마. 세탁기 같아.', c='pair', lol=3), L('oks', 'warm', '그래, 그래야 부부지.', c='pair', aud='aww')],
   head=[L('yeong', 'bored', '그건 내 머리야. 쓰다듬었으면 간식을 줘야지.', c='pair', lol=3)],
   face=[L('yeong', 'dry', '콧구멍이야. 거긴 신혼 때나 하는 거고.', c='pair', lol=3)],
   none=[L('band', 'panic', '팔이 지금 출장 중입니다.', c='pair', lol=2), L('oks', 'dry', '신랑이 고장 났네.', c='pair', lol=2)]),
  dict(do='punch', w='chuk', say='듬직하다고 증언한다', setup=L('oks', 'sly', '신랑이 듬직하네. 밤에도 듬직해?', c='pair'),
   hit=[L('chuk', 'smug', '듬직하지. 아니, 벽 너머로 들었소.', c='chuk', lol=3)],
   early=[L('chuk', 'giddy', '아주 듬직, 아, 나한테 물은 게 아니구먼.', c='chuk', lol=2)],
   late=[L('band', 'flat', '저는 밤에 잡니다.', c='band', lol=2)])]),
 dict(id='dm', title='집주인', stage='visit', need=MAX, hand=1, lines=[
  L('chuk', 'smug', '나요. 이 여자랑 11년째 밤마다 뜨겁소. 전기장판이 좋거든.', c='chuk', lol=3),
  L('oks', 'dry', '계약서엔 벤이라고 적혀 있던데?', c='hand', p=.4),
  L('chuk', 'smug', '그건 예명이오. 밖에서는 맥스, 침대에서는 벤.', c='chuk', lol=3),
  L('oks', 'sly', '그럼 저 뻣뻣한 양반은 누구고?', c='hand', gaze='band', p=.3),
  L('band', 'prim', '사촌입니다. 누구 사촌인지는 아직 못 정했습니다.', c='band', lol=3),
  L('oks', 'sly', '사촌. 아, 사촌.', c='hand', p=.3),
  dict(do='hold', w='band', ask='벤이 질투한다. 꾹 눌러서 입을 막는다', say='벤의 입을 막는다', over=[
    L('yeong', 'sly', '우리 그이는 허벅지가 돌이에요. 만져 보실래요?', c='two', do='touch', lol=2),
    L('chuk', 'smug', '이 사람은 소리가 커요. 아래층에서 신고한 적도 있지.', c='two', lol=2),
    L('yeong', 'gossip', '어젯밤엔 침대까지 부러졌잖아요!', c='two', lol=3)],
   good=[L('band', 'flat', '저는 아무렇지 않습니다. 이 컵은 원래 깨져 있었습니다.', c='band', lol=3)],
   bad=[L('band', 'crack', '돌은 왼쪽뿐입니다! 오른쪽은 제가 압니다!', c='band', lol=3), L('oks', 'dry', '사촌이 그걸 어떻게 알아?', c='hand', p=.3), L('band', 'panic', '가족력입니다!', c='band', lol=3)]),
  L('chuk', 'hush', '질투하나?', c='two', gaze='band', p=.2), L('band', 'cold', '허리나 조심하십시오.', c='two', aud='ooh')]),
 dict(id='dj', title='집주인', stage='visit', need=JOSH, hand=1, lines=[
  L('bang', 'bright', '저요! 제가 신랑이에요! 우리 애도 있어요!', c='bang', aud='gasp', p=.3),
  L('yeong', 'hush', '애가 어디 있어.', c='yeong', p=.2),
  L('bang', 'bright', '저기요!', c='bang', gaze='nubi', p=.5),
  L('nubi', 'flat', '응애.', c='nubi', lol=3),
  L('oks', 'dry', '애가 왜 맥주를 마셔?', c='hand', gaze='nubi', p=.2),
  L('bang', 'panic', '서른네 살, 아니, 서른네 개월이에요!', c='bang', lol=3),
  L('band', 'scold', '곧 군대도 갑니다.', c='band', lol=2),
  dict(do='punch', w='nubi', say='아기인 척한다', setup=L('oks', 'warm', '아이고, 우리 아가. 까꿍! 뭐 먹고 이렇게 컸어?', c='nubi'),
   hit=[L('nubi', 'flat', '응애. 삼겹살.', c='nubi', lol=3)], early=[L('nubi', 'whoop', '삼겹, 아니, 응애!', c='nubi', lol=2)], late=[L('yeong', 'dry', '얘가 말이 늦어요. 병원비는 빠르고.', c='yeong', lol=2)]),
  dict(do='punch', w='nubi', say='한 번 더, 아기인 척한다', setup=L('oks', 'gossip', '이는 다 났어?', c='nubi'),
   hit=[L('nubi', 'bright', '났는데, 하나는 싸우다 나갔어. 응애.', c='nubi', lol=3)], early=[L('nubi', 'flat', '응. 애.', c='nubi', lol=2)], late=[L('nubi', 'groan', '아, 담배 피우고 싶다. 응애.', c='nubi', lol=3)]),
  L('oks', 'sly', '저 두 양반은 누구고?', c='two', p=.3), L('band', 'prim', '사촌입니다.', c='band'), L('bang', 'bright', '한 침대에서 자요! 사촌이니까요!', c='bang', lol=3), L('oks', 'sly', '사촌. 아, 사촌.', c='hand', p=.4)]),
 dict(id='e', title='모자 밑에서 나는 소리', stage='visit', hand=1, lines=[
  L('oks', 'worry', '근데 이게 무슨 소리야? 식탁이 떨어.', c='table', buzz=1, p=.6),
  L('yeong', 'hush', '켜졌다. 지금 3단계야. 10단계까지 있어.', c='yeong', lol=2),
  L('bang', 'crack', '노래해요! 다 같이! 저 소리보다 크게!', c='bang'),
  dict(do='drown', w='bang', ask='누르고 있으면 노래가 커진다. 소음을 덮되, 너무 크면 들킨다', secs=8,
   good=[L('oks', 'warm', '어머, 노래 잘하네. 배꼽 밑까지 울려.', c='hand', lol=3)],
   bad=[L('oks', 'dry', '벌 키워?', c='hand', p=.2), L('yeong', 'panic', '네. 아주 큰 벌이요. 10단계짜리.', c='yeong', lol=3)]),
  L('oks', 'bright', '노래를 들으니까 배고프네. 저 모자 밑에 토스트 있지? 냄새나.', c='hand', buzz=0),
  dict(do='guess', w='bang', ask='토스트가 든 모자를 고른다', items=dict(
   beer=[L('oks', 'dry', '이건 맥주잖아.', c='it'), L('nubi', 'panic', '보리차야! 보리가 술 마시고 운 거!', c='nubi', lol=2)],
   photo=[L('oks', 'sly', '남자 둘이 결혼하는 사진이네?', c='it', p=.2), L('band', 'panic', '회사 야유회였습니다.', c='band', lol=2), L('chuk', 'smug', '부서가 아주 화목했지.', c='chuk', lol=3)],
   mass=[L('oks', 'sly', '이거 안마기네.', c='it'), L('yeong', 'sly', '네, 어깨용이요. 어깨가 좀 아래쪽에 있는 분들한테 인기예요.', c='yeong', lol=3)],
   fluff=[L('oks', 'dry', '이 하얀 건 뭐야?', c='it'), L('chuk', 'dry', '베갯솜이오. 한 줌이면 베개가 말을 걸지.', c='chuk', lol=2)],
   brush=[L('oks', 'dry', '칫솔이 왜 여섯 개야?', c='it'), L('bang', 'panic', '이빨을 하나씩 따로 닦아요!', c='bang', lol=2)],
   toast=[L('oks', 'bright', '여기 있네! 버터 냄새 좀 봐.', c='it', p=.3)])),
  L('chuk', 'hush', '저거 보풀 버터야.', c='chuk', gaze='hand', aud='gasp'),
  L('band', 'hush', '몇 인분입니까?', c='band', p=.3),
  L('chuk', 'dry', '코끼리 한 마리.', c='chuk', lol=3),
  ear(L('nugu', 'worry', '저기요. 새 주인은 할머니가 드시는 거 원하지 않을 거예요.', c='nugu'), [L('nubi', 'hush', '네가 그걸 어떻게 알아, 짐?', c='nubi'), L('nugu', 'shy', '샘이요. 저기, 제가,', c='nugu', p=.3), L('nubi', 'hush', '쉿! 지금 재밌어!', c='nubi', lol=2)]),
  dict(do='pick', id='eat', w='bang', ask='베티가 보풀 토스트를 집었다!', secs=8, none=0, opts=[
   ('betty', '그냥 둔다. 취하면 계약서를 못 읽는다', [L('bang', 'crack', '맛있게 드세요! 천천히요! 아주 천천히요!', c='hand', eat=1, lol=2)]),
   ('ben', '말린다! 할머니가 죽는다', [L('bang', 'panic', '안 돼요! 그건 벤 거예요!', c='bang'), L('band', 'panic', '제 겁니다. 제가 다 먹겠습니다.', c='band', eat=1, aud='gasp'), L('chuk', 'worry', '벤. 그거 코끼리 한 마리라니까.', c='chuk', lol=2)])])]),
 dict(id='h', title='삼십 분 뒤', cut='sting1', stage='visit', need=['eat', 'betty'], hand=1, dizzy='hand', lines=[
  L('oks', 'dizzy', '어머, 냉장고가 나한테 윙크했어.', c='hand', p=.2),
  L('nubi', 'bright', '그거 나야!', c='nubi', lol=3),
  L('oks', 'dizzy', '기분 좋다. 나 손가락이 다섯 개나 있어. 부자야.', c='hand', lol=2),
  L('oks', 'warm', '나도 옛날에 이 집에서 살았어. 사촌이랑. 삼십 년을.', c='hand', p=.4),
  dict(do='punch', w='yeong', say='사촌이 아니라고 말해 준다', setup=L('oks', 'warm', '둘 다 여자였고, 침대는 하나였지. 사촌이니까.', c='hand'),
   hit=[L('yeong', 'sly', '할머니, 그건 사촌이 아니라 마누라예요.', c='yeong', lol=3)],
   early=[L('yeong', 'gossip', '할머니, 그건, 아, 계속하세요. 재밌어진다.', c='yeong', lol=2)],
   late=[L('chuk', 'dry', '나도 사촌이 하나 있소. 어젯밤에 같이 침대를 부쉈지.', c='chuk', lol=3)]),
  L('oks', 'laugh', '그땐 그렇게 말해야 방을 줬어. 하도 열받아서 내가 이 건물을 사 버렸지!', c='hand', aud='clap'),
  L('oks', 'confess', '그 사람 죽고 나니까 서류에 룸메이트라고 적히더라. 삼십 년을 살았는데. 룸메이트.', c='hand', aud='aww', p=1.0),
  L('band', 'worry', '박사님. 우리 서류에는 뭐라고 적혀 있습니까.', c='two', p=.5),
  L('chuk', 'cold', '자네 서류에 나는 없네.', c='two', gaze='band', aud='ooh', p=.8)]),
 dict(id='k', title='삼십 분 뒤', cut='sting1', stage='visit', need=['eat', 'ben'], hand=1, dizzy='band', lines=[
  L('band', 'dizzy', '여러분. 숫자가 보입니다. 전부 벗고 있습니다.', c='band', lol=3),
  L('chuk', 'worry', '벤, 내 눈 봐. 몇 개야?', c='two', gaze='band'),
  L('band', 'giddy', '여덟 개입니다. 전부 예쁩니다.', c='two', lol=2, aud='aww'),
  L('oks', 'dry', '저 양반은 왜 저래?', c='hand', gaze='band', p=.2),
  L('nubi', 'bright', '탄수화물이 세!', c='nubi', lol=2),
  L('band', 'giddy', '올해 세금은 엉덩이로 내겠습니다. 양쪽 다 성실합니다.', c='band', lol=3),
  L('yeong', 'gossip', '녹음해, 녹음해. 이거 평생 써먹자.', c='yeong', lol=2),
  dict(do='punch', w='bang', say='얼른 둘러댄다', setup=L('band', 'dizzy', '저는 거짓말을 못 하겠습니다. 저 사람은 사촌이 아닙니다.', c='two'),
   hit=[L('bang', 'panic', '육촌이에요!', c='bang', lol=3)],
   early=[L('bang', 'crack', '사, 오, 아니, 육촌이에요! 지금 세는 중이에요!', c='bang', lol=3)],
   late=[L('oks', 'sly', '그럼 뭔데?', c='hand', p=.4), L('nubi', 'panic', '화장실 물 넘친다!', c='nubi', lol=2)]),
  L('band', 'confess', '저 사람이 코를 골면 저는 안심이 됩니다. 아직 살아 있구나. 그래야 잠이 옵니다. 11년째 그렇게 잡니다.', c='two', gaze='chuk', aud='aww', p=1.0),
  L('chuk', 'confess', '그런 말은 맨정신에 하게.', c='two', gaze='band', p=.7),
  L('oks', 'warm', '내 사촌도 코를 골았어. 삼십 년을 한 침대에서. 그 사람 죽고 나니까 서류에는 룸메이트라고 적히더라.', c='hand', aud='aww', p=1.0)]),
 dict(id='i', title='서류', stage='visit', hand=1, paper=1, lines=[
  L('oks', 'ham', '자, 새 주인한테 넘길 서류야. 여기 적어. 이 집에 누가 누구랑 사는지.', c='table', p=.4),
  ear(L('nugu', 'worry', '저기, 그 서류요. 제가 부탁한 건데요.', c='nugu'), [L('yeong', 'hush', '팸, 지금 분위기 좋잖아. 조용히 해.', c='yeong', lol=2), L('nugu', 'flat', '샘이요.', c='nugu', lol=2)]),
  L('bang', 'hush', '벤. 펜이 벤한테 있어요.', c='two', gaze='band', p=.5),
  dict(do='pick', id='truth', w='band', ask='벤은 서류에 뭐라고 적을까?', secs=0, none=0, opts=[
   ('yes', '사실대로 말한다', []),
   ('no', '끝까지 거짓말한다', [L('band', 'cold', '저와 루시 씨. 부부 한 쌍입니다. 나머지는, 가구입니다.', c='band', aud='gasp', p=.7), L('chuk', 'cold', '가구라.', c='two', gaze='band', aud='ooh', p=.9)])])]),
 dict(id='t', title='맨 위 칸', stage='visit', need=['truth', 'yes'], hand=1, paper=1, lines=[
  dict(do='say', w='band', t='이 사람이 제 남편입니다.', secs=2.2, cut=.55, first=1, by=[L('nubi', 'panic', '토스트에 불났다!', c='nubi', lol=2)], out=[]),
  dict(do='say', w='band', t='이 사람이 제 남편입니다.', secs=2.6, cut=.62, by=[L('bang', 'bright', '커피 드실 분!', c='bang', lol=2), L('band', 'scold', '아무도 안 마십니다!', c='band', lol=2)], out=[]),
  dict(do='say', w='band', t='이 사람이 제 남편입니다.', secs=3.0, final=1, by=[], out=[L('band', 'confess', '이 사람이 제 남편입니다. 11년 됐습니다. 사촌이 아닙니다. 이름은 맥스입니다.', c='two', aud='clap', p=1.0)]),
  L('chuk', 'warm', '자네가 내 이름을 부른 게 얼마 만이지?', c='two', gaze='band', p=.3),
  L('band', 'confess', '11년 만입니다. 아껴 뒀습니다.', c='two', gaze='chuk', aud='aww', p=.6),
  L('oks', 'ham', '알아. 나 바로 아래층 살잖아. 천장이 11년 동안 중계해 줬어.', c='hand', lol=3),
  L('oks', 'scold', '어젯밤엔 우리 집 전등이 떨어졌어. 침대 부쉈지? 물어내.', c='hand', gaze='band', lol=3),
  L('band', 'prim', '영수증을 주시면 처리하겠습니다.', c='band', lol=1),
  L('oks', 'dry', '그럼 아까 그 색시는 뭐야?', c='hand', need=BEN, p=.2), L('yeong', 'bored', '대여예요.', c='yeong', need=BEN, lol=3),
  L('oks', 'dry', '그럼 아까 그 뜨거운 신랑은 뭐야?', c='hand', need=MAX, p=.2), L('chuk', 'smug', '뜨거운 건 맞소. 상대가 틀렸지.', c='chuk', need=MAX, lol=3),
  L('oks', 'dry', '그럼 쟤는 누구 애야?', c='hand', gaze='nubi', need=JOSH, p=.2), L('nubi', 'flat', '나 서른넷이야. 맥주 줘.', c='nubi', need=JOSH, lol=3),
  L('oks', 'hush', '그리고 루시. 지난번에 보낸 거, 건전지 빼먹었더라.', c='hand', gaze='yeong', p=.6),
  L('yeong', 'gossip', '고객님이 장미소녀 77님이셨어요?', c='yeong', lol=3)]),
 dict(id='z1', title='집주인', end='home', stage='visit', need=['end', 'home'], hand=1, paper=1, lines=[
  L('oks', 'warm', '그럼 됐네. 새 주인, 계약서 고쳐 써.', c='hand', gaze='nugu', p=.8),
  L('bang', 'whoop', '새 주인이 여기 있어요? 누구요?', c='wide', p=.4),
  L('nugu', 'shy', '저요.', c='nugu', aud='gasp', p=.8),
  L('bang', 'crack', '잠깐만요. 이름이, 이름이 뭐였죠?', c='bang'),
  dict(do='pick', id='name', w='bang', ask='새 주인의 이름은?', secs=9, none=1, opts=[
   ('tim', '팀', [L('nugu', 'dry', '샘이요. 그래도 사람 이름이네요. 지난번엔 의자라고 부르셨어요.', c='nugu', lol=3)]),
   ('jim', '짐', [L('nugu', 'dry', '샘이요. 그래도 사람 이름이네요. 지난번엔 의자라고 부르셨어요.', c='nugu', lol=3, same=1)]),
   ('sam', '샘', [L('nugu', 'warm', '제 이름을 부르셨어요. 11년 만에 처음이에요.', c='nugu', aud='aww', p=.6)])]),
  L('nugu', 'shy', '석 달 전에 복권에 당첨됐어요. 말했는데요. 여기서요. 건배도 했어요. 냉장고랑요.', c='nugu', lol=3),
  L('nugu', 'warm', '그래서 이 집을 샀어요. 아무도 쫓겨나지 말라고요.', c='nugu', aud='aww', p=.8),
  L('oks', 'warm', '계약서엔 뭐라고 쓸까?', c='hand', gaze='nugu', p=.2),
  L('nugu', 'confess', '부부 한 쌍은 지우고요. 가족 하나, 여섯 명이요.', c='wide', aud='clap', p=.8),
  L('yeong', 'sly', '가족끼리는 월세 안 내지?', c='yeong', p=.5),
  L('nugu', 'flat', '내세요. 이제 저한테요.', c='nugu', lol=3),
  L('chuk', 'dry', '좋은 분인 줄 알았는데. 진짜 집주인이군.', c='chuk', lol=2),
  L('bang', 'bright', '어? 방금 누가 말했어요?', c='bang', p=.5),
  L('nubi', 'bright', '집주인!', c='wide', lol=3, p=.6)]),
 dict(id='z2', title='새 주인을 기다리며', end='wait', stage='visit', need=['end', 'wait'], hand=1, paper=1, lines=[
  L('oks', 'warm', '그럼 됐네. 난 간다. 새 주인한테 인사나 잘해. 아까부터 와 있던데.', c='hand', gaze='nugu', p=.6),
  L('bang', 'whoop', '벌써 왔대요! 어디 계시지?', c='wide', hand=0),
  L('band', 'prim', '전원 정렬하십시오. 첫인상이 중요합니다.', c='wide'),
  L('nugu', 'shy', '저기요.', c='nugu', p=.3),
  L('yeong', 'hush', '쉿. 새 주인 온다잖아.', c='yeong', lol=3),
  L('chuk', 'dry', '돈 많은 사람은 원래 늦게 오지.', c='chuk', lol=1),
  L('nugu', 'shy', '열쇠는 여기 둘게요.', c='key', lol=2, p=.4),
  L('bang', 'bright', '어? 방금 누가 말했어요?', c='bang', p=.25), L('nubi', 'flat', '냉장고.', c='nubi', lol=2, p=.4),
  L('nugu', 'dry', '다음 달부터 월세 올릴게요.', c='nugu', lol=3, p=.8)]),
 dict(id='z3', title='제일 조용한 세입자', end='fridge', stage='visit', need=['end', 'fridge'], hand=1, dizzy='hand', paper=1, lines=[
  L('oks', 'dizzy', '부부는 안 돼. 시끄러워. 난 이 집에서 제일 조용한 애랑 계약할래.', c='hand', p=.4),
  L('bang', 'worry', '제일 조용한 애가 누군데요?', c='bang', p=.3),
  L('oks', 'dizzy', '냉장고.', c='hand', lol=3),
  L('nubi', 'whoop', '나?', c='nubi', p=.3), L('oks', 'dry', '아니. 진짜 냉장고.', c='hand', lol=3, sfx='stamp', p=.4),
  L('band', 'flat', '법적으로 저희는 이제 냉장고네 집에 얹혀삽니다.', c='band', lol=3, hand=0),
  L('bang', 'crack', '냉장고님, 저희 쫓아내실 거예요?', c='wide', p=1.0),
  L('nubi', 'hush', '생각해 본대.', c='nubi', lol=3),
  L('chuk', 'cold', '11년을 같이 살고 가구가 됐군.', c='two', gaze='band', p=.4),
  L('band', 'confess', '제일 아끼는 가구입니다.', c='two', gaze='chuk', aud='aww', p=.4),
  L('chuk', 'dry', '오늘 밤은 자네가 바닥이야.', c='two', lol=3),
  L('nugu', 'shy', '저기, 그 냉장고도 제 건데요. 건물도요.', c='nugu', p=.6),
  L('bang', 'bright', '어? 방금 누가 말했어요?', c='bang', p=.25), L('nubi', 'panic', '냉장고님이 말씀하셨다!', c='wide', lol=3, p=.6)]),
 dict(id='z4', title='다섯 번째 결혼', cut='sting2', end='wedding', stage='visit', need=['end', 'wedding'], hand=1, dizzy='band', paper=1, lines=[
  L('oks', 'sly', '부부라고? 그럼 결혼사진이 있어야지. 없으면 지금 해. 주례는 내가 볼게.', c='hand', aud='gasp', p=.5),
  L('chuk', 'cold', '잘됐군. 난 하객석에 앉지.', c='chuk', gaze='band', aud='ooh'),
  L('oks', 'ham', '신부 루시. 이 남자를 남편으로 맞겠습니까?', c='pair'),
  L('yeong', 'bored', '네. 다섯 번째인데요, 뭐. 도장 열 개 모으면 한 번은 공짜예요.', c='yeong', lol=3),
  L('oks', 'ham', '이 결혼에 이의 있는 사람?', c='wide', p=.3),
  dict(do='pick', id='object', w='band', ask='이의 있는 사람?', secs=7, none=1, opts=[
   ('yes', '벤이 손을 든다', [L('band', 'crack', '이의 있습니다! 신부가 틀렸습니다! 제 남편은 저기 있습니다!', c='two', aud='clap', p=.6), L('oks', 'laugh', '그 말 듣는 데 11년 걸렸네! 천장 뚫고 올라올 뻔했어!', c='hand', lol=3), L('yeong', 'dry', '또 차였네. 이번엔 3분 만에.', c='yeong', lol=3), L('chuk', 'warm', '맨정신에 한 번 더 해 주게.', c='two', gaze='band', aud='aww'), L('band', 'giddy', '내일 아침 아홉 시에 하겠습니다.', c='two', lol=3)]),
   ('no', '가만히 있는다', [L('oks', 'ham', '그럼 부부가 됐음을 선언한다!', c='hand', sfx='stamp', p=.4), L('chuk', 'cold', '축하하네. 난 11년째 하객이야.', c='chuk', gaze='band', aud='aww', p=.8), L('yeong', 'sly', '자기야. 첫날밤은 어떻게 할까?', c='pair', p=.3), L('band', 'dizzy', '맥스랑 하겠습니다.', c='pair', lol=3), L('yeong', 'bored', '그래. 내 결혼은 다 그랬어.', c='yeong', lol=3)])]),
  L('nugu', 'shy', '저기, 축의금 냈는데요. 건물로요.', c='nugu', p=.6),
  L('bang', 'bright', '어? 방금 누가 말했어요?', c='bang', p=.25), L('nubi', 'flat', '냉장고.', c='nubi', lol=3, p=.6)])]
ENDS = [   # the first whose answers fit
 dict(id='home', need=[['truth', 'yes'], ['ears', 2, 3]], title='집주인', said='샘의 말을 들어 준 덕분에, 여섯은 가족이 됐다. 월세는 그대로다.'),
 dict(id='wait', need=[['truth', 'yes']], title='새 주인을 기다리며', said='여섯은 밤새 새 주인을 기다렸다. 샘은 옆에서 같이 기다렸다.', hint='손을 드는 사람이 있으면, 한 번쯤 들어 보세요.'),
 dict(id='fridge', need=[['truth', 'no'], ['eat', 'betty']], title='제일 조용한 세입자', said='냉장고는 좋은 집주인이었다. 말이 없고, 속이 차갑다.', hint='벤이 사실대로 적었다면 어땠을까요?'),
 dict(id='wedding', need=[['truth', 'no'], ['eat', 'ben']], title='다섯 번째 결혼', said='결혼은 3분 만에 끝났다. 루시의 기록은 아니다.', hint='벤이 사실대로 적었다면 어땠을까요?')]
def lines(x):
    if isinstance(x, dict):
        if 'w' in x and 'e' in x: yield x; return
        x = list(x.values())
    if isinstance(x, (list, tuple)):
        for y in x: yield from lines(y)
def every():   # words already said the same way are not said twice: the take is the first one's
    seen = {}; q = []
    for s in S:
        for i, l in enumerate(lines(s['lines'])): l['v'] = seen.setdefault((l['w'], l['e'], l['t']), f"{l['w']}_s1_{s['id']}{i}"); q.append(l)
    say = [x for s in S for x in s['lines'] if x.get('do') == 'say']
    for x in say: x['me'] = say[-1]['out'][0]['v']   # what is heard while the button is down
    return q
def spoken(): return {l['v']: (l['w'], l['e'], l['t']) for l in every()}
if __name__ == '__main__':
    S = json.loads(json.dumps(S)); q = every(); v = spoken()
    json.dump(dict(id='s1', no='1화', title='계약서상 부부', scenes=S, ends=ENDS), open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'sit1.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    from collections import Counter; print(len(q), 'lines', len(v), 'takes', sum(len(x[2]) for x in v.values()), 'letters', dict(Counter(x[0] for x in v.values())))

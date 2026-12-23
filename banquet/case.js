// Case generator: pure logic, no rendering. Innocents tell the truth, except one who lies for love.
export const HAT = { tall: '실크해트', bowl: '중산모', bare: '짧은 머리', long: '긴 머리', bun: '올린 머리' };
export const FACE = ['흰', '검은', '금빛', '핏빛'], COAT = ['파란', '붉은', '녹색', '보라색', '잿빛'];
export const HAND = ['왼손', '오른손'], SCENT = ['장미', '담배', '정향'];
export const LORDS = ['모르칸트 백작', '벨그라브 남작', '오스테르 공작', '루비네 자작', '카스팔 후작', '드레몽 경', '발타자르 판관', '녹스 의사', '페로 은행장', '실뱅 시인', '우고 대주교', '하르만 제독'];
export const LADIES = ['이졸데 부인', '클로에 부인', '베아트리체 부인', '로잘리 부인', '오필리 부인', '마르고 부인', '셀레스트 부인', '비비안 부인', '아델 부인'];

// Korean particle by final consonant.
export const josa = (n, a, b) => n + ((n.charCodeAt(n.length - 1) - 0xAC00) % 28 ? a : b);
// Everybody comes as { id, name, traits: [head, mask, colour], dancing, lady }. Ten of them sat at the first victim's table, six gentlemen and four ladies:
// the killer is one of the ten, and so is the one who lies for love. The other eight are witnesses, and a witness never lies.
export function makeCase(all, rnd = Math.random) {
  const int = n => Math.floor(rnd() * n), mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const men = mix(all.filter(p => !p.lady)), women = mix(all.filter(p => p.lady)), table = mix([...men.slice(0, 6), ...women.slice(0, 4)]), wits = mix([...men.slice(6), ...women.slice(4)]);
  const [killer, lover, ...rest] = table, P = {}, say = (l, his, hers) => l.lady ? hers : his; for (const l of table) P[l.id] = { hand: int(2), scent: int(3) };
  const pairs = []; while (rest.length >= 4) pairs.push([rest.pop(), rest.pop()]);
  for (const [a, b] of pairs) { P[a.id].claim = b.id; P[b.id].claim = a.id; }
  for (const a of rest) P[a.id].claim = null;
  const [pk, pl] = mix(pairs), breaker = pk[int(2)], fooled = pl[int(2)], mistress = wits.find(w => !w.lady != !lover.lady);
  P[killer.id].claim = breaker.id; P[lover.id].claim = fooled.id;
  const seen = mix([...pairs.map(([a, b]) => [`${josa(a.name, '과', '와')} ${josa(b.name, '이', '가')} 함께 있는 걸`, '틀림없']), ...rest.map(a => [`${josa(a.name, '이', '가')} 기둥 옆에 혼자 서 있는 걸`, '피는 묻지 않았'])]); let n = 0;
  for (const l of wits) if (l == mistress) P[l.id] = { say: say(l, `${josa(lover.name, '은', '는')} 나와 커튼 뒤에 있었소. 남들에게는 거짓말을 할 거요. 비밀로 해 주시오.`, `${josa(lover.name, '은', '는')} 저와 커튼 뒤에 있었어요. 남들에게는 거짓말을 할 거예요. 비밀로 해 주세요.`), note: `${josa(lover.name, '은', '는')} 커튼 뒤에 함께 있었다고 한다` };
    else { const [t, sure] = seen[n++ % seen.length]; P[l.id] = { say: say(l, `${t} 보았소. ${sure == '틀림없' ? '틀림없소' : '피는 묻지 않았더군'}.`, `${t} 봤어요. ${sure == '틀림없' ? '틀림없어요' : '피는 묻지 않았고요'}.`), note: `${t} 보았다고 한다` }; }
  const talk = l => { // gossip: an observable habit of somebody at the table; the killer misreports one
    const O = table.filter(o => o != l), o = O[int(O.length)], q = P[o.id], lie = l == killer, h = lie ? 1 - q.hand : q.hand; return rnd() < .5 || lie ? { say: `${josa(o.name, '은', '는')} ${HAND[h]}을 쓰${say(l, '더군', '더군요')}.`, note: `${josa(o.name, '은', '는')} ${HAND[h]}잡이라고 한다` } : { say: `${o.name}의 장갑에서 ${SCENT[q.scent]} 냄새가 ${say(l, '났소', '났어요')}.`, note: `${o.name}의 장갑에서 ${SCENT[q.scent]} 냄새가 났다고 한다` };
  };
  for (const l of all) P[l.id].gossip = talk(l);
  const [hat, face, coat] = killer.traits, k = P[killer.id], scrap = '굳은 손아귀에 뜯어낸 삼베 조각이 있다. ';
  const hidden = mix([[`상처가 ${k.hand ? '오른쪽 위에서' : '왼쪽 위에서'} 비스듬히 들어갔다. 살인자는 ${HAND[k.hand]}잡이다.`, `${HAND[k.hand]}잡이`], [`찢긴 옷깃에 ${SCENT[k.scent]} 냄새가 배어 있다. 희생자의 것이 아니다.`, `${SCENT[k.scent]} 냄새`]]);
  const open = mix([[scrap + { tall: '안쪽에 실크해트의 검은 비단 보풀이 묻어 있다. 살인자는 삼베를 모자 속에 숨기고 다닌다.', bowl: '안쪽에 중산모의 갈색 펠트 보풀이 묻어 있다. 살인자는 삼베를 모자 속에 숨기고 다닌다.', bare: '짧은 머리카락이 몇 올 엉겨 있다. 살인자는 모자를 쓰지 않고, 머리가 짧다.', long: '길고 젖은 머리카락 한 뭉치가 함께 뽑혀 나왔다. 살인자는 머리가 길다.', bun: '안쪽에 머리핀 하나가 걸려 있다. 살인자는 머리를 틀어 올렸다.' }[hat], HAT[hat]], [`손톱 밑에 삼베 올과 ${FACE[face]} 물감이 끼어 있다. 살인자가 얼굴에 두른 천 밑, 가면까지 할퀸 흔적이다.`, `${FACE[face]} 가면`], [`칼자루에 ${COAT[coat]} 실오라기가 감겨 있다. 살인자의 검은 망토 밑, 옷자락에서 풀린 실이다.`, `${COAT[coat]} 옷`]]);
  // What the bell-ringer rules out is always something worn by somebody else at the table.
  const not = (i, v) => { const L = mix([...new Set(table.map(l => l.traits[i]))].filter(x => x != v)); return [L[0], L[1] ?? L[0]]; }, nh = not(0, hat), nf = not(1, face), nc = not(2, coat);
  const words = mix([[`삼베를 벗은 머리는 ${HAT[nh[0]]}도 ${HAT[nh[1]]}도 아니었어`, `머리: ${HAT[nh[0]]}, ${HAT[nh[1]]} 아님`], [`삼베 밑에 쓴 건 ${FACE[nf[0]]} 가면도 ${FACE[nf[1]]} 가면도 아니었어`, `가면: ${FACE[nf[0]]}, ${FACE[nf[1]]} 아님`], [`망토 밑에 입은 건 ${COAT[nc[0]]} 옷도 ${COAT[nc[1]]} 옷도 아니었어`, `옷: ${COAT[nc[0]]}, ${COAT[nc[1]]} 아님`], ['그 식탁에서 거짓말하는 사람은 둘이야. 하나는 사랑 때문에, 하나는 피 때문에', '거짓말쟁이는 둘. 사랑과 피'], [killer.dancing ? '춤추던 손으로 목을 땄어' : '춤은 추지 않아. 그저 바라볼 뿐이야', killer.dancing ? '춤추는 사람' : '춤추지 않는 사람']]);
  return { table: table.map(l => l.id), killer: killer.id, lover: lover.id, mistress: mistress.id, breaker: breaker.id, P, evidence: [...hidden, ...open], words, motive: int(4) };
}
// Who claims a companion that does not claim them back?
export const liars = (c, ids) => ids.filter(i => c.P[i].claim != null && c.P[c.P[i].claim].claim != i);

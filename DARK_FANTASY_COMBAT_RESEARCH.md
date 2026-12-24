# Ashen Vale — 상용 ARPG 수준 전투를 위한 근거 조사

작성 2026-12-11. 공개된 개발자 글·GDC 자료·공식 블로그·데이터 위키·three.js 문서와 소스만 읽고 정리했다(영상·에셋은 내려받지 않음).
표기 규칙:
- **[공식]** 개발사·엔진 문서·개발자 본인 발언
- **[데이터]** 게임 파일 추출이나 커뮤니티 실측(공식 아님)
- **[2차]** 요약 기사·벤더 가이드·타인의 정리
- **[추정]** 이 문서에서 계산하거나 추론한 값

찾지 못한 숫자는 "출처 없음"이라고 적었다. 프레임 수는 출처마다 기준 fps가 다르다(엘든 링 30 fps, 디아블로 60 tick).

---

## 0. 출처 표

| # | 제목 | 게시처 / 저자 | URL | 얻은 것 |
|---|---|---|---|---|
| 1 | Game developers explain what makes God of War (2018)'s combat tick | PlayStation Blog, 2022 (Christian Wohlwend 외) | https://blog.playstation.com/2022/10/04/game-developers-explain-what-makes-god-of-war-2018s-combat-tick/ | hit stop: 공격자·피격자 둘 다 첫 피격 프레임에서 정지. 카메라 흔들림을 크게 줄여 가독성 확보. 저음 강타 + 고음 베기 소리 |
| 2 | Evolving Combat in God of War for a New Perspective (GDC 2019 슬라이드) | Mihir Sheth, Santa Monica Studio | https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf | 피격 반응의 뒤로 밀림(translation)을 줄인 이유, Strike Assist(맞은 적을 화면 안으로 끌어오는 궤적 보정) |
| 3 | Combat Canceled: God of War & Action Game Design | Eric Williams, Game Developer, 2008 | https://www.gamedeveloper.com/game-platforms/combat-canceled-i-god-of-war-i-action-game-design | 부분/완전 캔슬, Buffer/Instant 입력, 60프레임 예시(타격 15–20, 콤보 캔슬 21부터) |
| 4 | Diablo IV Quarterly Update — December 2021 | Blizzard (Daniel Briggs, VFX 리드) | https://news.blizzard.com/en-gb/article/23746639/diablo-iv-quarterly-updatedecember-2021 | 여러 프레임에 걸친 animated payload, D3/D4 Whirlwind 구조, 맞은 부위에서 피·방향성 래그돌 힘, VFX 가독성 원칙 |
| 5 | Attack Speed Mechanics in Diablo 4 | Maxroll | https://maxroll.gg/d4/resources/attack-speed-mechanics | 60 fps 고정 엔진, 무기별 기본 APS, 프레임 브레이크포인트, Whirlwind 틱 프레임 표 |
| 6 | Diablo 3 Attack Speed & Breakpoints Explained | Maxroll | https://maxroll.gg/d3/resources/attack-speed-breakpoints-explained | D3 = 60 tick/s, 애니메이션 길이(FPA)를 APS로 산출, 시전 동작 스킬은 이동을 멈춤 |
| 7 | Waste WW Rend Barbarian Guide (D3) | Maxroll | https://maxroll.gg/d3/guides/waste-set-ww-rend-barbarian-guide | D3 Whirlwind 틱 브레이크포인트(30→25 프레임), 공격 속도에 비례 |
| 8 | Animation Cancelling Not an Exploit or Bug | PureDiablo (D4 베타 Blizzard 답변 인용) | https://www.purediablo.com/animation-cancelling-not-an-exploit-or-bug | D4 베타의 이동 캔슬은 반응성을 위한 의도된 설계 |
| 9 | BlizzCon 2011: Diablo 3 … sound panel | GameFront (Kris Giampa 발표 요약) | https://www.gamefront.com/news/blizzcon-2011-diablo-3-has-15000-lines-of-dialogue-a-soundtrack-that-can-be-recognized-by-a-single-chord | 스킬 소리를 시전 → 루프 → 임팩트 3단계로 나누고 각각 음량·길이·피치를 무작위화 |
| 10 | Interview: Why Diablo 4 Sounds So Haunting | ScreenRant (Dan Christian, Blizzard) | https://screenrant.com/diablo-4-sound-music-interview/ | "living audio": 모든 효과음을 매번 피치·음량 무작위. 맞으면 뼈 부러지는 소리 + 피 |
| 11 | How Audio Design Enhances Diablo 2 | Game Developer | https://www.gamedeveloper.com/audio/how-audio-design-enhances-diablo-2 | 맞은 쪽 재질(가죽/사슬)에 따라 임팩트 소리를 다르게 |
| 12 | Interview: PoE2 Game Director Jonathan Rogers | MMORPG.com | https://www.mmorpg.com/interviews/interview-path-of-exile-2s-game-director-jonathan-rogers-chats-gameplay-intentions-inclusions-and-improvements-2000130901 | 공격 중 이동 → 스킬을 느리게 해도 빠르게 느껴짐. 한손/양손 무기 체감 차이를 키움 |
| 13 | PAX West PoE2 Interview with Jonathan Rogers / PoE2 hands-on | Maxroll / PC Gamer | https://maxroll.gg/poe/news/pax-west-path-of-exile-2-interview-with-jonathan-rogers , https://www.pcgamer.com/path-of-exile-2-hands-on-preview/ | 거의 모든 근접 스킬에 이동 내장, 쿨다운 없는 구르기가 긴 공격을 캔슬 |
| 14 | Movement speed | poewiki.net | https://www.poewiki.net/wiki/Movement_speed | PoE 기본 이동 속도 3.7 m/s |
| 15 | PoE2 스킬 사용 중 이동 속도 페널티 실험 | note.com (플레이어 실험) | https://note.com/koni_pu3/n/n309228e6e2c4 | 공격·시전 중 이동 시 약 70% 감속(비공식 실측) |
| 16 | Making Skills Feel More Responsive | Last Epoch 개발 블로그 (EHG) | https://forum.lastepoch.com/t/making-skills-feel-more-responsive/17085 | 총 길이는 그대로 두고 임팩트를 앞당김, follow-through를 이동으로 끊을 수 있게 |
| 17 | New Items, Animations, and QoL (Season 4) / Looking Ahead | Last Epoch (EHG) | https://forum.lastepoch.com/t/new-items-animations-and-quality-of-life-coming-to-last-epoch-march-26/80545 , https://forum.lastepoch.com/t/looking-ahead-in-last-epoch/80230/1 | 적 종류별 additive 피격 동작, 맞은 팔다리에 힘 적용, 상·하체 독립 애니메이션 |
| 18 | Elden Ring frame data (게임 파일 추출, patch 1.17.3) | AtomechLLC game-animation-library. 이름은 Emilia의 Frame Data Explorer 기준 | https://github.com/AtomechLLC/game-animation-library , https://er-frame-data.nyasu.business/ | 대검·특대검 2h R1 콤보의 발생/판정/캔슬/하이퍼아머 프레임 |
| 19 | Poise | Elden Ring Wiki (Fextralife) | https://eldenring.wiki.fextralife.com/Poise | 숨은 강인도 HP, 적 강인도 6–15초 후 재생, 플레이어는 30초 후 리셋 |
| 20 | Stop for Big Moments! / Eight Hit Stop Techniques | Masahiro Sakurai on Creating Games (YouTube) | https://www.youtube.com/watch?v=OdVkEOzdCPw , https://www.youtube.com/watch?v=tycbMSjDDLg (요약: https://nintendowire.com/news/2022/12/12/this-week-in-sakurai-12-5-12-11-fine-tuning-hit-stop-and-cheating-the-system/) | 정지 → 정지+진동 → 정지+진동+슬로 단계, "boss stop". 8가지 기법(피격자를 더 흔들기, 지상은 가로·공중은 세로, 공격자는 살짝 계속 움직이기 등) |
| 21 | Hitlag | SmashWiki | https://www.ssbwiki.com/Hitlag | hitlag 공식(피해 비례, 30프레임 상한), 공격자·피격자 모두 적용, 인원수에 따른 감쇠표 |
| 22 | Math for Game Programmers: Juicing Your Cameras With Math (GDC 2016) | Squirrel Eiserloh | http://www.mathforgameprogrammers.com/gdc2016/GDC2016_Eiserloh_Squirrel_JuicingYourCameras.pdf | trauma 모델(shake = trauma² 또는 ³, 선형 감쇠, Perlin), 3D는 회전 흔들림 |
| 23 | The Art of Screenshake | Jan Willem Nijman (Vlambeer), INDIGO 2013 | https://www.youtube.com/watch?v=AJdEqssNZ-U | 히트 슬립, 넉백, 영속성(시체·잔해), 카메라 킥. 20 ms sleep 수치는 2차 요약에서 확인 |
| 24 | The 12 Principles of Animation (In Video Games) / 책 *Game Anim* | Jonathan Cooper | https://www.linkedin.com/pulse/12-principles-animation-video-games-jonathan-cooper | 짧은 anticipation, 무게는 follow-through의 유지 포즈로. hit-frame은 준비 자세 뒤 최대한 빨리 |
| 25 | Sword Animation Reference Guide | AnimationReference.org | https://animationreference.org/blog/sword-animation-reference-guide | 24 fps 베기 타이밍표(준비 1–6, 구동 7–9, 정점 10–11, 회복 12–20), 대검은 회복이 공격보다 김 |
| 26 | Sword Melee Animation Guide | MoCap Online (벤더 블로그) | https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide | 양손 강공격 회복 0.8–1.5 s, 가로 베기 30–60° 지나침, 피격 반응 0.3–0.5 s |
| 27 | Street Fighter 6 / Game Data | SuperCombo Wiki | https://wiki.supercombo.gg/w/Street_Fighter_6/Game_Data | 선입력 4프레임(창 5프레임), 대시 7프레임. 대전 격투 기준의 하한 |
| 28 | WebGLRenderer 문서 | three.js | https://threejs.org/docs/pages/WebGLRenderer.html | compile / compileAsync / initTexture / debug.checkShaderErrors |
| 29 | Release r158 (PR #19752 compileAsync, #19745) | mrdoob/three.js | https://github.com/mrdoob/three.js/releases/tag/r158 | compileAsync 도입, 링크 뒤 블로킹 쿼리를 미룸 |
| 30 | KHR_parallel_shader_compile / WebGL best practices | MDN | https://developer.mozilla.org/en-US/docs/Web/API/KHR_parallel_shader_compile , https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices | COMPLETION_STATUS_KHR 비블로킹 폴링, 그리기 전에 텍스처 업로드 |
| 31 | Noticeable hiccup when a hidden object becomes visible | three.js forum (donmccurdy 외) | https://discourse.threejs.org/t/noticeable-hiccup-freeze-when-not-visible-object-gets-visible-for-the-first-time/64940 | compile은 지오메트리·텍스처를 올리지 않음 → 한 번 실제 render 필요 |
| 32 | Scene freezes when adding dynamically PointLight | three.js forum (Mugen87) | https://discourse.threejs.org/t/scene-freezes-when-adding-dynamically-pointlight/28281 | 조명 수가 바뀌면 모든 조명 재질 재컴파일 → 조명 풀 + intensity 토글 |
| 33 | PSO Precaching for Unreal Engine | Epic Games 문서 | https://dev.epicgames.com/documentation/en-us/unreal-engine/pso-precaching-for-unreal-engine | 업계 표준: 처음 쓰는 셰이더/PSO는 로딩 때 미리 컴파일. 20 ms 넘는 컴파일을 히치로 집계 |
| 34 | webgl_animation_skinning_additive_blending | three.js 예제 | https://threejs.org/examples/#webgl_animation_skinning_additive_blending | AnimationUtils.makeClipAdditive로 locomotion 위에 additive 동작 얹기 |
| 35 | Whirlwind | DiabloWiki | https://www.diablowiki.net/Whirlwind | BlizzCon 2009에서 D3 WW 비주얼 개선(블러 강화, 잔상 복제), 접촉 시 순간 멈춤 |
| 36 | Technical Artist Bootcamp: The VFX of Diablo (GDC 2013) | Julian Love, Blizzard | https://gdcvault.com/play/1017660/Technical-Artist-Bootcamp-The-VFX | 이펙트의 1차 역할은 게임 규칙을 보여 주는 것, 빠른 템포는 공격적으로 읽힘(요약 출처 경유, [2차]) |
| 37 | three.js r187 소스 (프로젝트 내 `game/lib/build/three.module.js`) | mrdoob/three.js | 로컬 파일 | compile은 숨긴 물체 재질도 순회하지만 조명은 보이는 것만 셈. 본 텍스처는 첫 render에서 생성 |

---

## 1. 대검 공격 동작의 구조 (anticipation · contact · follow-through · recovery, 체중 이동, 몸통 회전)

**발견**
- [공식·Cooper #24] 공격 동작은 anticipation / attack / recovery 세 구간이다. anticipation이 길면 조작감을 잃는다. 그래서 준비 자세에서 contact 프레임까지는 최대한 빨리 가고, 무게와 힘은 follow-through에서 강한 포즈를 잠깐 유지해 보여 준다. 준비 자세로 가는 과정을 블렌드에 맡기면 굼떠진다는 경고도 있다.
- [2차 #25] 24 fps 기준 베기 한 번 = 20프레임(0.83 s). 준비·몸통 감기 1–6(250 ms, 체중이 뒷발로, 척추가 꼬이고 칼끝이 손목보다 늦음) → 몸통 구동 7–9(125 ms, **골반이 먼저 돈다**) → 최고 속도 10–11(83 ms, 칼이 손을 앞지름) → 지나침·회복 12–20(375 ms). 비율로 약 30 / 15 / 10 / 45 %. 대검은 회복이 공격보다 길어야 하고, 이것을 빼면 무게가 사라진다.
- [2차 #26] 양손 대검: 골반 회전이 힘을 만들고, 가로 베기는 중심을 30–60° 지나서 감속한다. 칼 속도는 궤적의 60–70 % 지점에서 최대다. 강공격 회복은 0.8–1.5 s. 한손검 동작을 대검에 리타깃하면 어색하다(두 손이 몸 앞에 있어야 하므로).
- [데이터 #18] 엘든 링 대검(Greatsword) 2h R1, 30 fps 프레임:

| 동작 | 발생(첫 판정) | 판정 | 다음 공격 캔슬 | 구르기 캔슬 | 이동 가능 | 전체 | 하이퍼아머 |
|---|---|---|---|---|---|---|---|
| R1-1 | 16f (533 ms) | 16–18 | 26f (867 ms) | 30f (1.00 s) | 44f (1.47 s) | 86f | 9–24 |
| R1-2 | 19f (633 ms) | 19–21 | 31f (1.03 s) | 33f | 49f | 95f | 10–27 |
| R1-3 | 17f (567 ms) | 17–19 | 25f (833 ms) | 30f | 45f | 90f | 10–25 |
| R1-4 | 25f (833 ms) | 25–27 | 46f | 39f | 58f | 99f | 12–31 |
| 차지 R2 | 40f (1.33 s) | 40–42 | 55f | 58f | 73f | 125f | 23–48 |

  특대검(Colossal) R1-1은 발생 18f(600 ms), 공격 캔슬 34f(1.13 s), 구르기 39f로 더 길다. 2h 직검 R1-1은 발생 15f(500 ms), 전체 69f.
  → **[추정]** 무거움의 차이는 발생 시간보다 **판정 뒤 다음 행동까지의 시간**에서 더 크게 난다(직검·대검의 발생 차이 1f, 공격 캔슬 차이는 큼). 하이퍼아머는 발생보다 약 7프레임(230 ms) 먼저 켜진다.
- [공식 #1] God of War: 아주 큰 호와 강한 follow-through. hit stop이 follow-through에 저항감을 준다.
- [공식 #2] God of War: 강한 공격이 Kratos를 앞으로 나아가게 하는 것이 전투의 정체성이다. 다만 카메라 때문에 전진 거리를 줄였다(5장, 9장 참조).
- [2차, IGN First 재게시] 몬스터 헌터 디렉터 Tokuda: 대검 같은 "무거운 템포" 무기를 먼저 재미있게 만들고, 다른 무기는 대검을 기준으로 차별화한다. 원문 IGN 페이지는 확인하지 못했다.

**이 프로젝트에 적용**
- 3연타 각 클립의 시간 비율을 **준비 30 % : 구동+정점 20 % : 지나침·회복 50 %**로 맞춘다. 현재 타격 시각(0.42/0.45/0.6 s)은 엘든 링 대검 발생(0.53–0.63 s)보다 약간 빠른 ARPG 쪽 값이라 유지한다.
- 몸통 회전 순서를 클립 검사 항목으로 둔다: 골반 yaw 피크 → 척추 → 어깨 → 손목·칼끝 순으로 **2–3프레임(30 fps)씩** 늦게. 칼끝 속도 측정 도구(`gtip.js`)로 칼끝 최고 속도가 궤적 60–70 % 지점에 오는지 확인한다.
- 준비 구간: 체중을 뒷발에, 칼끝은 손목보다 뒤에 둔다. 몸통이 서 있으면 칼이 가볍게 보이므로, 막타(머리 위 내려찍기)는 골반을 10–15 cm 낮추고 앞발로 체중을 싣는다 [추정].
- follow-through: 가로 베기는 중심을 30–60° 지나서 멈춘다. 마지막 3–5프레임은 포즈를 유지해서 "읽히는" 시간을 준다(Cooper).
- 히어로 하이퍼아머(피격 경직 무시)는 **준비 시작 후 약 100 ms부터 판정 끝까지** 켠다. 엘든 링 대검이 발생 7f 전부터 판정 직후까지인 것과 같은 모양이다.

---

## 2. 준비 동작과 타격 프레임의 시간 관계 (ARPG 공격 속도 모델)

**발견**
- [데이터 #6] D3 서버는 60 tick/s(1 tick = 16.7 ms)로 돈다. 스킬 애니메이션 길이(FPA)는 APS와 스킬 계수로 계산하고 정수 프레임으로 내림한다. "초당 공격 수" = 60 / FPA. 예: 계수 4.0인 Strafe는 3.2 APS에서 4 FPA(초당 15회).
- [데이터 #5] D4도 60 fps 고정이고, 공격 속도는 프레임을 정수로만 깎는다(브레이크포인트). 기본 APS는 양손 도끼·철퇴·폴암 0.9, **양손검 1.0**, 한손+방패 1.1, 쌍검 1.1, 단검 1.2. 실측 예: Puncture는 1.1 APS에서 26f(433 ms), 2.93 APS에서 10f. Bash는 두 번 휘두르는 동작이라 반(half) 브레이크포인트가 있다. 채널링 스킬 일부는 공격 속도 영향이 없다.
- [공식 #4] 예전 디아블로는 근접·광역 판정을 **한 프레임에 한 번** 적용했다. D4는 판정 영역(payload)을 여러 프레임에 걸쳐 움직여서 칼의 궤적·VFX와 맞춘다(타이밍 요소가 생김).
- [공식 #16] Last Epoch는 총 애니메이션 길이는 그대로 두고 **임팩트를 앞당기는** 방식으로 반응성을 높였다(anticipation 단축, follow-through 연장).
- [공식 #3] Eric Williams 예시: 60프레임 공격에서 타격 창은 15–20f(25–33 %), 다음 공격 캔슬은 21f(35 %)부터 열린다.
- D3/D4가 클립 안 어디에 hit frame을 두는지에 대한 공식 수치는 찾지 못했다(출처 없음).

**이 프로젝트에 적용**
- 공격 속도(aspd)는 **클립 전체를 같은 배율로** 재생 속도에 곱한다(D3/D4 방식). 그러면 hit 시각도 같이 당겨진다. 지금 `Pl.ak = aspdNow() * ATK_PACE` 구조가 이 모델과 맞으므로 유지한다.
- 타격 시각 목표(공격 속도 1.0 기준): **1타 0.38–0.45 s, 2타 0.40–0.48 s, 막타 0.55–0.65 s.** 각각 클립 길이의 30–40 %다(Williams 25–33 %, 엘든 링 대검은 공격 캔슬까지 시간의 약 60 %).
- 1·2타의 한 사이클(다음 공격 캔슬 지점까지)은 0.75–0.9 s로 잡는다. D4 양손검 1.0 APS(1.0 s/타)와 비슷하고, 대검다운 느낌은 3장의 캔슬 창 위치로 낸다.
- 판정은 한 프레임 구가 아니라 **칼 궤적을 따라 2–4프레임 동안 쓸고 지나가는 부채꼴**로 만든다(D4 animated payload). 적마다 맞은 시각이 조금씩 달라야 피·넉백 방향이 칼 진행 방향과 맞는다.

---

## 3. 회복, 콤보 연결, 캔슬 창, 선입력

**발견**
- [공식 #3] 캔슬에는 정해진 창에서만 되는 partial cancel과 언제든 되는 complete cancel이 있다. 입력 처리 방식은 둘이다. Buffer(창이 열리기 전에 눌러도 저장해 두었다가 열릴 때 실행)와 Instant(창 안에서 누른 프레임에 실행). 예시에서 공격 버튼은 0–21f에 Buffer, 21–60f에 Instant이고, 방어는 0–60f 전체가 complete cancel이다. 잘 만든 게임은 저장된 입력을 다른 명령으로 덮어쓸 수 있다. God of War에서 점프·구르기·마법·잡기·방어는 타격 전(pre-hit) 캔슬, 걷기·무기 교체는 타격 후(post-hit) 캔슬이 된다.
- [데이터 #18] 엘든 링 대검은 다음 공격 → 구르기 → 이동 순으로 캔슬이 늦게 열린다. R1-1 기준 판정 끝 뒤 **공격 +8f(267 ms), 구르기 +12f(400 ms), 이동 +26f(867 ms)**.
- [공식 #16] Last Epoch: follow-through 일부를 **이동으로 끊을 수 있게** 했다. 다른 스킬로는 못 끊고, 끊는 지점은 스킬마다 다르다.
- [공식 #13] PoE2의 쿨다운 없는 구르기는 긴 공격 동작을 끊는 장치로 도입되었다.
- [공식 #8] D4 베타의 이동 캔슬은 의도된 반응성 장치라고 Blizzard가 답했다.
- [데이터 #27] 대전 격투(SF6)의 선입력은 4f(창 5f, 83 ms), 대시는 7f. 액션 게임은 이보다 넉넉하게 잡는 것이 일반적이다. 다만 ARPG용 수치를 공식으로 낸 자료는 찾지 못했다.
- [2차 #20] Sakurai: hit stop 중에도 입력은 받는다(정지가 입력을 먹으면 안 됨). 같은 내용을 다른 game feel 정리 글들도 권한다.

**이 프로젝트에 적용**
- 캔슬 표를 `ATK` 표에 열로 추가한다(값은 공격 속도 1.0 기준 초, 재생 배율로 나눔).
  - `chain` (다음 타 연결): **hit + 0.18–0.25 s**
  - `roll` (구르기): **준비 중 언제나(pre-hit) + hit + 0.10 s 이후**. 대검이라도 구르기는 늘 탈출구로 둔다(PoE2 구르기, GoW의 pre-hit 회피).
  - `move` (이동): **hit + 0.30–0.35 s** 이후 follow-through 끊기(Last Epoch 방식)
  - `skill` (스킬): `roll`과 같게
- 선입력: 공격 버튼은 **클립 시작부터 `chain` 직전까지 저장(Buffer)**, 그 뒤는 Instant. 저장된 공격 입력은 구르기·스킬 입력이 오면 덮어쓴다. 별도 만료 시간 **0.25 s**를 두어서, 오래전에 누른 입력이 늦게 튀어나오지 않게 한다 [추정].
- hit stop 중에도 입력 수집은 계속하고, 타이머만 멈춘다(지금 `hitstop` 처리 쪽에서 확인 필요).
- 3타가 끝나면 막타 회복 0.45–0.6 s 뒤에 1타로 돌아간다. 막타 회복 중 구르기는 hit + 0.15 s부터 허용해서 "무겁지만 갇히지는 않는" 느낌을 낸다.

---

## 4. 이동 속도와 공격 속도의 균형

**발견**
- [데이터 #5, 2차] D4 이동 속도는 "기본의 100 %"라는 비율로만 보인다. 기본 스탯으로는 최대 125 %까지이고, 사당·광폭 같은 일시 버프는 이를 넘는다(광폭은 +30 %). D4 기본 이동 속도의 m/s 값은 공개되지 않았다(출처 없음).
- [데이터 #6] D3: 시전 동작이 있는 스킬은 쓰는 동안 이동이 멈춘다. 동작 없는 스킬은 이동 중에 바로 나간다.
- [데이터 #14] PoE 기본 이동 속도 3.7 m/s.
- [공식 #12, #13] PoE2: 공격 사이에 "이동 한 발"이 없어졌다. 공격하면서 움직일 수 있어서 스킬 자체를 느리게 해도 PoE1의 스터터 스텝만큼 빠르게 느껴진다. 거의 모든 근접 스킬에 접근·이탈 이동이 들어 있다. 구르기는 이동 속도를 올리지 않는다.
- [데이터 #15] PoE2에서 공격·시전 중 이동하면 약 70 % 감속된다(플레이어 실측, 공식 아님).
- [공식 #2] God of War: 공격 전진량이 크면 카메라 시야를 잃는다. 그래서 전진량을 줄이고, 목표 추적(STT)이 대상까지 붙여 주는 방식으로 바꿨다. 빈 방에서 혼자 미끄러져 나가지 않게.

**이 프로젝트에 적용**
- 히어로 기본 이동 속도는 **키 1.8 m 기준 3.6–4.2 m/s**(PoE 3.7 m/s 근처)로 맞추고, 장비·버프 합 상한은 +25 %(D4)로 둔다.
- 공격 중 루트 전진: **1·2타 0.3–0.5 m, 막타 0.6–0.9 m.** 적이 판정 거리 안에 있으면 그 적 앞 0.9 m에서 멈추고(자동 조준과 묶음), 적이 없으면 절반만 간다(GoW STT 원칙).
- 공격 중 이동 입력: 판정 전에는 무시하고 회전 보정만 한다. `move` 캔슬 뒤에는 바로 달리기로 블렌드(0.12 s)한다. PoE2식 "공격하며 걷기"는 Whirlwind에만 쓴다.
- 기준 리듬: 3연타 한 바퀴(약 2.0–2.3 s) 동안 히어로가 그냥 걸으면 7–9 m를 간다. 적 무리 간격이 6–10 m이면 "한 무리 → 이동 → 한 무리" 템포가 맞는다 [추정].

---

## 5. 타격 피드백: hit stop, 카메라, 피·불꽃, 섬광, 소리 층, 반복 방지

**발견 — hit stop**
- [공식 #1] God of War: 맞는 순간 피격자는 피격 포즈로 튀고, **공격자와 피격자 둘 다** 그 첫 프레임에 잠시 멈춘다. 정확한 길이는 공개되지 않았다.
- [데이터 #21] 스매시 브라더스 hitlag(공격자·피격자 모두):
  - Brawl: `floor(d/2.6 + 5)`
  - Ultimate: `floor(d×0.65 + 6)` (d = 피해%)
  - 상한 **30f(500 ms)**. 피해가 없으면 0. 피격자는 hitlag 중 피격 포즈 첫 프레임에서 떤다.
  - 예: 피해 15 %면 Ultimate 15f(250 ms). 최솟값은 Brawl 5f(83 ms), Ultimate 6f(100 ms). 대전 격투라 ARPG보다 길다.
- [2차 #20] Sakurai의 8가지 hit stop 기법:
  1. 피격자를 더 흔든다.
  2. 판정 박스는 움직이지 않는다.
  3. 지상에서는 가로, 공중에서는 세로로 흔든다.
  4. 흔들림을 점점 줄인다.
  5. hit stop 양을 조절한다.
  6. 피격 포즈로 보간해 들어간다.
  7. 공격자는 살짝 계속 움직인다.
  8. 카메라 거리에 따라 흔들림 양을 바꾼다.
  큰 순간에는 정지 → 정지+진동 → 정지+진동+슬로로 단계를 올린다.
- [2차 #23] Vlambeer: 적이 죽을 때 약 20 ms 정지(sleep)를 넣는다. 정확한 값은 강연 요약마다 다르다(20 ms ~ 200 ms).

**발견 — 카메라**
- [공식 #22] Eiserloh trauma 모델:
  - trauma(0–1)는 피해·사건마다 +0.2~0.5를 더하고 시간에 따라 선형으로 줄인다.
  - 실제 흔들림 = trauma² 또는 trauma³. 0.3/0.6/0.9 → 3/22/73 %(세제곱).
  - 무작위 대신 Perlin noise를 쓰고 축마다 seed를 다르게 한다. 그러면 일시정지·슬로모션과도 맞는다.
  - **3D는 회전 흔들림 위주**, 이동 흔들림은 나쁘다고 했다.
- [공식 #1, #2] God of War: 카메라를 뒤로 빼고 흔들림을 크게 줄였다. 손맛은 조금 잃지만 대상을 읽기 쉬워진다.
- [공식 #4] D4 VFX 원칙: 가장 센 스킬만 시끄럽게, 약한 스킬은 배경으로. 업그레이드에 따라 강도를 올린다.

**발견 — 피·섬광·소리**
- [공식 #4] D4: 맞은 위치(예: 무릎)에서 피가 뿜어 나오고, 같은 지점에 공격 방향의 물리 힘을 줘서 래그돌이 그 방향으로 쓰러진다. VFX는 환경 조명을 받는다.
- [공식 #17] Last Epoch: 맞을 때(피·뼛조각·벌레 체액·공허 튐)와 죽일 때를 따로 설계한다. 개발자가 피격 반응·타격음·**hit flash**를 개선 항목으로 꼽았다(2022 개발 업데이트).
- [공식 #1] God of War 도끼: 저음이 두꺼운 강타 뒤에 고음 베기가 이어진다.
- [공식 #9] D3: 스킬 소리를 시전 / 루프 / 임팩트 3단계로 나누고, 단계마다 음량·길이·피치를 무작위화해서 같은 소리가 두 번 들리지 않게 했다.
- [공식 #10] D4 "living audio": 모든 효과음을 매번 피치·음량을 바꿔 낸다. 타격은 뼈 부러지는 소리와 피 소리.
- [공식 #11] D2: 같은 곤봉이라도 가죽 갑옷과 사슬 갑옷에 맞을 때 소리가 다르다.

**이 프로젝트에 적용**
- **hit stop은 공격자와 맞은 적만** 멈춘다. 지금은 전역 시간을 0.05배로 늦추는데(`d *= 0.05`), 이 방식을 바꾼다. 파티클·UI·다른 적·카메라 스프링은 그대로 돈다.
  - 공격자: 애니메이션 재생 배율 0.05–0.1. 완전 정지 대신 살짝 움직인다(Sakurai 7번).
  - 피격자: 피격 포즈 첫 프레임에 고정하고 **가로 방향으로 ±2–4 cm 떤다.** 떨림은 감쇠시킨다.
- hit stop 길이 표(60 fps 기준):

| 타격 | hit stop | trauma 추가 | 비고 |
|---|---|---|---|
| 1·2타 | 50–65 ms (3–4f) | +0.15 | |
| 막타 | 90–110 ms (5–7f) | +0.3 | |
| 처형·리프 슬램 착지 | 130–160 ms | +0.5 | 정지 → 정지+진동 단계 |
| 보스 처치 | 250–400 ms 정지 + 0.6 s 슬로(0.3배) | +0.6 | Sakurai "boss stop" |
| 치명타 | 위 값 ×1.3 | | 상한 **200 ms**(보스 처치 제외) |

- 카메라: 지금의 sin 합성 흔들림을 trauma²로 바꾼다. 감쇠는 **1.0 → 0을 0.8–1.0 s 동안 선형**으로. 등각(아이소메트릭) 카메라라 화면 평면 안의 아주 작은 이동(최대 0.06 m)과 roll ±0.6°만 쓴다. 카메라를 앞뒤(시선 축)로 흔들지 않는다. 방향성 킥(`camVel`)은 공격 방향으로 유지한다.
- 섬광: 맞은 적 재질에 emissive 흰색 0.6 → 0을 **80–100 ms** 동안 준다. 같은 적은 0.15 s 안에 다시 켜지 않는다. 화면 전체 섬광은 막타·스킬에만.
- 피·불꽃은 **칼 진행 방향 + 맞은 높이**에서 낸다. 언데드 템플러는 금속 불꽃 + 검은 피, 구울은 살점 피, 기사는 불꽃 위주로 재질별로 다르게(D2·Last Epoch 방식).
- 소리 층(타격 1회): `swing`(휘두를 때, 준비 끝 시각) + `impact`(재질: 살/뼈/금속, hit 시각) + `low thump`(막타·스킬만, 저음). 한 층마다 3–5개 변형을 두고, 피치 ±5–8 %, 음량 ±2 dB를 무작위로 준다. 같은 파일이 연속 두 번 나오지 않게 직전 것을 뺀다 [추정]. 지금 `snd()`의 무작위 선택에 직전 제외만 더하면 된다.

---

## 6. 여러 적을 동시에 맞혔을 때 피드백의 크기와 상한

**발견**
- [데이터 #21] 스매시 Ultimate는 인원이 많을수록 hitlag을 줄인다. 3인 0.925배, 4인 0.862배, 8인 0.75배. 원래 hitlag이 10f 이하면 줄이지 않는다. 다단 히트는 한 번씩 따로 계산되고, 각각 피해가 작아서 hitlag도 짧다.
- [공식 #4] D4: 강도·크기는 업그레이드에 따라 손으로 범위를 정해서 올린다. 모든 것을 똑같이 키우지 않는다.
- [공식 #22] trauma에 상한(1.0)이 있고 제곱 곡선이라, 작은 충격 여러 번이 큰 충격 하나와 구별된다.
- 디아블로 시리즈가 다수 적중 때 hit stop을 어떻게 다루는지에 대한 공식 자료는 찾지 못했다(출처 없음). 실제 플레이에서는 광역 스킬에 뚜렷한 정지가 거의 보이지 않는다(관찰, 수치 없음).

**이 프로젝트에 적용**
- **hit stop은 한 번의 휘두름에 한 번만** 적용한다. 길이 = 가장 센 적중 기준 × 인원 계수 `k(n) = max(0.75, 1 − 0.06×(n−1))`(스매시 감쇠표를 본뜬 값 [추정]). 합산하지 않는다.
- trauma는 적중 수에 비례하지 않게 `+base × (1 + 0.15×min(n−1, 4))`로 준다. 5명 이상은 같다.
- 섬광·피 VFX는 앞에서 **4명까지 전체 세기**, 나머지는 작은 버전으로 낸다. 화면 전체 섬광은 프레임당 2개 상한(현재 커밋 내용)을 유지한다.
- 소리: `impact` 층은 적중 수와 관계없이 1–2개 voice만 낸다. 3명 이상이면 "군중 타격" 보강음 하나를 음량 +2 dB로 더한다. 같은 프레임의 같은 사운드 키는 하나로 묶는다.
- 처치가 여러 명이면 마지막 처치에만 짧은 sleep(20–30 ms)을 준다(Vlambeer식).

---

## 7. 회전 공격(Whirlwind) 만들기

**발견**
- [공식 #4] D3 Whirlwind = 바바리안을 둘러싼 원기둥 판정이 공격 속도에 비례해 "몇 프레임마다" 피해를 준다. D4 Whirlwind = 캐릭터와 함께 도는 **부채꼴(pie) 판정**이 애니메이션된다. 칼 궤적과 판정이 일치한다.
- [데이터 #7] D3 WW 틱은 공격 속도 브레이크포인트를 따른다(빌드 예: 30 → 25 프레임). D3는 채널링 스킬이고, 쓰는 동안 강제로 이동하며 적을 통과한다(DiabloWiki/Fandom).
- [데이터 #5] D4 WW 틱 표: 양손 도끼·철퇴 0 % 공격 속도에서 26프레임/틱, 공격 속도를 올리면 줄어든다(한손은 7프레임까지). 60 fps라면 26f ≈ 0.43 s, 약 2.3틱/s [추정, 표에 fps 명시 없음]. 스킬 설명: 평소 이동 속도로 움직이고, 업그레이드로 이동 속도 +12 %.
- [공식·2차 #35] BlizzCon 2009에서 D3 WW 비주얼을 손봤다. 블러를 늘리고 바바리안 잔상 복제를 더했으며, 칼이 지나간 자리에 빛 자국을 남기고 적에 닿을 때 순간 멈춘다.
- [공식 #17] Last Epoch 프라이멀리스트: 상체와 하체를 독립으로 움직이는 애니메이션 기술을 새로 넣었다.
- 회전 속도(rev/s)나 D3/D4 WW 클립 구조(상·하체 분리 여부)에 대한 공식 수치는 찾지 못했다(출처 없음).

**이 프로젝트에 적용**
- 구조: **시작(0.15–0.2 s, 칼을 뒤로 감기) → 루프 → 끝(0.25–0.35 s, 반 바퀴 감속 후 마무리 자세).** 시작 동작 중에도 이동은 허용한다.
- 회전: 루트 yaw를 코드로 돌린다(**2.0–2.5 rev/s** [추정]). 클립은 팔을 뻗고 칼을 수평으로 든 상체 루프만. 하체는 이동 방향의 달리기 클립을 쓰되, 회전에 맞춰 발이 미끄러지지 않게 이동 속도에 따라 다리 재생 배율을 조절한다. 상·하체 분리는 `AnimationAction`을 본 마스크로 나눈 두 액션이나, 하체만 위에 덮어쓰는 방식으로 한다.
- 판정: D4식 **회전하는 부채꼴**(칼 방향 ±35°, 반경 = 칼 길이 + 0.3 m). 적마다 쿨다운 = 한 바퀴 시간(0.4–0.5 s) → 2–2.5틱/s로 D4 실측과 비슷하다. 그러면 각 틱이 **칼이 그 적을 지나가는 순간**과 정확히 맞는다. 공격 속도는 회전 속도와 틱을 함께 올린다.
- 이동: 기본 이동 속도의 100 %(D3/D4). 적을 통과할 수 있게 적과의 충돌 반경을 50 %로 줄인다.
- 피드백: 틱마다 hit stop은 **피격자만 25–35 ms**, 공격자는 멈추지 않는다(회전이 끊기면 안 됨). trauma는 틱당 +0.04, 상한 0.35. 칼 궤적 + 잔상 1–2개, 바닥 먼지 고리. 소리는 바람 루프(회전 속도로 피치) + 틱마다 임팩트(5장 규칙).
- 끝: 마지막 반 바퀴에 판정 한 번(피해 ×1.5, hit stop 70 ms)을 둬서 마무리를 분명하게 한다.

---

## 8. 보스 등장 연출과 등장 순간의 프레임 안정

**발견**
- [공식 #20] Sakurai: 보스를 쓰러뜨린 순간 화면을 멈추는 "boss stop".
- [공식 #33] Unreal: 처음 쓰는 셰이더 파이프라인(PSO)은 런타임에 히치를 만든다. 그래서 로딩 때 미리 컴파일한다. 20 ms 넘는 PSO 컴파일을 히치로 집계한다.
- [공식 #28, #29] three.js: `compile(scene, camera, targetScene)`는 첫 렌더 전에 재질을 컴파일한다(조명·환경이 먼저 설정돼 있어야 함). `compileAsync`는 KHR_parallel_shader_compile로 완료를 비블로킹으로 기다린다(r158, PR #19752). 세 번째 인자로 **아직 씬에 넣지 않은 물체**도 미리 컴파일할 수 있다. `initTexture(texture)`는 디코드·GPU 업로드를 첫 렌더 전에 한다. `debug.checkShaderErrors = false`는 배포판에서 링크 상태 질의를 줄인다.
- [공식 #30] MDN: 모든 셰이더를 컴파일한 뒤 모두 링크하고, 상태는 `COMPLETION_STATUS_KHR`로 나중 프레임에 확인한다. 텍스처는 그리기 사이가 아니라 그리기 전에 올린다.
- [공식 #31] three.js 포럼: `compile`은 지오메트리·텍스처를 올리지 않는다. 처음 보이는 순간 `texImage2D`가 히치를 낸다. 해결책은 미리 한 번 실제로 `render`하는 것(가시성·frustumCulled를 잠깐 바꿔서).
- [공식 #32] 조명을 넣거나 빼면 조명 개수가 프로그램 키에 들어가서 **모든 조명 재질이 재컴파일**된다. 조명은 처음부터 만들어 두고 `intensity`로 켜고 끈다. `visible = false`도 재컴파일을 부를 수 있다.
- [공식 #37, 로컬 r187 소스 확인]
  - `compile()`은 재질을 모을 때 `scene.traverse`를 써서 **숨긴 물체의 재질도 컴파일**한다. 조명은 `traverseVisible`로 **보이는 조명만** 센다 → compile 시점의 조명 상태가 실제 게임과 다르면 다른 프로그램이 만들어진다.
  - 그림자 깊이 재질(skinning 변형 포함)은 첫 그림자 렌더에서 만들어진다.
  - 스키닝 본 텍스처는 첫 렌더 때 `skeleton.computeBoneTexture()`로 생성된다.
  - `compileAsync`는 10 ms 간격 `setTimeout`으로 `program.isReady()`를 폴링한다.

**이 프로젝트에 적용**
- **로딩 화면에서 보스를 "한 번 실제로 그린다"**:
  1. 보스를 화면 밖 풀 위치가 아니라 **카메라 앞 작은 렌더 타깃(예: 64×64)**에서 `frustumCulled=false`로 한 프레임 렌더한다.
  2. 같은 프레임에 그림자를 켠 상태로 한 번 더 렌더해서 그림자 깊이 프로그램·본 텍스처·지오메트리 버퍼를 만든다.
  3. 끝나면 보스를 숨겨 두고 재사용한다(파기하지 않음).
  지금 `compileAsync` 웜업(2964–2965행)에 보스 메쉬와 보스 전용 VFX 재질을 `targetScene` 인자로 넣는다.
- **보스 텍스처는 전부 `renderer.initTexture()`**로 로딩 때 올린다. 등장 연출용 데칼·룬 원 텍스처도 포함.
- **조명 풀**: 보스 등장·공격용 PointLight를 로딩 때 미리 만들어 씬에 넣고 `intensity = 0`으로 둔다. 등장할 때 위치·색·세기만 바꾼다. 조명을 새로 `add`하거나 `visible`을 토글하지 않는다.
- **오브젝트 풀**: 보스 투사체·충격파·파편 메쉬를 미리 N개 만들어 둔다(재질 공유). 등장 프레임에 `new Material`이나 `new Geometry`를 만들지 않는다.
- **오디오**: 보스 포효·BGM 스팅은 `decodeAudioData`를 로딩 때 끝낸다(등장 순간 디코드 금지).
- **초기화 분산**: 등장 트리거부터 실제 전투까지 2.5–3.5 s 연출로 덮고, 무거운 일(AI 상태 생성, 경로 계산, UI 보스 바 DOM 생성)은 **한 프레임에 하나씩** 나눠 한다.
- 연출 순서 [추정, 일반적 구성]:
  1. 화면 가장자리 레터박스 + HUD 흐리게(0.3 s)
  2. 카메라를 보스 쪽으로 기울이고 가볍게 줌(1.0 s)
  3. 포효 + trauma +0.5 + 이름 카드(1.2 s)
  4. 카메라 복귀(0.5 s)
  그동안 보스·플레이어 모두 무적이고 AI는 대기한다. 처음 한 번만 전체를 틀고, 재도전 때는 이름 카드만(1 s).
- **측정 기준**: 등장 순간 1초 동안 프레임 시간 최대값 **< 20 ms**(Unreal 히치 기준과 같음, 60 fps 기준 2프레임 미만 끊김). 개발 빌드에서 `performance.now()`로 등장 전후 프레임 시간과 `renderer.info.programs.length` 변화를 기록한다. 등장 순간 프로그램 수가 늘면 웜업이 빠진 것이다.

---

## 9. 적 피격 반응 (방향, additive, 경/중, 강인도·경직, 무게별 넉백)

**발견**
- [공식 #1, #2] God of War: 적이 크게 자세를 바꾸고, 뒤로 멀리 밀리는 피격 반응이 전투의 재미다. 다만 카메라 밖으로 밀려나가면 후속타를 못 넣어서 **기본 피격 반응의 이동량을 크게 줄였다.** Strike Assist는 피격 반응이 시작될 때 적의 진행 방향을 원래 궤적과 카메라 방향 사이로 섞어서 화면 안에 머물게 한다(화면 밖으로 나갈수록 보정이 큼). 공격마다 보정 비율이 다르다. 스크립트에서 피격 이동량을 절차적으로 배율 조정할 수 있어서 빠르게 맞출 수 있었다.
- [공식 #4] D4: 판정 데이터로 맞은 지점을 정하고, 거기에 공격 방향 물리 힘을 줘서 래그돌이 날아간다. 무릎을 치면 다리가 걷어차이듯 쓰러진다.
- [공식 #17] Last Epoch Season 4:
  - 적 종류마다 전용 **additive 피격 애니메이션**을 넣었다.
  - 골격을 감지해 **맞은 팔다리에 힘**을 준다.
  - 이전에는 "기절까지는 아닌 큰 타격"용 걸으며 움찔하는 동작을 계획했다.
- [공식 #34] three.js: `AnimationUtils.makeClipAdditive(clip, refFrame)`로 클립을 additive로 바꾸고, 기본 locomotion 액션 위에 가중치로 얹는다. `blendMode`만 바꾸면 결과가 틀어진다는 포럼 보고가 있다.
- [데이터 #19] 엘든 링 강인도(poise):
  - 숨은 강인도 HP가 0이 되면 경직되고, 바로 최대치로 돌아온다(남는 피해는 넘어가지 않음).
  - 적 강인도는 맞지 않고 6–15 s가 지나면 재생된다(80 강인도 → 6 s, 200 → 15 s).
  - 플레이어는 30 s 무피격 후 리셋된다.
  - 별도로 공격 중 하이퍼아머가 있다(1장 표의 armor 프레임).
- [데이터 #21] 스매시 넉백 공식은 피격자 무게에 반비례하는 항을 가진다(무거울수록 덜 날아감). 피격 전 hitlag 동안 피격 포즈 첫 프레임에서 떤다.
- [2차 #26] 피격 반응은 0.3–0.5 s, 다음 공격으로 끊을 수 있어야 하고, 루트 모션이나 물리로 작은 위치 이동을 넣는다.

**이 프로젝트에 적용**
- **3단계 반응**:
  - 움찔(additive, 상체만, 0.25–0.35 s, 이동·공격 계속)
  - 경직(전신, 0.45–0.6 s, 행동 중단)
  - 넘어짐(전신 + 일어나기 0.8–1.2 s, 막타·스킬·강인도 붕괴 때만)
  움찔은 `makeClipAdditive`로 만든 **앞/뒤/좌/우 4방향** 클립을 걷기·공격 위에 가중치 0.6–1.0으로 얹는다. 방향은 **적의 로컬 좌표**로 계산한 공격 방향(칼 진행 방향)으로 고른다.
- **적별 강인도 수치(제안)**:

| 적 | 강인도 HP | 재생 | 넉백 배율 | 비고 |
|---|---|---|---|---|
| 구울 | 30 | 4 s | 1.3 | 1타부터 경직 |
| 언데드 템플러 | 60 | 6 s | 1.0 | 1·2타는 움찔, 막타 경직 |
| 기사 | 120 | 8 s | 0.6 | 공격 중 하이퍼아머 |
| 보스 | 400 | 12 s | 0.15 | 붕괴 시 2.5 s 그로기 |

  타격별 강인도 피해: 1타 20, 2타 25, 막타 45, Judgement 60, 리프 슬램 70, Whirlwind 틱 6. 엘든 링처럼 붕괴하면 바로 최대치로 돌린다.
- **무게별 넉백**: 거리 = 기본 × 200/(무게+100)(스매시 무게 항 모양을 차용 [추정]). 기본값: 1·2타 0.25 m, 막타 0.9 m, 리프 슬램 1.6 m(방사형).
- **화면 안 보정(Strike Assist)**: 넉백 방향을 `lerp(원래 방향, 화면 중심 방향, t)`로 섞는다. t는 적이 화면 가장자리 15 % 안에 있으면 0.5, 아니면 0.15.
- **맞은 위치**: 칼 궤적과 적 캡슐이 만나는 높이를 써서 피·불꽃·섬광 위치와 additive 클립(머리/몸통)을 고른다(D4 방식의 간소판).
- 죽음: 막타·스킬 처치는 공격 방향 힘을 준 래그돌 또는 방향별 사망 클립으로 처리하고, 시체를 6–10 s 남긴다(Vlambeer "영속성").

---

## 적용 우선순위

1. **hit stop을 국소화**(공격자 0.05–0.1배 + 피격자 정지·가로 떨림, 나머지 세계는 그대로) + 5장 길이 표 + 휘두름당 1회, `k(n)` 감쇠. 손맛과 다수 적 상황을 동시에 고친다.
2. **캔슬·선입력 표를 `ATK`에 추가**: `chain` hit+0.2 s, `roll` 언제나/hit+0.1 s, `move` hit+0.3 s. Buffer 후 Instant, 만료 0.25 s. 조작감에 가장 크게 영향을 준다.
3. **카메라를 trauma² + Perlin 회전 흔들림으로 교체**, 감쇠 0.8–1.0 s, 시선 축 흔들림 금지.
4. **보스 등장 웜업 보강**: 보스를 작은 렌더 타깃에 그림자 포함 1회 실제 렌더, `initTexture`, 조명 풀(`intensity`만), VFX 오브젝트 풀, 오디오 사전 디코드. 등장 1초 최대 프레임 < 20 ms를 측정한다.
5. **피격 반응 3단계 + 강인도 표 + 4방향 additive 움찔**(`makeClipAdditive`), 무게별 넉백과 화면 안 보정.
6. **판정을 칼 궤적 부채꼴로**(2–4프레임에 걸쳐 쓸기). 피·불꽃 위치와 방향이 자동으로 맞는다.
7. **Whirlwind 재구성**: 코드로 루트 회전(2–2.5 rev/s) + 상체 루프 / 하체 달리기, 회전 부채꼴 판정과 적별 1회전 쿨다운, 시작·끝 동작, 피격자만 짧은 hit stop.
8. **소리 층 정리**: swing / 재질별 impact / 막타 저음, 변형 3–5개, 피치 ±5–8 %, 직전 파일 제외, 다수 적중 시 voice 상한.
9. **동작 다듬기**: 클립 시간 비율 30/20/50, 골반 → 칼끝 2–3프레임 지연, follow-through 30–60° 지나침 + 3–5프레임 유지. 칼끝 속도 도구로 검증.

## 12-23 추가 조사 — 빠르고 시원한 연타(쌍검을 새로 만들 때 쓴 근거)

다른 게임의 동작을 옮긴 것이 아니라 원칙만 가져왔다.

| 원칙 | 출처 | 우리 게임에 쓴 곳 |
|---|---|---|
| 준비 0.1~0.2 s, 휘두르기 전체 0.4~0.8 s, 히트스톱 1~4프레임, 적 반응 0.3~0.5 s. 쉬는 칼도 할 일이 있다 | [MoCap Online 칼 동작 안내](https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide) | 쌍검 타격 0.20~0.43 s, 전체 0.42~0.78 s, 두 칼이 늘 같이 움직임 |
| 한 번 휘두른 끝이 다음 휘두르기의 준비 | [animationreference.org](https://animationreference.org/blog/sword-animation-reference-guide) | 1→2→3→4→5타가 처음 자세로 돌아가지 않고 이어짐 |
| 골반이 먼저, 칼이 마지막 | Polycount [연속 싸움](https://polycount.com/discussion/95590/animation-fight-sequence) · [콤보](https://polycount.com/discussion/180753/basic-combo-attack-animation) · [칼 휘두르기](https://polycount.com/discussion/180992/sword-swing-animation) | 골반 → 가슴 → 팔 순서로 시작 시각을 늦춤 |
| 빠른 공격은 또렷한 실루엣을 잠깐 붙들어서 읽힌다 | [Cartwright, GDC China 2014](https://media.gdcvault.com/gdcchina14/presentations/833784_MarielCartwright_PowerfulAndEffective_EN.pdf) · [Fornace](https://medium.com/@fornace/fighting-game-design-with-dan-fornace-the-power-of-silhouettes-915fde48318f) | 5타 공중에서 팔을 머리 위로 모은 자세, 착지 후 두 팔 벌린 자세를 붙듦 |
| 입력에서 동작까지 100 ms 안 | [GDKeys](https://gdkeys.com/keys-to-combat-design-1-anatomy-of-an-attack/) | 누른 다음 프레임부터 움직임 |
| 피해를 여러 프레임에 걸쳐 움직이는 범위로, 피와 힘은 실제 맞은 점에서 | [디아블로 4 업데이트](https://gamespace.com/all-articles/news/blizzard-shared-new-diablo-iv-quarterly-update-gameplay/) | 칼 궤적 판정(이미 있음), 피·힘 방향은 '타격감' 단계에서 |
| 이동 위에 공격을 겹침 | [PoE2 인터뷰](https://butwhytho.net/2024/04/wasd-controls-to-path-of-exile-2-was-worth-it/) | 달리다 치기: 발이 멈추지 않음 |
| 마무리 정지 0.09 s, 보통 0.05 s. 세 번째 타의 내딛기는 약 두 배 | [dev.to 히트스톱 글](https://dev.to/hirodeath/improving-combat-feel-with-hit-stop-slash-effects-and-combo-animations-3dbo) | '타격감' 단계에서 비교 |

- DMC5·니어 오토마타·갓 오브 워의 발표 자료에서는 쓸 만한 수치를 찾지 못했다.

## 12-25 대검·쌍검 공격 조사 (K47)
브라우저에서 프레임으로 나눠 보기만 했고 내려받지 않음. 동작 자료는 가져오지 않고 원리만 씀. 시간은 눈으로 잰 값.
| 본 것 | 출처 | 적용 |
|---|---|---|
| 대검 양손 약공격: 준비 0.35~0.4초(낮고 넓은 자세, 칼은 등 뒤로 늘어짐), 베기 0.13~0.2초(몸이 1 m쯤 앞으로 쏟아짐), 넓은 끝 자세를 0.4~0.6초 멈춤 | [엘든 링 대검 동작](https://www.youtube.com/watch?v=uRNjVwROrgc) 44~49초 | 체중 이동과 어깨 회전을 키우고 끝 자세를 0.15~0.18초 멈춤. 사용자가 공격 속도를 그대로 두라고 해서 그 안에서 배분 |
| 쌍곡도: 몸 전체가 100° 넘게 돌고 두 칼이 하나처럼 휩쓸며 끝 자세를 0.25초쯤 멈춤 | [엘든 링 쌍검 동작](https://www.youtube.com/watch?v=Zg-dLk-eZkc) 238~240초 | 쌍검 2·3타에서 두 칼이 함께 휩쓺, 5타는 활처럼 젖혔다가 함께 내리침 |
| 칼날은 손보다 늦게 따라오다가 맞는 순간에 앞지름 | 위 두 영상 | 칼날이 늦는 각 126° → 10°, 회전값은 거의 일정하게 → 한 바퀴 도는 일이 없음 |

## 12-25 공격할 때의 다리 (K49)
브라우저에서 보기만 함. [엘든 링 대검 동작](https://www.youtube.com/watch?v=uRNjVwROrgc) 44~48초, 눈으로 잰 값.
- 두 무릎이 늘 굽어 있음(120~150°). 발은 앞뒤뿐 아니라 옆으로도 벌어짐(70~90 cm). 발바닥이 바닥에 붙고 무릎은 발끝 방향으로 나감.
- 몸을 던질 때 상체는 앞으로 쏟아지지만 골반은 두 발 사이에 낮게 남음. 무거운 공격은 뛰는 게 아니라 한 발을 크게 구름.
- 적용: 앞발 0.43 m 앞·0.21 m 옆, 뒷발 0.28 m 뒤·0.28 m 옆, 뛰어오르기 없음(`natLegs`).

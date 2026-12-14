# اللّٰهُ أَكْبَر 신은 위대하다 — 3D 모스크

three.js(r128)로 만든 단일 파일 3D 모스크 체험 페이지입니다.

- 원본: claude.ai 아티팩트 "اللّٰهُ أَكْبَر 신은 위대하다" (2026-11-15 수정판, 화면 빌드 표기 `2026.11.16-atm2`)
  - https://claude.ai/artifact/6eEHbcZbnSVYEtMCJ85v9R
- 이 저장소로 옮길 때 아티팩트 서버가 덧씌운 바깥 `<html><body>` 껍데기만 제거했고, 나머지는 원본 그대로입니다.

## 구성 (`index.html`, 약 2.4MB)

- 시작 화면: "걸어서 입장하기"(캐릭터로 걸으며 우두·예배·찬양) / "관람 모드로 입장"(자유 카메라)
- 하단 메뉴: 둘러볼 장소·시간대 선택
- 내장 데이터
  - `window.__GLB64`: 리깅된 인체 + 애니메이션 (Quaternius Universal Animation Library, CC0)
  - `#recdata`, `data:audio/mpeg`: 낭송 오디오
  - `data:image/webp`: 이미지 1개
- 외부 의존
  - three.js r128 (cdnjs → 실패 시 jsdelivr)
  - Google Fonts: Amiri, Gowun Batang
  - esm.sh `trystero@0.20.0` (P2P 동시 접속용, 실패해도 화면은 정상 동작)

## 확인 결과 (2026-12-14)

- 로컬 Chromium에서 시작 화면과 3D 배경이 정상 렌더링됨 (three.js는 테스트 시 로컬 r128로 대체).
- 클라우드 세션 네트워크에서는 esm.sh가 막혀 P2P 기능만 테스트하지 못함.

## 다음 작업 후보

- 큰 base64 데이터(GLB, 오디오)를 별도 파일로 분리해 편집을 쉽게 하기
- 수정 후에는 아티팩트를 다시 게시해 링크를 갱신

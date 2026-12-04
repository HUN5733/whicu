# CLAUDE.md

위커(WhiCu) — 한진철관(주) 일반 재고분 생산 일정·재고·단가표를 고객사가 로그인 없이 보는 정적 페이지.
GitHub Pages로 배포: https://hun5733.github.io/whicu/ (빌드 도구·패키지 없음, `.nojekyll`).

## 파일
- `index.html` — 사이트 전체(HTML·CSS·JS·데이터 한 파일, 약 270KB). 데이터는 스크립트 안의 한 줄 상수:
  - 552행 `const DATA={...}` (JSON 한 줄)
  - 553행 `const PRICE_SHEET={...}` (단가표, GOOD 할인율 단가표와 동일해야 함)
- `version.txt` — 1행: `DATA.updated`와 **정확히 같은 값**(`YYYY-MM-DD HH:MM`), 2행: 숫자 스탬프.
  열린 PC 위젯이 10분마다 `version.txt`를 읽어 `DATA.updated`와 다르면 새로고침한다. 데이터를 바꾸면 둘 다 갱신할 것.
- `WhiCu_setup.zip` — PC 위젯 설치/제거 `.bat` (zip 내 한글 파일명은 UTF-8 플래그로 저장해야 윈도우에서 안 깨짐).
- `whicu.ico` — 위젯·바로가기 아이콘(한진 로고).

## DATA 스키마
- `updated`: 갱신 시각 문자열, `base`: 계획 기준일.
- `seq`: 호기별 생산 순서. `[호기, "P", 시작일, 종료일, 재질, 0, 규격, 두께]` 생산, `[호기, "RC", 시작일, 종료일]` 롤 교체.
- `items`: `[호기, 형상(각관/원관…), 규격, 두께, 길이, 재질, 0, 시작일, 종료일]`.
- `inv`: 재고 `[공장(천안/부산), 구분, 재질, 형상(square…), 규격, 두께, 수량]`; `invInfo`: `{"천안": "천안 12/3 재고", "부산": ...}`.
- `hol`: `{"YYYY-MM-DD": "휴일명"}`.
- `notices`: `{id, type(공지/공문), title, date, pin, body}` 목록.

## 작업 규칙
- 데이터 갱신 시: 파이썬으로 552행을 `json.loads` → 수정 → `json.dumps(ensure_ascii=False)`로 같은 한 줄에 다시 쓴다. 손으로 sed 치환하지 말 것.
- 갱신 후 확인: DATA JSON 파싱 성공, `version.txt` 1행 == `DATA.updated`, 브라우저(Playwright)로 콘솔 오류 없는지.
- 규격 검색은 `X`와 `.`을 뺀 숫자로 매칭(예: `50502`, `50501.4`) — 규격 문자열 형식(`100X100`, `101.6`)을 유지할 것.
- 커밋 메시지는 한국어로 짧게(기존 히스토리 참고: "재고 12/3 반영", "단가표: ...").

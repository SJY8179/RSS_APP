# AGENTS.md

이 저장소에서 코드를 고치는 사람과 코딩 에이전트(Claude Code, Codex, v0 등)가 지킬 내용이다.

## 프로젝트

관심 기업·산업의 기사를 정보 종류별로 모아 웹 화면과 RSS 2.0 피드로 보여 주는 Next.js 앱이다. 데이터베이스와 로그인이 없다. 관심 목록은 브라우저 localStorage와 피드 주소에 담긴다. 제품 요구는 `docs/PRD.md`, 구조는 `docs/DEV_PLAN.md`, 화면은 `docs/DESIGN_PLAN.md`, 디자인 토큰은 `docs/DESIGN.md`에 있다.

## 명령

- 패키지 관리자는 pnpm만 쓴다. 버전은 `package.json`의 `packageManager`를 따른다. Node.js 22.12 이상.
- `pnpm install`
- `pnpm dev`: 개발 서버. 외부 출처 대신 가상 기사로 보려면 `.env.local`에 `FEED_SOURCE=fixtures`를 넣는다.
- `pnpm check`: lint, 타입 검사, 테스트를 한 번에 돌린다.
- `pnpm build`: 프로덕션 빌드. 커밋 전에 `pnpm check`와 함께 통과해야 한다.

## 지킬 것

1. **피드 주소 형식은 공개 약속이다.** `c`, `i`, `cat`, `fsc` 파라미터의 뜻을 바꾸지 않는다. 바꿔야 하면 예전 주소가 같은 결과를 내도록 `lib/query.ts`에 호환 처리를 넣고 `tests/query.test.ts`에 예전 주소 테스트를 더한다.
2. **기사 본문을 저장하거나 내보내지 않는다.** 제목, 링크, 언론사, 보도 시각만 다룬다. RSS `description`에도 본문을 넣지 않는다.
3. **네이버 검색 API는 쓰지 않는다.** 약관이 결과 저장과 가공을 막는다. 새 출처를 붙일 때는 약관과 robots.txt를 먼저 확인하고 `docs/PRD.md`에 근거를 적는다.
4. **분류는 규칙 기반이다.** `lib/classify.ts`를 고치면 `tests/classify.test.ts`를 함께 고친다. AI 분류를 넣으려면 먼저 PRD의 결정(질문 6)을 바꾼다.
5. **출처 하나가 실패해도 응답은 돌려준다.** 새 출처는 `TextFetcher`를 거쳐 `SourceError`로 실패를 알리고, `lib/collect.ts`의 시간 예산 안에서 돈다.
6. **서버 코드에서 사용자 입력은 `lib/query.ts`를 거친다.** 검색어에 들어가는 이름은 `sanitizeName`으로 정리한다.
7. **클라이언트 상태는 `hooks/use-settings.ts` 한 곳에서 바꾼다.** localStorage 키를 바꾸면 기존 사용자의 목록이 사라지므로 이전 키를 읽는 코드를 남긴다.
8. **비밀 값과 개인 정보를 코드에 넣지 않는다.** API 키는 Vercel 환경 변수에만 두고 `NEXT_PUBLIC_`을 붙이지 않는다. 화면, User-Agent, 로그, 문서 예시에 개인 이름, 계정, 이메일을 넣지 않는다. `VERCEL_URL`에는 계정 이름이 들어가므로 밖에 보이는 곳에 쓰지 않는다.
9. **출처에 보내는 요청을 늘리지 않는다.** 동시 4개, 같은 주소 30분 캐시, 요청당 18초 예산을 바꾸려면 먼저 `docs/DEV_PLAN.md`의 보안과 운영을 고친다.

## 화면

- 색과 크기는 `app/globals.css`의 토큰(`bg`, `panel`, `ink`, `ink-2`, `ink-3`, `line`, `hl` 등)만 쓴다. 새 색을 넣으면 `docs/DESIGN.md`도 고친다.
- 강조색은 형광펜(`hl`) 하나다. 관심 기업 이름과 고른 탭에만 쓴다.
- 글자 대비는 WCAG AA(4.5:1)를 지킨다. 키보드 초점 테두리를 지우지 않는다. 움직임은 `prefers-reduced-motion`에서 끈다.
- 하이드레이션 오류를 막기 위해 렌더링 중에 `Date.now()`, `localStorage`, `window`를 직접 읽지 않는다. `hooks/use-browser.ts`와 `useSyncExternalStore`를 쓴다.

## 문구

- 한국어로, 짧고 평이하게 쓴다. 버튼은 누르면 일어나는 일을 적는다(추가, 빼기, 피드 주소 복사).
- 이모지, 가운뎃점으로 이어 붙인 메타 정보, 화살표 기호, 과장된 표현은 쓰지 않는다.
- 오류 문장은 무엇이 안 됐는지와 할 수 있는 일을 적는다.

## 커밋 전 확인

- [ ] `pnpm check`
- [ ] `pnpm build`
- [ ] 화면을 고쳤다면 `FEED_SOURCE=fixtures`로 띄워 넓은 화면, 375px 화면, 어두운 화면을 확인했다.

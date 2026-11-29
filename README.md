# 관심기업 피드

관심 기업과 산업을 적어 두면 관련 기사를 최근 동향, 사업 방향, 리포트, 가치관, 채용·면접, 산업·규제로 나눠 모으고, 같은 내용을 RSS 주소로 내보내는 웹앱입니다. 면접 준비 중에 기업 소식을 한곳에서 받아 보려고 만들었습니다.

- 기업마다 다른 이름을 함께 적을 수 있습니다. 예: `KB국민은행 / 국민은행`
- 기사 제목에 회사 이름이 나온 소식만 남기고, 같은 기사는 한 번만 보여 줍니다.
- 피드에 담을 정보 종류를 고를 수 있고, 기업별 피드와 OPML 파일도 받을 수 있습니다.
- 로그인과 데이터베이스가 없습니다. 관심 목록은 브라우저에 저장하고 피드 주소에 담습니다.

## 바로 실행하기

Node.js 22.12 이상과 pnpm이 필요합니다. pnpm이 없다면 `corepack enable`로 켭니다.

```bash
pnpm install
cp .env.example .env.local   # 가상 기사로 보려면 FEED_SOURCE=fixtures 로 고칩니다
pnpm dev
```

<http://localhost:3000>을 엽니다. `FEED_SOURCE=fixtures`로 띄웠다면 관심 기업에 `가온은행`, `누리증권`, `한별항공`을 넣어 보세요. 지어낸 회사와 기사로 화면을 확인할 수 있습니다.

## 명령

| 명령 | 하는 일 |
| --- | --- |
| `pnpm dev` | 개발 서버 |
| `pnpm build` | 프로덕션 빌드 |
| `pnpm start` | 빌드한 앱 실행 |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | 라우트 타입을 만든 뒤 TypeScript 검사 |
| `pnpm test` | 단위 테스트(Vitest). 외부 사이트에 접속하지 않습니다. |
| `pnpm check` | lint, typecheck, test |

## 주소

| 주소 | 내용 |
| --- | --- |
| `/` | 첫 화면 |
| `/guide` | 구독 방법과 분류 기준 |
| `/feed.xml?c=…&i=…&cat=…&fsc=1` | RSS 2.0 피드 |
| `/api/items?…` | 웹 목록용 JSON |

파라미터 형식은 [docs/DEV_PLAN.md](./docs/DEV_PLAN.md#피드-주소-형식)에 있습니다.

## Vercel에 배포하기

1. <https://vercel.com/new>에서 GitHub 계정을 연결하고 `SJY8179/RSS_APP` 저장소를 Import합니다.
2. Project Name에 짧은 이름을 적습니다. 이 이름이 기본 주소(`이름.vercel.app`)가 됩니다. 예: `gwansim-feed`
3. Framework Preset은 Next.js로 자동 선택됩니다. 빌드 명령과 환경 변수는 바꾸지 않고 Deploy를 누릅니다. `pnpm-lock.yaml`이 있어 pnpm으로 설치합니다.
4. 배포가 끝나면 주소를 열어 확인합니다. 이후 `main`에 올리는 커밋은 자동으로 다시 배포됩니다.

함수 지역은 `vercel.json`에서 서울(`icn1`)로 정해 두었습니다.

### 짧은 주소 바꾸기

이미 배포한 뒤라면 Vercel 프로젝트의 Settings → Domains에서 `원하는이름.vercel.app`을 추가하고, 기존 주소를 지우거나 새 주소로 넘기게 설정합니다. `.vercel.app` 이름은 먼저 쓰는 사람이 가져가므로, 이미 쓰는 이름이면 다른 이름을 고릅니다. 주소를 바꾼 뒤 공유 미리보기 주소도 맞추려면 Environment Variables에 `NEXT_PUBLIC_SITE_URL=https://원하는이름.vercel.app`을 넣고 다시 배포합니다.

## v0에서 화면 시안 열기

Vercel 배포를 먼저 해 두면 v0가 같은 프로젝트의 설정을 이어받습니다.

1. <https://v0.app>에서 새 채팅을 열고, 입력창의 + 메뉴에서 Import from… → Import from GitHub를 고릅니다.
2. `https://github.com/SJY8179/RSS_APP`을 붙여 넣고 Import를 누릅니다. 목록에 저장소가 없으면 GitHub 설정에서 Vercel GitHub 앱이 이 저장소에 접근할 수 있게 해 줍니다.
3. Vercel 프로젝트는 위에서 만든 프로젝트를 고릅니다. 없으면 v0가 가져오면서 새로 만듭니다.
4. 채팅 공개 범위를 Unlisted로 바꾸면 링크를 아는 사람이 볼 수 있습니다. 이때 주소창의 `https://v0.app/chat/…` 주소가 화면 시안 주소입니다.

v0가 고친 코드는 별도 작업 브랜치로 올라가고 `main`에 바로 들어가지 않습니다. v0에서 화면을 고치게 할 때는 [AGENTS.md](./AGENTS.md)와 [docs/DESIGN.md](./docs/DESIGN.md)를 먼저 읽게 하세요. v0 미리보기는 Vercel 프로젝트의 Development 환경 변수를 쓰므로, 가상 기사로 보고 싶다면 Environment Variables에 `FEED_SOURCE=fixtures`를 Development 환경에만 넣습니다. 프로덕션에는 영향이 없습니다.

## 환경 변수

모두 선택 사항이고 비밀 값은 없습니다. 나중에 API 키가 필요해지면 Vercel 환경 변수에만 넣고 이름에 `NEXT_PUBLIC_`을 붙이지 마세요. 그 접두사가 붙은 값은 브라우저로 내려갑니다.

| 이름 | 쓰임 |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | 공유 미리보기 등에 쓰는 기본 주소. 비우면 Vercel 프로덕션 주소를 씁니다. |
| `FEED_SOURCE` | `fixtures`면 가상 기사를 씁니다. 프로덕션 배포에서는 무시합니다. |

## 폴더

```
app/         화면(/, /guide), RSS(/feed.xml), JSON(/api/items), 오류 화면
components/  화면 구성 요소. ui/ 아래는 버튼, 입력 칸, 스위치
hooks/       관심 목록 저장소, 목록 요청, 브라우저 값(시각, 주소, 복사)
lib/         수집, 분류, 주소 형식, RSS·OPML, 날짜와 글자 처리
lib/sources/ Google 뉴스 검색, 금융위원회 보도자료, 가상 기사
tests/       단위 테스트
docs/        PRD, 개발 계획, 화면 기획, 디자인 시스템
```

## 알아 둘 점

- 관심 목록이나 정보 종류를 바꾸면 피드 주소도 바뀝니다. 바꾼 뒤에는 새 주소로 다시 구독하세요.
- 소식은 Google 뉴스 검색 RSS와 금융위원회 보도자료 RSS에서 가져옵니다. Google 뉴스 RSS는 개인적인 용도로 제공되므로, 이 앱은 광고 없이 방문자 각자가 자기 목록의 소식만 보는 방식으로 공개합니다.
- 보안 설정과 운영 규칙은 [docs/DEV_PLAN.md](./docs/DEV_PLAN.md#보안과-운영)에 정리했습니다.
- 기사 본문은 저장하지 않습니다. 제목, 링크, 언론사, 보도 시각만 보여 줍니다.
- 검색 결과를 잠시 저장해 두기 때문에 새 기사가 반영되기까지 30분 안팎이 걸릴 수 있습니다.

## 문서

- [PRD](./docs/PRD.md): 무엇을, 왜 만드는지. 남은 질문 포함
- [개발 계획](./docs/DEV_PLAN.md): 구조, 수집 규칙, 캐시, 테스트, 배포
- [화면 기획](./docs/DESIGN_PLAN.md): 화면 구성, 상태, 흐름
- [디자인 시스템](./docs/DESIGN.md): 색, 글꼴, 구성 요소, 접근성
- [AGENTS.md](./AGENTS.md): 코드를 고칠 때 지킬 것

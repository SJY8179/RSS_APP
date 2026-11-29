# 개발 계획

[PRD](./PRD.md)의 핵심 기능을 어떻게 만들었는지, 앞으로 고칠 때 무엇을 지켜야 하는지 적는다.

## 구조

데이터베이스와 로그인 없이 동작한다. 관심 목록은 브라우저의 localStorage에 두고, 서버에는 매 요청마다 주소에 담아 보낸다.

```
브라우저(첫 화면) ── localStorage: 관심 기업, 관심 산업, 금융위원회 포함 여부, 피드에 담을 정보 종류
   │
   ├─ GET /api/items?c=…&i=…&fsc=1   → JSON. 웹 목록이 쓴다. 정보 종류는 화면에서 거른다.
   └─ 피드 주소 복사 → /feed.xml?c=…&i=…&cat=…&fsc=1

RSS 리더 ── GET /feed.xml?…          → RSS 2.0

두 경로 모두 lib/feed-service.ts → lib/collect.ts 를 거친다.
collect: 검색 계획 → 출처 조회(동시 4개) → 피드 해석 → 관련 글만 남김 → 분류 → 중복 묶기 → 최신순 정렬
```

## 피드 주소 형식

RSS 리더에 등록된 주소는 사용자가 바꾸기 전까지 계속 쓰인다. 아래 형식은 공개 약속으로 보고, 바꿀 때는 예전 주소도 같은 결과를 내도록 유지한다.

| 이름 | 예 | 뜻 |
| --- | --- | --- |
| `c` | `KB국민은행\|국민은행,하나은행` | 기업 목록. 쉼표로 기업을 나누고, 세로줄 뒤는 같은 기업의 다른 이름이다. 기업 10곳, 기업당 이름 3개까지. |
| `i` | `은행,반도체` | 관심 산업. 5개까지. |
| `cat` | `report,values` | 담을 정보 종류. 없으면 전부. `issue`, `direction`, `report`, `values`, `hiring`, `industry` |
| `fsc` | `1` | 금융위원회 보도자료를 산업·규제에 함께 담는다. |

이름은 `lib/query.ts`의 `sanitizeName`이 정리한다. 따옴표, 콜론, 구분자 문자는 지우고 30자를 넘으면 버린다. 검색 연산자를 끼워 넣지 못하게 하려는 것이다.

## 파일

| 파일 | 하는 일 |
| --- | --- |
| `app/page.tsx` | 첫 화면. 실제 화면은 `components/feed-app.tsx`가 그린다. |
| `app/guide/page.tsx` | 구독 방법과 분류 기준. 기간 값은 `lib/sources`에서 읽어 와 코드와 어긋나지 않는다. |
| `app/feed.xml/route.ts` | RSS 2.0 응답 |
| `app/api/items/route.ts` | 웹 목록용 JSON 응답 |
| `lib/collect.ts` | 검색 계획, 조회, 관련성 판단, 중복 묶기, 정렬 |
| `lib/classify.ts` | 제목 낱말로 정보 종류를 정한다. |
| `lib/sources/google-news.ts` | 정보 종류별 검색어와 기간 |
| `lib/sources/fsc.ts` | 금융위원회 보도자료 RSS 주소와 기간 |
| `lib/sources/http.ts` | 시간 제한, 크기 제한, 문자셋(EUC-KR 포함)을 다루는 조회 함수 |
| `lib/sources/parse.ts` | RSS, RDF, Atom 해석. DOCTYPE은 지우고 읽는다. |
| `lib/sources/fixtures.ts` | 개발용 가상 기사 |
| `lib/rss.ts`, `lib/opml.ts` | RSS와 OPML 문서 만들기 |
| `hooks/use-settings.ts` | localStorage 설정 저장소. 읽은 값은 zod로 검사한다. |
| `hooks/use-items.ts` | 목록 요청. 연달아 바꾸면 마지막 요청만 반영한다. |

## 수집 규칙

- 기업마다 다섯 번 검색한다. 최근 동향은 기간 조건(`when:7d`)만 걸고, 나머지 넷은 정보 종류별 낱말을 붙인다. RSS에서 고르지 않은 종류의 검색은 건너뛰지만 최근 동향 검색은 항상 한다.
- 관심 산업은 산업 이름과 업계, 산업, 시장을 함께 검색한다.
- 기사 제목에 회사 이름(또는 다른 이름)이나 산업 이름이 없으면 버린다.
- 검색 종류마다 남기는 기간이 다르다. 최근 동향 7일, 사업 방향과 리포트 45일, 채용·면접 120일, 가치관 1년, 관심 산업 14일, 금융위원회 30일.
- 분류는 채용·면접, 가치관, 리포트 낱말을 먼저 보고, 없으면 검색 의도를 따른다. 최근 동향 검색에서 나온 글만 규제와 사업 방향 낱말을 한 번 더 본다.
- 같은 원문 주소는 하나로 합친다. 추적용 파라미터(`utm_*`, `oc`)는 비교에서 뺀다. 제목이 같은 다른 언론사 기사는 가장 최근 것 하나만 남기고 `외 N곳`으로 센다.
- 한 번에 최대 200건을 돌려준다.

## 캐시와 시간 제한

- 출처 조회 하나는 8초, 응답 크기는 3MB까지 기다린다.
- 출처별 검색 결과는 Next.js 데이터 캐시에 30분 둔다(`next.revalidate = 1800`).
- `/feed.xml`과 `/api/items` 응답은 CDN이 15분 동안 같은 주소에 다시 쓴다. 검색이 하나라도 실패하면 1분만 둔다.
- 한 요청에서 새 검색은 18초 안에만 시작한다. 함수 제한 시간 30초 안에 응답하기 위해서다. 시작하지 못한 검색은 실패로 기록한다.

## 오류 처리

- 출처 하나가 실패해도 나머지 결과를 돌려준다. 실패한 검색은 응답의 `sources`에 남고, 화면 위쪽에 어떤 검색이 몇 건 실패했는지 보여 준다.
- 모든 검색이 실패하면 화면에 오류와 다시 시도 버튼을 보여 준다.
- 예상하지 못한 오류는 500과 `no-store`로 돌려줘 캐시에 남지 않게 한다.

## 테스트

`pnpm test`가 `tests/`를 돌린다. 외부 출처에 접속하지 않고 `lib/sources/fixtures.ts`의 가상 기사로 확인한다.

| 파일 | 확인하는 것 |
| --- | --- |
| `classify.test.ts` | 정보 종류 규칙과 우선순위 |
| `query.test.ts` | 주소 읽기와 다시 만들기, 이름 정리, 개수 제한 |
| `parse.test.ts` | RSS·Atom·금융위원회 형식, 시간대 없는 날짜, EUC-KR, DOCTYPE 무시 |
| `collect.test.ts` | 관련성, 중복 묶기, 정보 종류 거르기, 출처 실패, 시간 예산, 기간 |
| `rss.test.ts` | RSS 구조, 특수 문자, 피드 제목, OPML |
| `text-date.test.ts` | 형광펜 구간, 한국 시간 날짜 표시 |

화면은 `.env.local`에 `FEED_SOURCE=fixtures`를 넣고 `pnpm dev`로 띄워 가상 기사로 확인한다.

## 5일 일정

| 날 | 할 일 | 상태 |
| --- | --- | --- |
| 1일 | 프로젝트 구성, 출처 조회와 해석, 주소 형식 | 끝 |
| 2일 | 분류, 중복 묶기, RSS·OPML 만들기, 단위 테스트 | 끝 |
| 3일 | 첫 화면, 구독 방법 화면, 빈 상태·오류 상태, 접근성 점검 | 끝 |
| 4일 | Vercel 배포, 실제 출처로 응답 시간과 결과 확인, 분류 낱말 보정 | 남음 |
| 5일 | 실제 관심 기업 목록으로 PRD 완료 조건 확인 | 남음 |

## 배포

1. Vercel에서 GitHub 저장소 `SJY8179/RSS_APP`을 가져온다. 프레임워크는 Next.js로 자동 인식된다.
2. 환경 변수는 넣지 않아도 된다. 공유 미리보기에 쓸 주소를 고정하려면 `NEXT_PUBLIC_SITE_URL`을 넣는다.
3. 함수 지역은 `vercel.json`에서 서울(`icn1`)로 정했다. 금융위원회 사이트와 한국어 검색 결과에 가까운 곳에서 요청하기 위해서다.
4. `main`에 올리면 프로덕션, 다른 브랜치와 PR은 미리보기 배포가 된다. GitHub Actions(`.github/workflows/ci.yml`)가 같은 커밋으로 lint, 타입 검사, 테스트, 빌드를 돌린다. Actions 결과가 Vercel 배포를 막지는 않으므로, 실패 표시가 뜨면 바로 고친다.

## 보안과 운영

서비스는 누구나 쓸 수 있게 열려 있다. 그래서 비밀 값이 새지 않는 것, 출처 서버에 무리를 주지 않는 것, 남이 호출해도 계정이 멈추지 않는 것을 지킨다.

**코드에서 지키는 것**

- 비밀 값이 없다. API 키, 데이터베이스, 로그인이 없고 환경 변수도 모두 선택 사항이다. 앞으로 키가 생기면 Vercel 환경 변수에만 넣고 `NEXT_PUBLIC_`을 붙이지 않는다. `.env*.local`은 커밋하지 않는다.
- 개인 정보를 밖에 내보내지 않는다. 화면과 코드에 개인 계정이나 이름이 없다. 출처에 보내는 User-Agent는 `GwansimFeed/0.1`과 공개 주소의 `/guide`만 밝힌다. 배포마다 붙는 `VERCEL_URL`에는 계정 이름이 들어가므로 밖에 보이는 곳에 쓰지 않는다.
- 출처에는 공개된 RSS 주소만 요청한다. 같은 주소는 30분에 한 번, 동시에 4개까지, 한 요청에서 최대 56건, 새 검색은 18초 안에서만 시작한다.
- 모든 환경에 `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`를 붙인다. 프로덕션에는 `Content-Security-Policy`(외부 스크립트·연결·iframe 삽입 차단), `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy`를 더한다. v0 미리보기가 iframe을 써야 해서 이 셋은 프로덕션에만 둔다.
- 의존성은 Dependabot이 매주 PR로 올린다(`.github/dependabot.yml`). GitHub Actions는 커밋 해시로 고정했고, CI는 저장소 읽기 권한만 쓰며 체크아웃한 인증 정보를 남기지 않는다.

**대시보드에서 해 두는 것**

| 어디서 | 설정 |
| --- | --- |
| Vercel Firewall | `/feed.xml`, `/api/` 경로에 IP당 요청 제한 규칙 하나 |
| Vercel Deployment Protection | 미리보기 배포 보호(Standard Protection) 기본값 유지 |
| GitHub 저장소 설정 | Dependabot alerts와 security updates, secret scanning과 push protection 켜기 |
| GitHub 저장소 규칙 | `main`은 PR로만 합치고 CI 통과를 조건으로 둔다 |
| GitHub, Vercel 계정 | 2단계 인증 |

## 위험과 대응

| 위험 | 대응 |
| --- | --- |
| Google 뉴스가 클라우드 IP의 요청을 막거나 형식을 바꾼다. | 출처별 실패를 화면에 드러내고 나머지 결과는 보여 준다. 오래 막히면 DART 같은 키 기반 출처를 붙인다. |
| 금융위원회 RSS 주소가 바뀐다. | `lib/sources/fsc.ts`의 주소 하나만 고친다. |
| 목록을 바꾸면 피드 주소가 바뀌어 예전 구독이 남는다. | 화면과 구독 방법 화면에 안내한다. 주소를 고정하려면 서버 저장소가 필요하다(PRD 물어볼 것 14). |
| 제목 낱말 분류가 틀린다. | 4일째 실제 결과를 보고 `lib/classify.ts`와 테스트를 함께 고친다. |

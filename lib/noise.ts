/**
 * 면접 준비와 관계없는 기사를 거른다.
 * 은행, 항공사, 증권사는 프로 구단과 대회 이름에 회사 이름을 쓰는 경우가 많아,
 * 회사 이름으로 검색하면 경기 기사가 많이 섞인다. 제목 낱말과 스포츠 전문 매체 이름으로 걸러 낸다.
 * '감독'은 '금융감독원'에도 들어 있어 쓰지 않는다.
 */
const SPORTS_TITLE =
  /농구|배구|야구|축구|e스포츠|WKBL|KBL|KOVO|KBO|V-?리그|K리그|LPGA|KLPGA|득점|리바운드|홈런|타점|세트\s?스코어|연패|연승|더블더블|트리플더블|플레이오프|챔피언\s?결정전|정규\s?리그|올스타|\d+승\s?\d+패|\d+\s?-\s?\d+\s?(?:승리|꺾|격파|완파|패배)|전적\]|:\s?스포츠$|\[(?:경기 후|BK 리뷰|BK 프리뷰|게임 리포트)\]/;

const SPORTS_SOURCE =
  /스포츠|스포탈|스포티비|SPORTS|바스켓|점프볼|풋볼|베이스볼|OSEN|엑스포츠|스포르티보|^루키$|^SWTV$/i;

export function isSportsNews(title: string, sourceName: string | null): boolean {
  return SPORTS_TITLE.test(title) || (sourceName !== null && SPORTS_SOURCE.test(sourceName));
}

/** 제목 비교용 글자 묶음. 머리표([단독] 등)와 관심 대상 이름을 빼고 두 글자씩 자른다. */
export function titleShingles(title: string, names: readonly string[]): Set<string> {
  let text = title.normalize("NFKC").toLowerCase().replace(/\[[^\]]*\]/g, " ");
  for (const name of names) {
    const needle = name.normalize("NFKC").toLowerCase();
    if (needle) text = text.split(needle).join(" ");
  }
  const compact = text.replace(/[^\p{L}\p{N}]+/gu, "");
  const shingles = new Set<string>();
  for (let index = 0; index < compact.length - 1; index += 1) {
    shingles.add(compact.slice(index, index + 2));
  }
  return shingles;
}

/** 두 묶음이 겹치는 정도(자카드 계수). 0이면 하나도 안 겹치고 1이면 같다. */
export function similarity(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  let shared = 0;
  for (const shingle of small) if (large.has(shingle)) shared += 1;
  return shared / (a.size + b.size - shared);
}

import type { CategoryId } from "./categories";

interface Rule {
  category: CategoryId;
  pattern: RegExp;
}

/** 제목에 이 표현이 있으면 그 종류로 본다. 위에 있을수록 우선한다. */
const STRONG_RULES: readonly Rule[] = [
  {
    category: "hiring",
    pattern: /채용|공채|신입\s?(?:사원|행원)|인턴|면접|서류\s?전형|자기소개서|자소서|취업\s?설명회/,
  },
  {
    category: "values",
    pattern: /인재상|인재\s?(?:육성|양성)|핵심\s?가치|조직\s?문화|기업\s?문화|경영\s?철학|신년사|창립\s?기념사|취임사/,
  },
  {
    category: "report",
    pattern:
      /목표\s?주가|투자\s?의견|리포트|컨센서스|어닝\s?(?:서프라이즈|쇼크)|실적|영업\s?이익|순이익|순익|이자\s?이익|매출|수익|신용\s?등급|등급.{0,8}(?:유지|상향|하향)|증권가/,
  },
];

/** 강한 표현이 없을 때 보는 규칙 */
const WEAK_RULES: readonly Rule[] = [
  {
    category: "industry",
    pattern: /금융위|금감원|금융당국|규제|제재|과징금|감독\s?규정|법\s?개정|시행령|망\s?분리/,
  },
  {
    category: "direction",
    pattern:
      /전략|신사업|투자(?!자|의견)|진출|인수|합병|M&A|MOU|협약|제휴|맞손|손잡|출시|오픈|개시|론칭|런칭|확장|디지털\s?전환/,
  },
];

/**
 * 글의 정보 종류를 제목 낱말로 정한다.
 * 검색은 본문까지 맞춰 찾기 때문에 검색 의도만으로는 종류를 정하지 않는다.
 * 관심 산업 검색과 금융위원회 보도자료는 대상 자체가 산업·규제이므로 그대로 둔다.
 * @param title 글 제목
 * @param hint 이 글을 찾은 검색의 종류
 */
export function classify(title: string, hint: CategoryId): CategoryId {
  for (const rule of STRONG_RULES) {
    if (rule.pattern.test(title)) return rule.category;
  }
  if (hint === "industry") return "industry";
  for (const rule of WEAK_RULES) {
    if (rule.pattern.test(title)) return rule.category;
  }
  return "issue";
}

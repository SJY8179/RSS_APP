import type { CategoryId } from "./categories";

interface Rule {
  category: CategoryId;
  pattern: RegExp;
}

/** 제목에 이 표현이 있으면 어떤 검색으로 찾았든 해당 종류로 본다. 위에 있을수록 우선한다. */
const STRONG_RULES: readonly Rule[] = [
  {
    category: "hiring",
    pattern: /채용|공채|신입\s?사원|인턴|면접|서류\s?전형|자기소개서|자소서|취업\s?설명회/,
  },
  {
    category: "values",
    pattern: /인재상|핵심\s?가치|조직\s?문화|기업\s?문화|경영\s?철학|신년사|창립\s?기념사|취임사/,
  },
  {
    category: "report",
    pattern:
      /목표\s?주가|투자\s?의견|리포트|컨센서스|어닝\s?(서프라이즈|쇼크)|실적\s?(발표|전망|개선|부진|호조)|영업\s?이익|순이익|증권가/,
  },
];

/** '최근 동향' 검색에서 찾은 글에만 보조로 쓰는 규칙. */
const WEAK_RULES: readonly Rule[] = [
  {
    category: "industry",
    pattern: /금융위|금감원|금융당국|규제|제재|과징금|감독\s?규정|법\s?개정|시행령/,
  },
  {
    category: "direction",
    pattern: /전략|신사업|투자(?!자|의견)|진출|인수|합병|M&A|MOU|업무\s?협약|제휴|출시|디지털\s?전환/,
  },
];

/**
 * 글의 정보 종류를 정한다.
 * @param title 글 제목
 * @param hint 이 글을 찾은 검색의 의도. 검색어 자체가 종류를 반영하므로 강한 규칙 다음으로 따른다.
 */
export function classify(title: string, hint: CategoryId): CategoryId {
  for (const rule of STRONG_RULES) {
    if (rule.pattern.test(title)) return rule.category;
  }
  if (hint !== "issue") return hint;
  for (const rule of WEAK_RULES) {
    if (rule.pattern.test(title)) return rule.category;
  }
  return "issue";
}

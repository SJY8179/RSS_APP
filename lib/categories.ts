/**
 * 정보 종류. 기획서의 정보 종류(최근 동향·이슈, 사업 방향, 리포트, 가치관,
 * 면접에 중요한 정보, 기업·산업 정보)를 화면과 피드에서 쓰는 6가지로 정리했다.
 */
export const CATEGORY_IDS = ["issue", "direction", "report", "values", "hiring", "industry"] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export interface CategoryDef {
  id: CategoryId;
  label: string;
  summary: string;
}

export const CATEGORIES: Readonly<Record<CategoryId, CategoryDef>> = {
  issue: { id: "issue", label: "최근 동향", summary: "최근 일주일 사이 보도된 소식" },
  direction: { id: "direction", label: "사업 방향", summary: "전략, 투자, 신사업, 제휴" },
  report: { id: "report", label: "리포트", summary: "실적, 전망, 증권가 분석" },
  values: { id: "values", label: "가치관", summary: "인재상, 조직문화, 경영진 메시지" },
  hiring: { id: "hiring", label: "채용·면접", summary: "채용 일정, 전형, 면접 소식" },
  industry: { id: "industry", label: "산업·규제", summary: "관심 산업 동향과 금융당국 발표" },
};

export function isCategoryId(value: string): value is CategoryId {
  return (CATEGORY_IDS as readonly string[]).includes(value);
}

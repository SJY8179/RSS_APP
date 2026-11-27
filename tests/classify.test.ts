import { describe, expect, it } from "vitest";
import { classify } from "@/lib/classify";

describe("classify", () => {
  it("채용·가치관·리포트 표현은 검색 의도보다 먼저 본다", () => {
    expect(classify("가온은행, 하반기 신입 공채 시작", "direction")).toBe("hiring");
    expect(classify("가온은행장 신년사 발표", "issue")).toBe("values");
    expect(classify("누리증권 목표주가 상향", "issue")).toBe("report");
    expect(classify("누리증권 3분기 영업이익 18% 증가", "direction")).toBe("report");
  });

  it("강한 표현이 없으면 검색 의도를 따른다", () => {
    expect(classify("가온은행, 동남아 진출 검토", "direction")).toBe("direction");
    expect(classify("가온은행 본점 이전", "values")).toBe("values");
  });

  it("최근 동향 검색에서는 보조 규칙으로 규제와 사업 방향을 가린다", () => {
    expect(classify("금감원, 가온은행 현장 검사 착수", "issue")).toBe("industry");
    expect(classify("누리증권, 토큰증권 플랫폼 MOU", "issue")).toBe("direction");
    expect(classify("한별항공, 겨울 성수기 국제선 증편", "issue")).toBe("issue");
  });

  it("'투자자'나 '투자의견'을 사업 방향으로 착각하지 않는다", () => {
    expect(classify("누리증권 투자자 보호 강화", "issue")).toBe("issue");
    expect(classify("누리증권 투자의견 매수 유지", "issue")).toBe("report");
  });
});

import { describe, expect, it } from "vitest";
import { classify } from "@/lib/classify";

describe("classify", () => {
  it("채용·가치관·리포트 표현은 검색 의도보다 먼저 본다", () => {
    expect(classify("가온은행, 하반기 신입 공채 시작", "direction")).toBe("hiring");
    expect(classify("가온은행장 신년사 발표", "issue")).toBe("values");
    expect(classify("누리증권 목표주가 상향", "issue")).toBe("report");
    expect(classify("누리증권 3분기 영업이익 18% 증가", "direction")).toBe("report");
  });

  it("검색 의도만으로는 종류를 정하지 않고 제목에 근거가 있어야 한다", () => {
    expect(classify("가온은행, 동남아 진출 검토", "direction")).toBe("direction");
    expect(classify("가온은행 본점 이전", "values")).toBe("issue");
    expect(classify("가온은행, 임직원 대상 소비자보호 특강", "report")).toBe("issue");
    expect(classify("[2027 은행 경영전략] 가온은행, 자산관리 강화", "values")).toBe("direction");
  });

  it("관심 산업 검색과 보도자료는 산업·규제로 둔다", () => {
    expect(classify("은행권, 비대면 대출 한도 상향 검토", "industry")).toBe("industry");
  });

  it("실적, 순익, 등급 같은 숫자 기사는 리포트로 본다", () => {
    expect(classify("가온은행 해외법인, 3분기 누적 순익 400억원", "issue")).toBe("report");
    expect(classify("신용평가사, 가온은행 예금등급 A1 유지", "issue")).toBe("report");
    expect(classify("가온은행, 역대 최대 실적", "direction")).toBe("report");
  });

  it("인재 육성은 가치관, 협약과 서비스 오픈은 사업 방향으로 본다", () => {
    expect(classify("가온은행, 맞춤 인재 육성 프로그램 도입", "issue")).toBe("values");
    expect(classify("가온은행, 현지 은행과 맞손", "issue")).toBe("direction");
    expect(classify("가온은행 자회사, 해외 간편결제 서비스 오픈", "issue")).toBe("direction");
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

import { describe, expect, it } from "vitest";
import { CATEGORY_IDS } from "@/lib/categories";
import {
  LIMITS,
  isEmptyQuery,
  parseCompanyInput,
  parseFeedQuery,
  sanitizeName,
  toSearchParams,
} from "@/lib/query";

describe("sanitizeName", () => {
  it("검색 연산자와 구분자로 쓰이는 문자를 지운다", () => {
    expect(sanitizeName('  "KB국민은행"  ')).toBe("KB국민은행");
    expect(sanitizeName("site:example.com")).toBe("site example.com");
    expect(sanitizeName("-하나은행")).toBe("하나은행");
    expect(sanitizeName("SK C&C")).toBe("SK C&C");
  });

  it("글자나 숫자가 없거나 너무 길면 거절한다", () => {
    expect(sanitizeName("---")).toBeNull();
    expect(sanitizeName("   ")).toBeNull();
    expect(sanitizeName("가".repeat(LIMITS.nameLength + 1))).toBeNull();
  });
});

describe("parseCompanyInput", () => {
  it("슬래시로 다른 이름을 함께 받는다", () => {
    expect(parseCompanyInput("KB국민은행 / 국민은행")).toEqual({
      name: "KB국민은행",
      aliases: ["국민은행"],
    });
  });

  it("중복 이름은 한 번만 남기고 이름 수를 제한한다", () => {
    expect(parseCompanyInput("하나은행/하나은행/하나/KEB하나/Hana")).toEqual({
      name: "하나은행",
      aliases: ["하나", "KEB하나"],
    });
  });

  it("쓸 수 있는 이름이 없으면 null", () => {
    expect(parseCompanyInput(" / ")).toBeNull();
  });
});

describe("parseFeedQuery / toSearchParams", () => {
  it("쿼리를 읽고 같은 쿼리로 되돌린다", () => {
    const params = new URLSearchParams({
      c: "KB국민은행|국민은행,하나은행",
      i: "은행,항공",
      cat: "report,values",
      fsc: "1",
    });
    const query = parseFeedQuery(params);
    expect(query).toEqual({
      companies: [
        { name: "KB국민은행", aliases: ["국민은행"] },
        { name: "하나은행", aliases: [] },
      ],
      industries: ["은행", "항공"],
      categories: ["report", "values"],
      includeFsc: true,
    });
    expect(parseFeedQuery(toSearchParams(query))).toEqual(query);
  });

  it("모르는 정보 종류는 버리고, 남는 게 없으면 전체로 본다", () => {
    expect(parseFeedQuery(new URLSearchParams({ cat: "unknown" })).categories).toEqual([
      ...CATEGORY_IDS,
    ]);
  });

  it("전체 종류는 URL에 적지 않는다", () => {
    const query = parseFeedQuery(new URLSearchParams({ c: "하나은행" }));
    expect(toSearchParams(query).has("cat")).toBe(false);
  });

  it("개수 제한을 넘는 기업과 산업은 잘라 낸다", () => {
    const many = Array.from({ length: 15 }, (_, index) => `회사${index}`).join(",");
    const query = parseFeedQuery(new URLSearchParams({ c: many, i: "a,b,c,d,e,f,g" }));
    expect(query.companies).toHaveLength(LIMITS.companies);
    expect(query.industries).toHaveLength(LIMITS.industries);
  });

  it("아무것도 없으면 빈 쿼리다", () => {
    expect(isEmptyQuery(parseFeedQuery(new URLSearchParams()))).toBe(true);
    expect(isEmptyQuery(parseFeedQuery(new URLSearchParams({ fsc: "1" })))).toBe(false);
  });
});

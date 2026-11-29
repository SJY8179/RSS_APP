import { describe, expect, it } from "vitest";
import { isSportsNews, similarity, titleShingles } from "@/lib/noise";

describe("isSportsNews", () => {
  it("구단 이름으로 쓰인 경기 기사를 고른다", () => {
    expect(isSportsNews("여자농구 가온은행, 3연승 질주", "예시경제")).toBe(true);
    expect(isSportsNews("가온은행, 누리증권 73-65 꺾고 시즌 2승", "가상일보")).toBe(true);
    expect(isSportsNews("[경기 후] 가온은행 감독 \"선수들이 잘 뛰었다\"", "샘플뉴스")).toBe(true);
    expect(isSportsNews("'가온은행 K리그 2027' 클럽상 발표", "샘플뉴스")).toBe(true);
    expect(isSportsNews("가온은행, 원정에서 귀중한 승리 : 스포츠", "가상일보")).toBe(true);
  });

  it("스포츠 전문 매체 기사도 뺀다", () => {
    expect(isSportsNews("가온은행의 반란", "예시 SPORTS")).toBe(true);
    expect(isSportsNews("가온은행 이야기", "스포츠예시")).toBe(true);
    expect(isSportsNews("가온은행 이야기", "바스켓예시")).toBe(true);
  });

  it("금융·산업 기사는 남긴다", () => {
    expect(isSportsNews("금융감독원, 가온은행 현장 검사", "예시경제")).toBe(false);
    expect(isSportsNews("가온은행, AI 어시스턴트 출시", "가상일보")).toBe(false);
    expect(isSportsNews("가온은행, 3분기 순익 20% 증가", "샘플뉴스")).toBe(false);
    expect(isSportsNews("가온은행, 해외 결제 17개국으로 확대", null)).toBe(false);
  });
});

describe("titleShingles / similarity", () => {
  const names = ["가온은행"];

  it("같은 보도자료를 받아 쓴 제목은 많이 겹친다", () => {
    const a = titleShingles("가온은행 자회사, 베트남 QR결제 진출…서비스 12개국 확대", names);
    const b = titleShingles("가온은행 자회사, 베트남 QR결제 시작…12개국으로 확대", names);
    expect(similarity(a, b)).toBeGreaterThanOrEqual(0.35);
  });

  it("다른 소식은 관심 기업 이름이 같아도 겹치지 않는다", () => {
    const a = titleShingles("가온은행, 베트남 QR결제 서비스 오픈", names);
    const b = titleShingles("가온은행, 하반기 신입 행원 200명 채용", names);
    expect(similarity(a, b)).toBeLessThan(0.1);
  });

  it("머리표와 관심 대상 이름은 비교에서 뺀다", () => {
    expect(titleShingles("[포토] 가온은행 본점", names)).toEqual(new Set(["본점"]));
    // 한 글자만 남으면 두 글자 묶음이 없다.
    expect(titleShingles("[단독] 가온은행 앱", names).size).toBe(0);
  });
});

import { describe, expect, it } from "vitest";
import { clockTime, dayLabel, kstDayKey, relativeTime } from "@/lib/date";
import { includesAny, splitHighlights, stripSourceSuffix, titleKey } from "@/lib/text";

describe("splitHighlights", () => {
  it("관심 기업 이름이 나오는 부분을 표시한다", () => {
    expect(splitHighlights("KB국민은행, 국민은행 앱 개편", ["국민은행", "KB국민은행"])).toEqual([
      { text: "KB국민은행", hit: true },
      { text: ", ", hit: false },
      { text: "국민은행", hit: true },
      { text: " 앱 개편", hit: false },
    ]);
  });

  it("대소문자를 가리지 않는다", () => {
    expect(splitHighlights("sk ax 채용", ["SK AX"])).toEqual([
      { text: "sk ax", hit: true },
      { text: " 채용", hit: false },
    ]);
  });

  it("찾을 이름이 없으면 그대로 돌려준다", () => {
    expect(splitHighlights("그대로", [])).toEqual([{ text: "그대로", hit: false }]);
  });
});

describe("text helpers", () => {
  it("출처 이름과 같을 때만 제목 꼬리를 뗀다", () => {
    expect(stripSourceSuffix("제목 - 한국경제", "한국경제")).toBe("제목");
    expect(stripSourceSuffix("A - B 협력", "한국경제")).toBe("A - B 협력");
  });

  it("공백과 문장부호를 무시한 키를 만든다", () => {
    expect(titleKey("가온은행, 앱 개편!")).toBe(titleKey("가온은행 앱개편"));
  });

  it("이름 포함 여부를 대소문자 없이 본다", () => {
    expect(includesAny("Hana Bank 소식", ["hana bank"])).toBe(true);
    expect(includesAny("소식", [""])).toBe(false);
  });
});

describe("date helpers (한국 시간)", () => {
  const now = new Date("2026-11-27T05:00:00.000Z"); // 한국 시간 14:00

  it("날짜 키와 시각을 한국 시간으로 만든다", () => {
    expect(kstDayKey(new Date("2026-11-26T16:30:00.000Z"))).toBe("2026-11-27");
    expect(clockTime(new Date("2026-11-26T16:30:00.000Z"))).toBe("01:30");
  });

  it("오늘, 어제, 그 이전 날짜를 구분한다", () => {
    expect(dayLabel("2026-11-27", now)).toBe("오늘");
    expect(dayLabel("2026-11-26", now)).toBe("어제");
    expect(dayLabel("2026-11-25", now)).toBe("11월 25일 수요일");
    expect(dayLabel("2025-12-31", now)).toBe("2025년 12월 31일 수요일");
  });

  it("상대 시간을 만든다", () => {
    expect(relativeTime(new Date(now.getTime() - 30_000), now)).toBe("방금");
    expect(relativeTime(new Date(now.getTime() - 12 * 60_000), now)).toBe("12분 전");
    expect(relativeTime(new Date(now.getTime() - 3 * 3_600_000), now)).toBe("3시간 전");
    expect(relativeTime(new Date("2026-11-25T23:20:00.000Z"), now)).toBe("08:20");
  });
});

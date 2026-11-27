import type { CategoryId } from "./categories";
import type { Company } from "./types";

/** 처음 들어온 사람이 눌러서 바로 써 볼 수 있는 예시 기업. */
export const EXAMPLE_COMPANIES: readonly Company[] = [
  { name: "KB국민은행", aliases: ["국민은행"] },
  { name: "하나은행", aliases: [] },
  { name: "키움증권", aliases: [] },
  { name: "대한항공", aliases: [] },
  { name: "SK AX", aliases: [] },
];

export interface PreviewRow {
  time: string;
  title: string;
  company: string;
  category: CategoryId;
  source: string;
  related: number;
}

/** 빈 화면에서 목록 모양을 보여 주는 가상의 소식. 회사와 언론사 모두 지어낸 이름이다. */
export const PREVIEW_ROWS: readonly PreviewRow[] = [
  {
    time: "09:40",
    title: "가온은행, 하반기 신입 행원 공채 일정 발표",
    company: "가온은행",
    category: "hiring",
    source: "예시경제",
    related: 0,
  },
  {
    time: "08:15",
    title: "누리증권 목표주가 상향… 해외주식 수수료 수익 늘어",
    company: "누리증권",
    category: "report",
    source: "가상일보",
    related: 2,
  },
  {
    time: "07:30",
    title: "한별항공 인재상 개편, '고객에게 먼저 묻는 사람'",
    company: "한별항공",
    category: "values",
    source: "샘플뉴스",
    related: 0,
  },
];

import type { CategoryId } from "./categories";

export interface Company {
  /** 화면과 피드에 보이는 이름 */
  name: string;
  /** 기사에서 함께 찾을 다른 이름. 예: KB국민은행 → 국민은행 */
  aliases: string[];
}

export interface FeedQuery {
  companies: Company[];
  industries: string[];
  /** 피드에 담을 정보 종류. 비어 있지 않다. */
  categories: CategoryId[];
  /** 금융위원회 보도자료를 산업·규제에 함께 담을지 */
  includeFsc: boolean;
}

export type Origin = "google-news" | "fsc";

export interface FeedItem {
  /** 원문 주소로 만든 고정 ID. RSS guid로도 쓴다. */
  id: string;
  title: string;
  url: string;
  sourceName: string;
  sourceUrl: string | null;
  /** ISO 8601 */
  publishedAt: string;
  category: CategoryId;
  /** 제목에 이름이 나온 관심 기업 */
  companies: string[];
  /** 제목에 이름이 나온 관심 산업 */
  industries: string[];
  origin: Origin;
  /** 같은 내용으로 묶인 다른 기사 수 */
  related: number;
}

export interface SourceStatus {
  id: string;
  label: string;
  /** 요청한 검색 수 */
  attempts: number;
  /** 실패한 검색 수 */
  failures: number;
  /** 마지막 실패 사유 */
  message?: string;
}

export interface CollectResult {
  items: FeedItem[];
  sources: SourceStatus[];
  /** ISO 8601 */
  generatedAt: string;
}

export interface ItemsResponse extends CollectResult {
  query: FeedQuery;
  /** 예시 데이터로 만든 응답인지 */
  fixtures: boolean;
}

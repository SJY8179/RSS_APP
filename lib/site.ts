export const SITE_NAME = "관심기업 피드";

export const SITE_DESCRIPTION =
  "관심 기업과 산업의 소식을 최근 동향, 사업 방향, 리포트, 가치관, 채용·면접, 산업·규제로 나눠 모으고 RSS로 보내 줍니다.";

export const REPOSITORY_URL = "https://github.com/SJY8179/RSS_APP";

/** 절대 주소가 필요한 곳(메타데이터 등)에서 쓰는 기본 주소. */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (production) return `https://${production}`;
  const deployment = process.env.VERCEL_URL?.trim();
  if (deployment) return `https://${deployment}`;
  return "http://localhost:3000";
}

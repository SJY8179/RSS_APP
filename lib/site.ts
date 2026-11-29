export const SITE_NAME = "관심기업 피드";

export const SITE_DESCRIPTION =
  "관심 기업과 산업의 소식을 최근 동향, 사업 방향, 리포트, 가치관, 채용·면접, 산업·규제로 나눠 모으고 RSS로 보내 줍니다.";

/**
 * 밖에 알려도 되는 공개 주소. 직접 정한 주소나 Vercel 프로덕션 주소만 쓴다.
 * 배포마다 붙는 VERCEL_URL에는 계정 이름이 들어가므로 쓰지 않는다.
 */
export function getPublicSiteUrl(): string | null {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  return production ? `https://${production}` : null;
}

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

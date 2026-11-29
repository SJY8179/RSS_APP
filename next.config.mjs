/**
 * 보안 헤더.
 * 모든 환경에 붙이는 기본 헤더와, 프로덕션에만 붙이는 헤더로 나눈다.
 * v0 미리보기는 개발 환경에서 앱을 iframe으로 띄우므로, 다른 사이트가 화면을 감싸지 못하게 하는 헤더는
 * 프로덕션 배포(VERCEL_ENV=production)에서만 켠다.
 */
const baseHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

/**
 * Next.js가 하이드레이션에 인라인 스크립트를 쓰므로 script-src에 'unsafe-inline'을 둔다.
 * 외부 스크립트, 외부 연결, 플러그인, 다른 사이트의 iframe 삽입은 막는다.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const productionHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const isProduction = process.env.VERCEL_ENV === "production";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: isProduction ? [...baseHeaders, ...productionHeaders] : baseHeaders,
      },
    ];
  },
};

export default nextConfig;

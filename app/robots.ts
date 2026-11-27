import type { MetadataRoute } from "next";

/** 피드와 API는 검색 로봇이 임의의 조합으로 호출하지 않게 막는다. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/feed.xml"] }],
  };
}

import { getPublicSiteUrl } from "@/lib/site";

export type SourceErrorKind = "timeout" | "http" | "network" | "parse" | "too-large";

export class SourceError extends Error {
  readonly kind: SourceErrorKind;

  constructor(message: string, kind: SourceErrorKind) {
    super(message);
    this.name = "SourceError";
    this.kind = kind;
  }
}

/** 외부 피드를 텍스트로 받아 오는 함수. 테스트와 예시 데이터 모드에서 바꿔 끼운다. */
export type TextFetcher = (url: string) => Promise<string>;

/**
 * 출처 서버에 이 서비스를 밝히는 이름. 브라우저인 척하지 않고 서비스 이름을 그대로 쓴다.
 * 개인 이름이나 계정은 넣지 않고, 무엇을 하는 요청인지 설명하는 공개 페이지 주소만 붙인다.
 */
export function userAgent(): string {
  const site = getPublicSiteUrl();
  return site
    ? `Mozilla/5.0 (compatible; GwansimFeed/0.1; +${site}/guide)`
    : "Mozilla/5.0 (compatible; GwansimFeed/0.1)";
}

const TIMEOUT_MS = 8_000;
const MAX_BYTES = 3_000_000;
/** 같은 주소는 30분 동안 Next.js 데이터 캐시에서 꺼내 쓴다. */
const REVALIDATE_SECONDS = 1_800;

function detectCharset(bytes: Uint8Array, contentType: string | null): string {
  const fromHeader = contentType?.match(/charset=([^;]+)/i)?.[1]?.replace(/["']/g, "").trim();
  if (fromHeader) return fromHeader.toLowerCase();
  const prolog = new TextDecoder("windows-1252").decode(bytes.subarray(0, 200));
  const fromProlog = prolog.match(/encoding=["']([^"']+)["']/i)?.[1];
  return (fromProlog ?? "utf-8").toLowerCase();
}

/** 응답 바이트를 선언된 문자셋(UTF-8, EUC-KR 등)으로 읽는다. 모르는 문자셋이면 UTF-8로 읽는다. */
export function decodeBody(bytes: Uint8Array, contentType: string | null): string {
  const charset = detectCharset(bytes, contentType);
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder("utf-8").decode(bytes);
  }
}

export const fetchText: TextFetcher = async (url) => {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        "user-agent": userAgent(),
        accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5",
        "accept-language": "ko-KR,ko;q=0.9",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: REVALIDATE_SECONDS },
    });
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new SourceError("응답 시간이 초과되었습니다", "timeout");
    }
    throw new SourceError("출처에 연결하지 못했습니다", "network");
  }

  if (!response.ok) {
    throw new SourceError(`출처가 오류를 돌려주었습니다 (HTTP ${response.status})`, "http");
  }

  const declaredLength = Number(response.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BYTES) throw new SourceError("응답이 너무 큽니다", "too-large");

  const buffer = new Uint8Array(await response.arrayBuffer());
  if (buffer.byteLength > MAX_BYTES) throw new SourceError("응답이 너무 큽니다", "too-large");
  return decodeBody(buffer, response.headers.get("content-type"));
};

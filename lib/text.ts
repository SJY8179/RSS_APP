const TAG_PATTERN = /<[^>]*>/g;

export function collapseWhitespace(input: string): string {
  return input.replace(/\s+/g, " ").trim();
}

/** 피드에서 온 값을 화면에 쓸 수 있는 한 줄 텍스트로 바꾼다. HTML 태그는 지운다. */
export function cleanText(input: unknown): string {
  if (typeof input === "number") return String(input);
  if (typeof input !== "string") return "";
  return collapseWhitespace(input.replace(TAG_PATTERN, " "));
}

/** Google 뉴스는 제목 끝에 " - 언론사"를 붙인다. 출처 이름과 같을 때만 떼어 낸다. */
export function stripSourceSuffix(title: string, sourceName: string | null): string {
  if (!sourceName) return title;
  const suffix = ` - ${sourceName}`;
  return title.endsWith(suffix) ? title.slice(0, -suffix.length).trim() : title;
}

/** 같은 기사를 여러 언론사가 실었을 때 묶기 위한 키. 공백과 문장부호를 무시한다. */
export function titleKey(title: string): string {
  return title
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, "");
}

export function includesAny(text: string, terms: readonly string[]): boolean {
  const haystack = text.toLowerCase();
  return terms.some((term) => term.length > 0 && haystack.includes(term.toLowerCase()));
}

export interface Segment {
  text: string;
  hit: boolean;
}

/** 텍스트에서 terms가 나오는 부분을 표시한다. 긴 이름을 먼저 맞춘다. */
export function splitHighlights(text: string, terms: readonly string[]): Segment[] {
  const needles = [...new Set(terms.map((term) => term.trim()).filter(Boolean))].sort(
    (a, b) => b.length - a.length,
  );
  if (needles.length === 0 || text.length === 0) return [{ text, hit: false }];

  const lowerText = text.toLowerCase();
  const lowerNeedles = needles.map((needle) => needle.toLowerCase());
  const segments: Segment[] = [];
  let buffer = "";
  let index = 0;

  while (index < text.length) {
    const matchIndex = lowerNeedles.findIndex((needle) => lowerText.startsWith(needle, index));
    if (matchIndex === -1) {
      buffer += text.charAt(index);
      index += 1;
      continue;
    }
    const length = lowerNeedles[matchIndex]?.length ?? 1;
    if (buffer) {
      segments.push({ text: buffer, hit: false });
      buffer = "";
    }
    segments.push({ text: text.slice(index, index + length), hit: true });
    index += length;
  }
  if (buffer) segments.push({ text: buffer, hit: false });
  return segments;
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

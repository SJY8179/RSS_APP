const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;
const RIEUL = 8;

function finalConsonant(word: string): number | null {
  const code = word.trim().slice(-1).charCodeAt(0);
  if (Number.isNaN(code) || code < HANGUL_START || code > HANGUL_END) return null;
  return (code - HANGUL_START) % 28;
}

/** 국민은행 → 국민은행으로, 하나 → 하나로. 한글이 아니면 (으)로 */
export function withRo(word: string): string {
  const jong = finalConsonant(word);
  if (jong === null) return `${word}(으)로`;
  return jong === 0 || jong === RIEUL ? `${word}로` : `${word}으로`;
}

/** 하나은행 → 하나은행을, 키움 → 키움을, 하나 → 하나를. 한글이 아니면 을(를) */
export function withEul(word: string): string {
  const jong = finalConsonant(word);
  if (jong === null) return `${word}을(를)`;
  return jong === 0 ? `${word}를` : `${word}을`;
}

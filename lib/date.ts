const TIME_ZONE = "Asia/Seoul";
const DAY_MS = 86_400_000;

const dayKeyFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const clockFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const longDayFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: TIME_ZONE,
  month: "long",
  day: "numeric",
  weekday: "long",
});

const longDayWithYearFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "long",
});

/** 한국 시간 기준 날짜 키. 예: 2026-11-27 */
export function kstDayKey(date: Date): string {
  return dayKeyFormat.format(date);
}

function dateFromDayKey(dayKey: string): Date {
  const [year = 1970, month = 1, day = 1] = dayKey.split("-").map(Number);
  // 한국 시간 정오. 날짜 경계에서 하루가 밀리지 않게 한다.
  return new Date(Date.UTC(year, month - 1, day, 3));
}

/** 오늘, 어제, 또는 "11월 25일 수요일" */
export function dayLabel(dayKey: string, now: Date): string {
  if (dayKey === kstDayKey(now)) return "오늘";
  if (dayKey === kstDayKey(new Date(now.getTime() - DAY_MS))) return "어제";
  const date = dateFromDayKey(dayKey);
  const sameYear = dayKey.slice(0, 4) === kstDayKey(now).slice(0, 4);
  return (sameYear ? longDayFormat : longDayWithYearFormat).format(date);
}

/** 14:05 */
export function clockTime(date: Date): string {
  return clockFormat.format(date);
}

/** 11월 27일 금요일 */
export function longDay(date: Date): string {
  return longDayFormat.format(date);
}

/** 방금, 12분 전, 3시간 전. 하루가 지나면 시각만 보여 준다. */
export function relativeTime(date: Date, now: Date): string {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "방금";
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  return clockTime(date);
}

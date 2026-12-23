export interface YMD {
  year: number;
  month: number;
  day: number;
}

const SEOUL_FORMAT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Seoul',
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

/** UTC 시각을 한국 시계 시각으로 읽은 뒤, 그 숫자를 그대로 UTC epoch(ms)로 표현한 값 */
function seoulWallClockMs(utcMs: number): number {
  const parts: Record<string, number> = {};
  for (const { type, value } of SEOUL_FORMAT.formatToParts(new Date(utcMs))) {
    parts[type] = Number(value);
  }
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
}

/**
 * 해당 시점의 한국 표준시 오프셋(분).
 * 1954~1961년 UTC+8:30과 1948~1960년, 1987~1988년 서머타임이 모두 반영된다.
 */
export function getSeoulOffsetMinutes(utcMs: number): number {
  const wholeSeconds = Math.floor(utcMs / 1000) * 1000;
  return (seoulWallClockMs(wholeSeconds) - wholeSeconds) / 60000;
}

/** 한국 시계 시각 → UTC epoch(ms) */
export function seoulToUtcMs(date: YMD, hour: number, minute: number): number {
  const wall = Date.UTC(date.year, date.month - 1, date.day, hour, minute);
  const guess = wall - getSeoulOffsetMinutes(wall - 540 * 60000) * 60000;
  return wall - getSeoulOffsetMinutes(guess) * 60000;
}

/** 서머타임 적용분(분). 한국의 서머타임 오프셋은 UTC+9:30 또는 UTC+10뿐이다. */
export function getSeoulDstMinutes(utcMs: number): number {
  const offset = getSeoulOffsetMinutes(utcMs);
  return offset === 570 || offset === 600 ? 60 : 0;
}

export function utcMsToYmd(ms: number): YMD {
  const d = new Date(ms);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/** 서버 시간대(Vercel은 UTC)와 무관하게 한국 날짜를 돌려준다. */
export function getKstDate(now: Date = new Date()): YMD {
  return utcMsToYmd(seoulWallClockMs(now.getTime()));
}

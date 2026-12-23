import { getDailyGuide, type DailyGuide } from './daily-guide';
import { utcMsToYmd, type YMD } from './kst';
import type { SajuResult } from './saju-calculator';

export const CALENDAR_DAYS = 30;
const BEST_DAYS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface CalendarDay {
  date: YMD;
  /** 0(일요일)~6(토요일) */
  weekday: number;
  guide: DailyGuide;
  /** 30일 중 점수가 가장 높은 3일. 점수가 같으면 빠른 날을 고른다. */
  isBest: boolean;
}

/** 오늘부터 30일의 운세. 계산만으로 만들어 AI를 부르지 않는다. */
export function getFortuneCalendar(saju: SajuResult, today: YMD): CalendarDay[] {
  const start = Date.UTC(today.year, today.month - 1, today.day);
  const days = Array.from({ length: CALENDAR_DAYS }, (_, i) => {
    const ms = start + i * DAY_MS;
    const date = utcMsToYmd(ms);
    return { date, weekday: new Date(ms).getUTCDay(), guide: getDailyGuide(saju, date) };
  });
  // sort는 안정 정렬이라 점수가 같으면 날짜 순서가 유지된다.
  const best = new Set([...days].sort((a, b) => b.guide.score - a.guide.score).slice(0, BEST_DAYS));
  return days.map((day) => ({ ...day, isBest: best.has(day) }));
}

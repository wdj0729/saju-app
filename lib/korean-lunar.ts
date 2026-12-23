import KoreanLunarCalendar from 'korean-lunar-calendar';
import type { YMD } from './kst';

/**
 * 한국천문연구원 기준 음력 → 양력 변환. 없는 날짜(윤달이 아닌 달의 윤달, 29일까지인 달의 30일)는 null.
 * 중국 음력과는 초하루나 윤달 위치가 다른 해가 있어(예: 2017년 한국 윤5월, 중국 윤6월) 따로 계산한다.
 */
export function lunarToSolar(
  year: number,
  month: number,
  day: number,
  isLeapMonth = false
): YMD | null {
  const calendar = new KoreanLunarCalendar();
  if (!calendar.setLunarDate(year, month, day, isLeapMonth)) return null;
  const solar = calendar.getSolarCalendar();
  return { year: solar.year, month: solar.month, day: solar.day };
}

export function getLunarMonthDays(year: number, month: number, isLeapMonth = false): number {
  return lunarToSolar(year, month, 30, isLeapMonth) ? 30 : 29;
}

export function hasLeapMonth(year: number, month: number): boolean {
  return lunarToSolar(year, month, 1, true) !== null;
}

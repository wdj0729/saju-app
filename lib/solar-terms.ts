import { Solar } from 'lunar-javascript';
import { JEOLGI_JI } from './saju-data';

export interface SolarTerm {
  /** 월지 인덱스 (JI 배열 기준) */
  jiIndex: number;
  /** 절입 시각 UTC epoch(ms) */
  utcMs: number;
}

const BEIJING_OFFSET_MS = 8 * 3600000; // lunar-javascript의 절기 시각은 UTC+8 기준
const cache = new Map<number, SolarTerm[]>();

/** 양력 해당 연도의 12절기(소한~대설)를 시각 순으로 반환 */
export function getSolarTerms(year: number): SolarTerm[] {
  const cached = cache.get(year);
  if (cached) return cached;

  const table = Solar.fromYmd(year, 6, 15).getLunar().getJieQiTable();
  const terms = Object.entries(JEOLGI_JI).map(([name, jiIndex]) => {
    const t = table[name];
    if (!t || t.getYear() !== year) throw new Error(`절기 탐색 실패: ${year} ${name}`);
    const utcMs =
      Date.UTC(
        t.getYear(),
        t.getMonth() - 1,
        t.getDay(),
        t.getHour(),
        t.getMinute(),
        t.getSecond()
      ) - BEIJING_OFFSET_MS;
    return { jiIndex, utcMs };
  });
  terms.sort((a, b) => a.utcMs - b.utcMs);
  cache.set(year, terms);
  return terms;
}

function termsAround(utcMs: number): SolarTerm[] {
  const year = new Date(utcMs).getUTCFullYear();
  return [...getSolarTerms(year - 1), ...getSolarTerms(year), ...getSolarTerms(year + 1)];
}

/** 해당 시각이 속한 절기(직전 절입) */
export function getPreviousTerm(utcMs: number): SolarTerm {
  return termsAround(utcMs)
    .filter((t) => t.utcMs <= utcMs)
    .at(-1)!;
}

export function getNextTerm(utcMs: number): SolarTerm {
  return termsAround(utcMs).find((t) => t.utcMs > utcMs)!;
}

export function getIpchunMs(year: number): number {
  return getSolarTerms(year).find((t) => t.jiIndex === JEOLGI_JI['立春'])!.utcMs;
}

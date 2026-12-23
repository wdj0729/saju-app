import {
  GAN,
  JI,
  GAN_OHAENG,
  JI_OHAENG,
  JIJANGGAN,
  OHODUN,
  OJADUN,
  ganIndex,
  type Ohaeng,
} from './saju-data';
import { getSeoulDstMinutes, seoulToUtcMs, utcMsToYmd, type YMD } from './kst';
import { getIpchunMs, getPreviousTerm, getSolarTerms } from './solar-terms';
import { lunarToSolar } from './korean-lunar';
import { BIRTH_PLACES, type BirthPlace } from './birth-places';

export interface Pillar {
  gan: string;
  ji: string;
  ganElement: Ohaeng;
  jiElement: Ohaeng;
}

export interface SajuResult {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  hour: Pillar | null;
  ilgan: string;
  ohaeng: Record<Ohaeng, number>;
  /** 양력으로 환산한 생일 */
  solar: YMD;
  /** 서머타임·출생지 보정 후의 시각. 보정이 없었으면 undefined */
  adjustedTime?: string;
  /** 태어난 시를 모르는데 절기가 바뀌는 날에 태어나 월주가 달라질 수 있는 경우 */
  isTermDay?: boolean;
}

/** midnight: 자정에 날짜가 바뀜(야자시·조자시 구분), zi: 밤 11시(자시)에 날짜가 바뀜(정자시) */
export type ZiRule = 'midnight' | 'zi';

export interface SajuInput {
  year: number;
  month: number;
  day: number;
  hour: number | null;
  isLunar: boolean;
  isLeapMonth?: boolean;
  /** 분까지 알면 정확한 시각으로 보고 서머타임·출생지를 보정한다. 없으면 hour를 시진으로만 쓴다. */
  minute?: number | null;
  place?: BirthPlace | null;
  ziRule?: ZiRule;
}

export function toSolarDate(
  year: number,
  month: number,
  day: number,
  isLunar: boolean,
  isLeapMonth = false
): YMD {
  if (!isLunar) {
    if (day > new Date(Date.UTC(year, month, 0)).getUTCDate()) {
      throw new Error(`존재하지 않는 양력 날짜: ${year}-${month}-${day}`);
    }
    return { year, month, day };
  }
  const solar = lunarToSolar(year, month, day, isLeapMonth);
  if (!solar) throw new Error(`존재하지 않는 음력 날짜: ${year}-${month}-${day}`);
  return solar;
}

function makePillar(ganIdx: number, jiIdx: number): Pillar {
  const gan = GAN[ganIdx];
  const ji = JI[jiIdx];
  return { gan, ji, ganElement: GAN_OHAENG[gan], jiElement: JI_OHAENG[ji] };
}

/** 60갑자의 순서로 기둥을 만든다. 범위를 벗어나면 돌아서 센다. */
export function indexToPillar(index: number): Pillar {
  const i = ((index % 60) + 60) % 60;
  return makePillar(i % 10, i % 12);
}

/** instantMs는 태어난 순간. 입춘 전이면 지난해의 연주다. */
export function getYearPillar(year: number, instantMs: number): Pillar {
  const targetYear = instantMs < getIpchunMs(year) ? year - 1 : year;
  return indexToPillar(targetYear - 4);
}

export function getMonthPillar(yearGan: string, instantMs: number): Pillar {
  const monthJiIndex = getPreviousTerm(instantMs).jiIndex;
  const inGanStart = OHODUN[ganIndex(yearGan) % 5]; // 인월 시작 月干 인덱스
  const monthOffset = (monthJiIndex - 2 + 12) % 12; // 인월로부터 오프셋
  return makePillar((inGanStart + monthOffset) % 10, monthJiIndex);
}

const DAY_REF_MS = Date.UTC(1900, 0, 31); // 1900-01-31 UTC 자정
const DAY_REF_INDEX = 40; // 甲辰 = 60갑자 인덱스 40

export function getDayPillar(y: number, m: number, d: number): Pillar {
  const inputMs = Date.UTC(y, m - 1, d);
  const daysDiff = Math.round((inputMs - DAY_REF_MS) / 86400000);
  return indexToPillar(daysDiff + DAY_REF_INDEX);
}

function hourToJiIndex(hour: number): number {
  if (hour === 23) return 0;
  return Math.floor((hour + 1) / 2);
}

export function getHourPillar(hour: number, dayGan: string): Pillar {
  const hourJiIndex = hourToJiIndex(hour);
  // 야자시(23시)는 일주는 당일이지만, 시간(時干)은 다음 날 일간을 기준으로 세운다.
  const dayGanIndex = ganIndex(dayGan) + (hour === 23 ? 1 : 0);
  const hourGanStart = OJADUN[dayGanIndex % 5];
  return makePillar((hourGanStart + hourJiIndex) % 10, hourJiIndex);
}

export function calcOhaeng(pillars: (Pillar | null)[]): Record<Ohaeng, number> {
  const result: Record<Ohaeng, number> = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };

  for (const pillar of pillars) {
    if (!pillar) continue;

    result[pillar.ganElement] += 1.0; // 천간
    result[pillar.jiElement] += 1.0; // 지지 표면

    const jjg = JIJANGGAN[pillar.ji];
    result[GAN_OHAENG[jjg[0]]] += 0.5; // 여기
    if (jjg.length === 3) result[GAN_OHAENG[jjg[1]]] += 0.5; // 중기
    result[GAN_OHAENG[jjg.at(-1)!]] += 1.0; // 정기
  }

  return result;
}

interface ResolvedBirth {
  solar: YMD;
  /** 절기 비교에 쓰는 실제 출생 순간 */
  instantMs: number;
  /** 일주를 세우는 날짜 (보정과 자시 기준이 반영됨) */
  pillarDate: YMD;
  hour: number | null;
  adjustedTime?: string;
}

const DAY_MS = 86400000;

/** 시진만 아는 경우 그 시진의 가운데 시각 */
function sijinMidpoint(hour: number): [hour: number, minute: number] {
  return hour === 0 || hour === 23 ? [hour, 30] : [hour % 2 === 1 ? hour + 1 : hour, 0];
}

export function resolveBirth(input: SajuInput): ResolvedBirth {
  const solar = toSolarDate(
    input.year,
    input.month,
    input.day,
    input.isLunar,
    input.isLeapMonth ?? false
  );
  if (input.hour === null) {
    return { solar, instantMs: seoulToUtcMs(solar, 12, 0), pillarDate: solar, hour: null };
  }

  const hasExactTime = input.minute !== null && input.minute !== undefined;
  const [clockHour, clockMinute] = hasExactTime
    ? [input.hour, input.minute!]
    : sijinMidpoint(input.hour);
  const instantMs = seoulToUtcMs(solar, clockHour, clockMinute);
  const clockMs = Date.UTC(solar.year, solar.month - 1, solar.day, input.hour, clockMinute);

  let localMs = clockMs;
  if (hasExactTime) {
    localMs = input.place
      ? instantMs + BIRTH_PLACES[input.place] * 4 * 60000
      : clockMs - getSeoulDstMinutes(instantMs) * 60000;
    localMs = Math.round(localMs / 60000) * 60000;
  }

  let hour = new Date(localMs).getUTCHours();
  let pillarMs = localMs;
  if (input.ziRule === 'zi' && hour === 23) {
    hour = 0;
    pillarMs += DAY_MS;
  }

  return {
    solar,
    instantMs,
    pillarDate: utcMsToYmd(pillarMs),
    hour,
    adjustedTime: localMs === clockMs ? undefined : new Date(localMs).toISOString().slice(11, 16),
  };
}

function isTermDay(solar: YMD): boolean {
  const start = seoulToUtcMs(solar, 0, 0);
  return getSolarTerms(solar.year).some((t) => t.utcMs >= start && t.utcMs < start + DAY_MS);
}

export function calculateSaju(input: SajuInput): SajuResult {
  const { solar, instantMs, pillarDate, hour, adjustedTime } = resolveBirth(input);

  const yearPillar = getYearPillar(solar.year, instantMs);
  const monthPillar = getMonthPillar(yearPillar.gan, instantMs);
  const dayPillar = getDayPillar(pillarDate.year, pillarDate.month, pillarDate.day);
  const hourPillar = hour !== null ? getHourPillar(hour, dayPillar.gan) : null;

  return {
    year: yearPillar,
    month: monthPillar,
    day: dayPillar,
    hour: hourPillar,
    ilgan: dayPillar.gan,
    ohaeng: calcOhaeng([yearPillar, monthPillar, dayPillar, hourPillar]),
    solar,
    adjustedTime,
    isTermDay: hour === null && isTermDay(solar),
  };
}

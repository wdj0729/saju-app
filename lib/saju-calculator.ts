import {
  GAN,
  JI,
  GAN_OHAENG,
  JI_OHAENG,
  JIJANGGAN,
  OHODUN,
  OJADUN,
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
  solar?: YMD;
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

export function indexToPillar(index: number): Pillar {
  const i = ((index % 60) + 60) % 60;
  const gan = GAN[i % 10];
  const ji = JI[i % 12];
  return { gan, ji, ganElement: GAN_OHAENG[gan], jiElement: JI_OHAENG[ji] };
}

/** instantMs를 생략하면 그날 정오(한국 시각)를 기준으로 절기를 판정한다. */
export function getYearPillar(
  y: number,
  m: number,
  d: number,
  instantMs: number = seoulToUtcMs({ year: y, month: m, day: d }, 12, 0)
): Pillar {
  const targetYear = instantMs < getIpchunMs(y) ? y - 1 : y;
  return indexToPillar(targetYear - 4);
}

export function getMonthPillar(
  y: number,
  m: number,
  d: number,
  yearGan: string,
  instantMs: number = seoulToUtcMs({ year: y, month: m, day: d }, 12, 0)
): Pillar {
  const monthJiIndex = getPreviousTerm(instantMs).jiIndex;
  const yearGanIndex = GAN.indexOf(yearGan as (typeof GAN)[number]);
  const inGanStart = OHODUN[yearGanIndex % 5]; // 인월 시작 月干 인덱스
  const monthOffset = (monthJiIndex - 2 + 12) % 12; // 인월로부터 오프셋
  const monthGanIndex = (inGanStart + monthOffset) % 10;

  const gan = GAN[monthGanIndex];
  const ji = JI[monthJiIndex];
  return { gan, ji, ganElement: GAN_OHAENG[gan], jiElement: JI_OHAENG[ji] };
}

const DAY_REF_MS = Date.UTC(1900, 0, 31); // 1900-01-31 UTC 자정
const DAY_REF_INDEX = 40; // 甲辰 = 60갑자 인덱스 40

export function getDayPillar(y: number, m: number, d: number): Pillar {
  const inputMs = Date.UTC(y, m - 1, d);
  const daysDiff = Math.round((inputMs - DAY_REF_MS) / 86400000);
  const index = (((daysDiff + DAY_REF_INDEX) % 60) + 60) % 60;
  return indexToPillar(index);
}

function hourToJiIndex(hour: number): number {
  if (hour === 23) return 0;
  return Math.floor((hour + 1) / 2);
}

export function getHourPillar(hour: number, dayGan: string): Pillar {
  const jiIndex = hourToJiIndex(hour);
  // 야자시(23시)는 일주는 당일이지만, 시간(時干)은 다음 날 일간을 기준으로 세운다.
  const dayGanIndex = GAN.indexOf(dayGan as (typeof GAN)[number]) + (hour === 23 ? 1 : 0);
  const hourGanStart = OJADUN[dayGanIndex % 5];
  const hourGanIndex = (hourGanStart + jiIndex) % 10;

  const gan = GAN[hourGanIndex];
  const ji = JI[jiIndex];
  return { gan, ji, ganElement: GAN_OHAENG[gan], jiElement: JI_OHAENG[ji] };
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

  const yearPillar = getYearPillar(solar.year, solar.month, solar.day, instantMs);
  const monthPillar = getMonthPillar(solar.year, solar.month, solar.day, yearPillar.gan, instantMs);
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

import { calculateSaju, type SajuInput, type SajuResult } from './saju-calculator';
import { isBirthPlace } from './birth-places';
import { getKstDate } from './kst';

export type Gender = 'M' | 'F';

export interface Person {
  birth: SajuInput;
  gender: Gender;
  saju: SajuResult;
}

function isIntBetween(v: unknown, min: number, max: number): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
}

/** 외부에서 들어온 생년월일시(API 요청, 공유 링크)를 검증하고 필요한 필드만 골라낸다. */
export function parseBirth(v: unknown): SajuInput | null {
  if (typeof v !== 'object' || v === null) return null;
  const r = v as Record<string, unknown>;
  if (
    !isIntBetween(r.year, 1900, getKstDate().year) ||
    !isIntBetween(r.month, 1, 12) ||
    !isIntBetween(r.day, 1, 31) ||
    typeof r.isLunar !== 'boolean'
  ) {
    return null;
  }
  const hour = r.hour ?? null;
  const minute = r.minute ?? null;
  const place = r.place ?? null;
  if (hour !== null && !isIntBetween(hour, 0, 23)) return null;
  if (minute !== null && !isIntBetween(minute, 0, 59)) return null;
  if (place !== null && !isBirthPlace(place)) return null;

  return {
    year: r.year,
    month: r.month,
    day: r.day,
    hour,
    isLunar: r.isLunar,
    isLeapMonth: r.isLunar && r.isLeapMonth === true,
    minute: hour === null ? null : minute,
    place,
    ziRule: r.ziRule === 'zi' ? 'zi' : 'midnight',
  };
}

export function isGender(v: unknown): v is Gender {
  return v === 'M' || v === 'F';
}

/** AI 요청의 사람 정보. 사주는 클라이언트 값을 믿지 않고 여기서 다시 계산한다. */
export function parsePerson(v: unknown): Person | null {
  if (typeof v !== 'object' || v === null) return null;
  const { birth: rawBirth, gender } = v as Record<string, unknown>;
  const birth = parseBirth(rawBirth);
  if (!birth || !isGender(gender)) return null;
  try {
    return { birth, gender, saju: calculateSaju(birth) };
  } catch {
    return null; // 존재하지 않는 날짜
  }
}

/** 사주 결과를 바꾸는 입력만 모은 짧은 문자열. 브라우저 캐시 키에 쓴다. */
export function makeBirthKey(birth: SajuInput, gender?: Gender): string {
  const time =
    birth.hour === null
      ? 'x'
      : `${birth.hour}${birth.minute === null || birth.minute === undefined ? '' : `:${birth.minute}`}`;
  return [
    `${birth.year}-${birth.month}-${birth.day}-${time}`,
    birth.isLunar ? (birth.isLeapMonth ? 'LL' : 'L') : 'S',
    birth.place ?? '',
    birth.ziRule === 'zi' ? 'zi' : '',
    gender ?? '',
  ]
    .filter(Boolean)
    .join('-');
}

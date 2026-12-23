import type { SajuInput } from './saju-calculator';
import type { Gender } from './birth';
import type { SajuSessionInput } from './session';
import { getLunarMonthDays, hasLeapMonth } from './korean-lunar';

/** 입력이 끝난 폼의 값. 세션·프로필에 저장되는 입력과 같은 모양을 쓴다. */
export type BirthFormValue = SajuSessionInput;

export type TimeMode = 'unknown' | 'sijin' | 'exact';

/**
 * 입력 중인 폼의 값. 기본값을 미리 채우면 잘못된 정보로 분석하고도 모르고 지나치기 쉬워,
 * 고르지 않은 칸은 null로 둔다.
 */
export interface BirthDraft extends Omit<BirthFormValue, 'year' | 'month' | 'day' | 'gender'> {
  year: number | null;
  month: number | null;
  day: number | null;
  gender: Gender | null;
  /** 시각을 아직 고르지 않았을 때 펼쳐 둔 입력 방식 */
  timeMode?: TimeMode;
}

export function emptyBirthForm(): BirthDraft {
  return {
    name: '',
    year: null,
    month: null,
    day: null,
    hour: null,
    minute: null,
    isLunar: false,
    isLeapMonth: false,
    place: null,
    ziRule: 'midnight',
    gender: null,
  };
}

export function getMaxDay({ year, month, isLunar, isLeapMonth }: BirthDraft): number {
  if (month === null) return isLunar ? 30 : 31;
  // 년도를 모르면 2월 29일도 입력할 수 있게 윤년으로 본다.
  if (!isLunar) return new Date(year ?? 2000, month, 0).getDate();
  if (year === null) return 30;
  return getLunarMonthDays(year, month, isLeapMonth && hasLeapMonth(year, month));
}

/** 다른 칸을 바꾸면서 맞지 않게 된 값(없는 윤달, 넘치는 날짜)을 정리한다. */
export function normalizeBirthForm(value: BirthDraft): BirthDraft {
  const isLeapMonth =
    value.isLunar &&
    value.isLeapMonth === true &&
    value.year !== null &&
    value.month !== null &&
    hasLeapMonth(value.year, value.month);
  const next = { ...value, isLeapMonth };
  return { ...next, day: value.day === null ? null : Math.min(value.day, getMaxDay(next)) };
}

/** 분석에 필요한 칸이 모두 채워졌는지 확인한다. 빠진 것이 있으면 안내 문구를 돌려준다. */
export function validateBirthForm(
  draft: BirthDraft
): { value: BirthFormValue; error?: undefined } | { value?: undefined; error: string } {
  const { timeMode, year, month, day, gender, ...rest } = draft;
  if (gender === null) return { error: '성별을 선택해주세요.' };
  if (year === null || month === null || day === null) {
    return { error: '생년월일을 모두 입력해주세요.' };
  }
  if (rest.hour === null && timeMode === 'exact') {
    return { error: '태어난 시각을 입력해주세요. 모르면 ‘모름’을 선택하면 돼요.' };
  }
  if (rest.hour === null && timeMode === 'sijin') {
    return { error: '태어난 시간대를 골라주세요. 모르면 ‘모름’을 선택하면 돼요.' };
  }
  return { value: { ...rest, year, month, day, gender } };
}

/** 저장된 프로필이나 지난 입력을 폼에 채울 값으로 바꾼다. */
export function profileToBirthForm(saved: SajuSessionInput): BirthFormValue {
  return {
    name: saved.name,
    year: saved.year,
    month: saved.month,
    day: saved.day,
    hour: saved.hour,
    minute: saved.minute ?? null,
    isLunar: saved.isLunar,
    isLeapMonth: saved.isLeapMonth ?? false,
    place: saved.place ?? null,
    ziRule: saved.ziRule ?? 'midnight',
    gender: saved.gender,
  };
}

/** 이름·성별을 뺀 사주 계산용 입력. AI 요청에도 이것만 보낸다. */
export function toSajuInput(value: SajuInput): SajuInput {
  const { year, month, day, hour, minute, isLunar, isLeapMonth, place, ziRule } = value;
  return { year, month, day, hour, minute, isLunar, isLeapMonth, place, ziRule };
}

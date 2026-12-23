import type { SajuInput } from './saju-calculator';
import type { Profile } from './profiles';
import type { SajuSessionInput } from './session';
import { getLunarMonthDays, hasLeapMonth } from './korean-lunar';

/** 입력 폼의 값. 세션·프로필에 저장되는 입력과 같은 모양을 쓴다. */
export type BirthFormValue = SajuSessionInput;

export function emptyBirthForm(): BirthFormValue {
  return {
    name: '',
    year: new Date().getFullYear() - 30,
    month: 1,
    day: 1,
    hour: null,
    minute: null,
    isLunar: false,
    isLeapMonth: false,
    place: null,
    ziRule: 'midnight',
    gender: 'M',
  };
}

export function getMaxDay({ year, month, isLunar, isLeapMonth }: BirthFormValue): number {
  if (!isLunar) return new Date(year, month, 0).getDate();
  return getLunarMonthDays(year, month, isLeapMonth && hasLeapMonth(year, month));
}

/** 다른 칸을 바꾸면서 맞지 않게 된 값(없는 윤달, 넘치는 날짜)을 정리한다. */
export function normalizeBirthForm(value: BirthFormValue): BirthFormValue {
  const isLeapMonth =
    value.isLunar && value.isLeapMonth === true && hasLeapMonth(value.year, value.month);
  const next = { ...value, isLeapMonth };
  return { ...next, day: Math.min(value.day, getMaxDay(next)) };
}

export function profileToBirthForm(profile: Profile): BirthFormValue {
  return {
    name: profile.name,
    year: profile.year,
    month: profile.month,
    day: profile.day,
    hour: profile.hour,
    minute: profile.minute ?? null,
    isLunar: profile.isLunar,
    isLeapMonth: profile.isLeapMonth ?? false,
    place: profile.place ?? null,
    ziRule: profile.ziRule ?? 'midnight',
    gender: profile.gender,
  };
}

/** 이름·성별을 뺀 사주 계산용 입력. AI 요청에도 이것만 보낸다. */
export function toSajuInput(value: SajuInput): SajuInput {
  const { year, month, day, hour, minute, isLunar, isLeapMonth, place, ziRule } = value;
  return { year, month, day, hour, minute, isLunar, isLeapMonth, place, ziRule };
}

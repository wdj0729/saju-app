import { SIJIN } from './constants';
import { calcMadeAge } from './daewoon';
import type { YMD } from './kst';
import type { SajuInput } from './saju-calculator';
import type { SajuSessionInput } from './session';

const pad = (n: number) => String(n).padStart(2, '0');

/** 1990.03.10 */
export function formatDate({ year, month, day }: YMD): string {
  return [year, pad(month), pad(day)].join('.');
}

export function formatCalendar({ isLunar, isLeapMonth }: SajuInput): string {
  if (!isLunar) return '양력';
  return isLeapMonth ? '음력 윤달' : '음력';
}

function formatTime({ hour, minute, place }: SajuInput): string {
  if (hour === null) return '시간 모름';
  if (minute !== null && minute !== undefined) {
    return [`${pad(hour)}:${pad(minute)}`, place].filter(Boolean).join(' ');
  }
  // 사시 (09:00 ~ 11:00) → 사시(09~11시)
  const label = SIJIN.find((s) => s.value === hour)?.label;
  return label ? label.replace(/ \((\d+):00 ~ (\d+):00\)/, '($1~$2시)') : `${hour}시`;
}

type BirthInfo = SajuInput & Pick<SajuSessionInput, 'gender'>;

/** 생년월일, 시각, 성별, 나이. 예전 결과에는 양력으로 환산한 생일이 없다. */
export function getBirthParts(input: BirthInfo, solar: YMD | undefined): string[] {
  const birthday = input.isLunar ? solar : input;
  // 괄호 안에서는 줄이 바뀌지 않게 한다.
  const converted = input.isLunar && solar ? ` (양력\u00a0${formatDate(solar)})` : '';
  return [
    `${formatDate(input)} ${formatCalendar(input)}${converted}`,
    formatTime(input),
    input.gender === 'F' ? '여' : '남',
    ...(birthday ? [`만 ${calcMadeAge(birthday.year, birthday.month, birthday.day)}세`] : []),
  ];
}

/** 1990.03.10 양력 · 사시(09~11시) · 여 · 만 36세 */
export function formatBirth(input: BirthInfo, solar: YMD | undefined): string {
  return getBirthParts(input, solar).join(' · ');
}

import { formatBirth, getBirthParts } from '../birth-label';
import { toSolarDate } from '../saju-calculator';
import type { SajuSessionInput } from '../session';

const input: SajuSessionInput = {
  name: '홍길동',
  gender: 'F',
  year: 1990,
  month: 3,
  day: 10,
  hour: 9,
  isLunar: false,
};
const format = (patch: Partial<SajuSessionInput> = {}) => {
  const value = { ...input, ...patch };
  const { year, month, day, isLunar, isLeapMonth } = value;
  return formatBirth(value, toSolarDate(year, month, day, isLunar, isLeapMonth));
};

beforeEach(() => jest.useFakeTimers({ now: new Date('2026-12-23T03:00:00Z') }));
afterEach(() => jest.useRealTimers());

it('시간대만 알면 시진 이름과 범위를 보여준다', () => {
  expect(format()).toBe('1990.03.10 양력 · 사시(09~11시) · 여 · 만 36세');
  expect(format({ hour: 23 })).toContain('야자시(23~24시)');
});

it('정확한 시각을 알면 시각과 고른 지역을 보여준다', () => {
  expect(format({ hour: 9, minute: 5, place: '서울', gender: 'M' })).toBe(
    '1990.03.10 양력 · 09:05 서울 · 남 · 만 36세'
  );
  expect(format({ hour: 0, minute: 0 })).toContain('· 00:00 ·');
});

it('시간대만 고르면 계산에 쓰지 않는 지역은 보여주지 않는다', () => {
  expect(format({ minute: null, place: '서울' })).not.toContain('서울');
});

it('태어난 시를 모르면 모른다고 적는다', () => {
  expect(format({ hour: null })).toContain('· 시간 모름 ·');
});

it('음력 생일은 양력 날짜를 함께 보여준다', () => {
  expect(format({ month: 2, day: 14, isLunar: true })).toBe(
    '1990.02.14 음력 (양력\u00a01990.03.10) · 사시(09~11시) · 여 · 만 36세'
  );
  expect(format({ month: 5, day: 1, isLunar: true, isLeapMonth: true })).toContain('음력 윤달');
});

it('좁은 곳에서 항목 단위로 줄을 바꿀 수 있게 나눠 준다', () => {
  expect(getBirthParts(input, undefined)).toEqual([
    '1990.03.10 양력',
    '사시(09~11시)',
    '여',
    '만 36세',
  ]);
});

it('양력 날짜가 없는 예전 결과도 보여준다', () => {
  expect(formatBirth({ ...input, month: 2, day: 14, isLunar: true }, undefined)).toBe(
    '1990.02.14 음력 · 사시(09~11시) · 여'
  );
  expect(formatBirth(input, undefined)).toContain('만 36세');
});

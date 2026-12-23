import { calculateSaju, type SajuInput } from '../saju-calculator';
import { calculateDaewoon } from '../daewoon';
import { getKstDate, getSeoulOffsetMinutes } from '../kst';
import { getLunarMonthDays, hasLeapMonth, lunarToSolar } from '../korean-lunar';

function ganji(input: Partial<SajuInput> & { year: number; month: number; day: number }) {
  const r = calculateSaju({ hour: null, isLunar: false, ...input });
  const text = (p: { gan: string; ji: string } | null) => (p ? p.gan + p.ji : null);
  return { year: text(r.year), month: text(r.month), day: text(r.day), hour: text(r.hour), r };
}

describe('절기 시각 (2024년 입춘: 2월 4일 17:27 KST)', () => {
  it('입춘 직전에 태어나면 전년도 연주와 축월', () => {
    const p = ganji({ year: 2024, month: 2, day: 4, hour: 17, minute: 0 });
    expect([p.year, p.month]).toEqual(['癸卯', '乙丑']);
  });

  it('입춘 직후에 태어나면 새해 연주와 인월', () => {
    const p = ganji({ year: 2024, month: 2, day: 4, hour: 18, minute: 0 });
    expect([p.year, p.month]).toEqual(['甲辰', '丙寅']);
  });

  it('한국 시각으로 자정을 넘긴 절기(2024년 대설 12월 7일 00:17)는 7일부터 자월', () => {
    expect(ganji({ year: 2024, month: 12, day: 6, hour: 23, minute: 50 }).month).toBe('乙亥');
    expect(ganji({ year: 2024, month: 12, day: 7, hour: 0, minute: 30 }).month).toBe('丙子');
  });

  it('시간을 모르고 절기 당일에 태어났으면 알려준다', () => {
    expect(ganji({ year: 2024, month: 2, day: 4 }).r.isTermDay).toBe(true);
    expect(ganji({ year: 2024, month: 2, day: 5 }).r.isTermDay).toBe(false);
    expect(ganji({ year: 2024, month: 2, day: 4, hour: 9 }).r.isTermDay).toBe(false);
  });
});

describe('자시 기준 (2000-01-01은 戊午일)', () => {
  const night = { year: 2000, month: 1, day: 1, hour: 23, minute: 30 };

  it('기본값(야자시): 일주는 당일, 시간은 다음 날 일간 기준', () => {
    const p = ganji(night);
    expect([p.day, p.hour]).toEqual(['戊午', '甲子']);
  });

  it('정자시: 밤 11시부터 다음 날 일주', () => {
    const p = ganji({ ...night, ziRule: 'zi' });
    expect([p.day, p.hour]).toEqual(['己未', '甲子']);
  });

  it('조자시(0시대)는 당일 일간 기준', () => {
    const p = ganji({ ...night, hour: 0 });
    expect([p.day, p.hour]).toEqual(['戊午', '壬子']);
  });
});

describe('서머타임과 출생지 보정', () => {
  it('한국의 과거 표준시와 서머타임을 안다', () => {
    expect(getSeoulOffsetMinutes(Date.UTC(2000, 0, 1))).toBe(540);
    expect(getSeoulOffsetMinutes(Date.UTC(1988, 6, 1))).toBe(600);
    expect(getSeoulOffsetMinutes(Date.UTC(1958, 0, 1))).toBe(510);
  });

  it('1988년 여름 09:30은 서머타임을 빼 08:30 진시', () => {
    const p = ganji({ year: 1988, month: 7, day: 1, hour: 9, minute: 30 });
    expect(p.r.adjustedTime).toBe('08:30');
    expect(p.r.hour!.ji).toBe('辰');
  });

  it('서울 출생은 약 32분을 뺀다', () => {
    const base = { year: 2000, month: 1, day: 1, hour: 9, minute: 20 };
    expect(ganji(base).r.hour!.ji).toBe('巳');
    const seoul = ganji({ ...base, place: '서울' });
    expect(seoul.r.adjustedTime).toBe('08:48');
    expect(seoul.r.hour!.ji).toBe('辰');
  });

  it('보정으로 자정 전이 되면 일주도 전날', () => {
    const p = ganji({ year: 2000, month: 1, day: 2, hour: 0, minute: 10, place: '서울' });
    expect([p.day, p.hour]).toEqual(['戊午', '甲子']);
  });

  it('시진만 고른 경우에는 보정하지 않는다', () => {
    const p = ganji({ year: 1988, month: 7, day: 1, hour: 9, place: '서울' });
    expect(p.r.adjustedTime).toBeUndefined();
    expect(p.r.hour!.ji).toBe('巳');
  });
});

describe('한국 음력', () => {
  it('중국과 윤달이 다른 해에도 한국 달력을 따른다', () => {
    expect(hasLeapMonth(2017, 5)).toBe(true);
    expect(hasLeapMonth(2017, 6)).toBe(false);
    expect(lunarToSolar(2017, 5, 1, true)).toEqual({ year: 2017, month: 6, day: 24 });
    expect(lunarToSolar(2017, 6, 1)).toEqual({ year: 2017, month: 7, day: 23 });
  });

  it('큰달·작은달 날짜 수', () => {
    expect(getLunarMonthDays(2024, 1)).toBe(29);
    expect(lunarToSolar(2024, 1, 30)).toBeNull();
  });

  it('평달과 윤달은 다른 사주', () => {
    const base = { year: 2017, month: 5, day: 10, isLunar: true };
    expect(ganji(base).day).not.toBe(ganji({ ...base, isLeapMonth: true }).day);
  });
});

describe('대운수', () => {
  it('절기 직후에 태어난 역행 대운은 1 (이전 절기까지 거슬러 가지 않음)', () => {
    const input = { year: 2024, month: 2, day: 4, hour: 20, minute: 0, isLunar: false };
    const saju = calculateSaju(input);
    const { direction, daewoonSu } = calculateDaewoon(input, 'F', saju.year, saju.month);
    expect([direction, daewoonSu]).toEqual(['역행', 1]);
  });
});

describe('한국 날짜', () => {
  it('서버가 UTC여도 한국 날짜를 쓴다', () => {
    expect(getKstDate(new Date('2026-01-01T15:30:00Z'))).toEqual({ year: 2026, month: 1, day: 2 });
  });
});

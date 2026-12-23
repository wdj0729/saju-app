import { getCurrentLuck, getMonthLucks, getYearLuck } from '@/lib/luck-flow';
import { calculateSaju } from '@/lib/saju-calculator';

// 甲戌 일주
const saju = calculateSaju({ year: 1990, month: 3, day: 10, hour: 9, isLunar: false });
const name = ({ pillar }: { pillar: { gan: string; ji: string } }) => pillar.gan + pillar.ji;

describe('getYearLuck', () => {
  it('그해의 간지를 일간·일지와 견주어 읽는다', () => {
    const luck = getYearLuck(saju, 2026);
    expect(name(luck)).toBe('丙午');
    expect(luck.sipsin).toBe('식신');
    expect(luck.relation).toBe('삼합');
    expect(luck.summary).toMatch(/해예요/);
    expect(luck.summary).toMatch(/추진력이 붙어요/);
  });
});

describe('getMonthLucks', () => {
  it('입춘이 있는 달부터 이듬해 소한이 있는 달까지 열두 달을 돌려준다', () => {
    const months = getMonthLucks(saju, 2026);
    expect(months.map(name).join(' ')).toBe(
      '庚寅 辛卯 壬辰 癸巳 甲午 乙未 丙申 丁酉 戊戌 己亥 庚子 辛丑'
    );
    expect(months[0].start).toEqual({ year: 2026, month: 2, day: 4 });
    expect(months[11].start).toEqual({ year: 2027, month: 1, day: 5 });
    expect(months[0].summary).toMatch(/달이에요/);
  });

  it('달이 바뀌는 날짜는 한국 시각으로 센다', () => {
    // 2023년 소한은 중국 시각 1월 5일 23시대, 한국 시각 1월 6일 0시대
    expect(getMonthLucks(saju, 2022)[11].start).toEqual({ year: 2023, month: 1, day: 6 });
  });

  it('갓 태어난 아이의 마지막 대운까지 계산할 수 있다', () => {
    expect(getMonthLucks(saju, 2126)).toHaveLength(12);
  });
});

describe('getCurrentLuck', () => {
  it.each([
    ['2026-12-23T12:00:00+09:00', 2026, 10],
    ['2027-01-20T12:00:00+09:00', 2026, 11],
    ['2027-02-10T12:00:00+09:00', 2027, 0],
    ['2026-02-04T04:00:00+09:00', 2025, 11],
  ])('%s은 %i년의 %i번째 달이다', (now, year, monthIndex) => {
    expect(getCurrentLuck(Date.parse(now))).toEqual({ year, monthIndex });
  });
});

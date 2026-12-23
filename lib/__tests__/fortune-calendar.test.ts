import { getFortuneCalendar } from '../fortune-calendar';
import { calculateSaju } from '../saju-calculator';

const saju = calculateSaju({ year: 1990, month: 3, day: 10, hour: 9, isLunar: false });
const days = getFortuneCalendar(saju, { year: 2026, month: 12, day: 23 });

describe('30일 운세 캘린더', () => {
  it('오늘부터 30일을 해를 넘겨서도 이어서 보여준다', () => {
    expect(days).toHaveLength(30);
    expect(days[0]).toMatchObject({ date: { year: 2026, month: 12, day: 23 }, weekday: 3 });
    expect(days[9]).toMatchObject({ date: { year: 2027, month: 1, day: 1 }, weekday: 5 });
    expect(days[29].date).toEqual({ year: 2027, month: 1, day: 21 });
  });

  it('첫날의 점수와 할 일은 오늘 운세와 같다', () => {
    expect(days[0].guide).toMatchObject({ score: 65, todo: ['약속 시간 지키기'] });
  });

  it('가장 좋은 날 3일을 고르고, 점수가 같으면 빠른 날을 고른다', () => {
    const best = days.filter((d) => d.isBest);
    expect(best).toHaveLength(3);
    const lowest = Math.min(...best.map((d) => d.guide.score));
    const lastBest = days.lastIndexOf(best.filter((d) => d.guide.score === lowest).at(-1)!);
    days.forEach((d, i) => {
      if (d.isBest) return;
      expect(d.guide.score).toBeLessThanOrEqual(lowest);
      if (d.guide.score === lowest) expect(i).toBeGreaterThan(lastBest);
    });
  });
});

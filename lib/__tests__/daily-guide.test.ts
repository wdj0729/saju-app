import { getDailyGuide } from '../daily-guide';
import { calculateSaju } from '../saju-calculator';

// 甲戌 일주, 용신 목
const saju = calculateSaju({ year: 1990, month: 3, day: 10, hour: 9, isLunar: false });

describe('오늘의 점수와 할 일', () => {
  it('마찰이 있는 날은 피할 일에 그 이유가 더해진다', () => {
    // 辛未일: 정관(+8), 일지 戌과 형(-8), 용신 아님 → 65
    const guide = getDailyGuide(saju, { year: 2026, month: 12, day: 23 });
    expect(guide.score).toBe(65);
    expect(guide.todo).toEqual(['약속 시간 지키기']);
    expect(guide.avoid).toEqual(['절차 건너뛰기', '확인 없이 넘기기']);
  });

  it('도움이 되는 기운이 들어오고 합이 되는 날은 점수가 높고 할 일이 늘어난다', () => {
    // 甲寅일: 비견(+3), 일지 戌과 삼합(+10), 용신 목(+8) → 86
    const guide = getDailyGuide(saju, { year: 2027, month: 2, day: 4 });
    expect(guide.score).toBe(86);
    expect(guide.todo).toEqual(['스스로 정하고 바로 시작하기', '여럿이 힘 모으기']);
    expect(guide.avoid).toEqual(['고집으로 맞서기']);
  });
});

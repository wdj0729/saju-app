import { calculateDaewoon } from '../daewoon';
import { calculateSaju } from '../saju-calculator';
import { analyzeStructure } from '../saju-structure';
import { getSajuSummary } from '../saju-summary';

// 甲戌 일주, 용신 목
const input = { year: 1990, month: 3, day: 10, hour: 9, isLunar: false };
const saju = calculateSaju(input);
const summarize = (age: number) =>
  getSajuSummary(
    saju,
    analyzeStructure(saju),
    calculateDaewoon(input, 'F', saju.year, saju.month, age),
    age
  );

describe('세 줄 요약', () => {
  it('타고난 모습, 지금의 10년, 도움이 되는 것을 한 줄씩 알려준다', () => {
    const { me, now, help } = summarize(36);
    expect(me).toContain('큰 나무');
    // 연도로 쓰면 생일 전에는 작년에 끝난 기간이 '지금'으로 보일 수 있어 나이로 쓴다.
    expect(now).toContain('31~40세는 경쟁·독립의 10년');
    expect(now).not.toMatch(/\d{4}/);
    expect(help).toContain('나무의 기운');
  });

  it('첫 대운이 시작되기 전이면 그 사실을 알려준다', () => {
    expect(summarize(0).now).toContain('첫 번째 10년');
  });

  it('한자나 명리학 용어를 쓰지 않는다', () => {
    for (const line of Object.values(summarize(36))) {
      expect(line).not.toMatch(/[\u4e00-\u9fff]|일간|용신|대운|십성/);
    }
  });
});

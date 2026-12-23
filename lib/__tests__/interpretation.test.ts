import { calculateSaju } from '../saju-calculator';
import { getBranchRelation, getStemRelation } from '../branch-relations';
import { getGanSipsin, getJiSipsin } from '../sipsin';
import { analyzeStructure } from '../saju-structure';
import { getPeriodFortune } from '../period-fortune';
import { GAN, JI } from '../saju-data';

describe('십성', () => {
  it('甲일간 기준 10천간', () => {
    expect(GAN.map((g) => getGanSipsin('甲', g))).toEqual([
      '비견',
      '겁재',
      '식신',
      '상관',
      '편재',
      '정재',
      '편관',
      '정관',
      '편인',
      '정인',
    ]);
  });

  it('지지는 정기로 판단 (甲일간의 子는 정인, 午는 상관)', () => {
    expect(getJiSipsin('甲', '子')).toBe('정인');
    expect(getJiSipsin('甲', '午')).toBe('상관');
  });
});

describe('합충', () => {
  it('대표 관계', () => {
    expect(getBranchRelation('子', '丑')).toBe('육합');
    expect(getBranchRelation('子', '午')).toBe('충');
    expect(getBranchRelation('申', '子')).toBe('삼합');
    expect(getBranchRelation('子', '卯')).toBe('형');
    expect(getBranchRelation('子', '未')).toBe('원진');
    expect(getBranchRelation('子', '寅')).toBeNull();
    expect(getStemRelation('甲', '己')).toBe('천간합');
    expect(getStemRelation('庚', '甲')).toBe('천간충');
  });

  it('순서를 바꿔도 같다', () => {
    for (const a of JI) {
      for (const b of JI) expect(getBranchRelation(a, b)).toBe(getBranchRelation(b, a));
    }
  });
});

describe('사주 구조', () => {
  it('목이 가득한 甲일간은 신강이고, 돕는 기운을 용신으로 삼지 않는다', () => {
    const wood = { gan: '甲', ji: '寅', ganElement: '목', jiElement: '목' } as const;
    const result = analyzeStructure({
      year: wood,
      month: wood,
      day: wood,
      hour: wood,
      ilgan: '甲',
      ohaeng: { 목: 12, 화: 2, 토: 2, 금: 0, 수: 0 },
    });
    expect(result.strength).toBe('신강');
    expect(result.supportRatio).toBe(100);
    expect(['목', '수']).not.toContain(result.yongsin);
    expect(result.gyeokguk).toBe('건록격');
  });
});

describe('기간별 운세', () => {
  const saju = calculateSaju({ year: 1990, month: 5, day: 15, hour: 10, isLunar: false });

  it('이달·올해 운세가 실제로 시기에 따라 바뀐다', () => {
    const at = (year: number, month: number) => ({ year, month, day: 20 });
    expect(getPeriodFortune(saju, '이달', at(2026, 5)).summary).not.toBe(
      getPeriodFortune(saju, '이달', at(2026, 6)).summary
    );
    expect(getPeriodFortune(saju, '올해', at(2026, 5)).summary).not.toBe(
      getPeriodFortune(saju, '올해', at(2027, 5)).summary
    );
  });
});

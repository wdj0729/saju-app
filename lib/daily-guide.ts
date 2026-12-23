import type { BranchRelation } from './branch-relations';
import type { YMD } from './kst';
import { getPeriodFortune } from './period-fortune';
import type { SajuResult } from './saju-calculator';
import { analyzeStructure } from './saju-structure';
import type { Sipsin } from './sipsin';

export interface DailyGuide {
  /** 48~95점. 재미로 보는 값이라 아주 낮은 점수는 나오지 않게 한다. */
  score: number;
  todo: string[];
  avoid: string[];
}

const BASE_SCORE = 65;
const YONGSIN_BONUS = 8;

const SIPSIN_GUIDE: Record<Sipsin, { delta: number; todo: string; avoid: string }> = {
  비견: { delta: 3, todo: '스스로 정하고 바로 시작하기', avoid: '고집으로 맞서기' },
  겁재: { delta: -4, todo: '어제의 내 기록 넘어서기', avoid: '충동구매와 돈 빌려주기' },
  식신: { delta: 10, todo: '좋아하는 일에 시간 쓰기', avoid: '과식하기' },
  상관: { delta: 0, todo: '떠오른 생각 적어두기', avoid: '욱해서 바로 받아치기' },
  편재: { delta: 6, todo: '새로운 사람과 장소 만나기', avoid: '확실하지 않은 투자' },
  정재: { delta: 10, todo: '미뤄둔 정리 끝내기', avoid: '계획 없는 지출' },
  편관: { delta: -5, todo: '어려운 일 하나 먼저 끝내기', avoid: '부탁을 다 떠안기' },
  정관: { delta: 8, todo: '약속 시간 지키기', avoid: '절차 건너뛰기' },
  편인: { delta: 0, todo: '혼자 생각할 시간 갖기', avoid: '솔깃한 제안 바로 받기' },
  정인: { delta: 10, todo: '모르는 것 물어보기', avoid: '조언 흘려듣기' },
};

const RELATION_GUIDE: Record<BranchRelation, { delta: number; todo?: string; avoid?: string }> = {
  육합: { delta: 12, todo: '마음 맞는 사람에게 연락하기' },
  삼합: { delta: 10, todo: '여럿이 힘 모으기' },
  충: { delta: -12, avoid: '일정 빡빡하게 잡기' },
  형: { delta: -8, avoid: '확인 없이 넘기기' },
  원진: { delta: -6, avoid: '혼자 짐작하고 서운해하기' },
  해: { delta: -5, avoid: '남의 말 옮기기' },
};

/** 오늘의 일진을 일간(십성)·일지(합충)·용신과 견주어 점수와 할 일, 피할 일을 정한다. */
export function getDailyGuide(saju: SajuResult, today: YMD): DailyGuide {
  const { pillar, sipsin, relation } = getPeriodFortune(saju, '오늘', today);
  const base = SIPSIN_GUIDE[sipsin];
  const extra = relation ? RELATION_GUIDE[relation] : null;
  const bonus = pillar.ganElement === analyzeStructure(saju).yongsin ? YONGSIN_BONUS : 0;
  return {
    score: BASE_SCORE + base.delta + (extra?.delta ?? 0) + bonus,
    todo: extra?.todo ? [base.todo, extra.todo] : [base.todo],
    avoid: extra?.avoid ? [base.avoid, extra.avoid] : [base.avoid],
  };
}

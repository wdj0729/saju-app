import { getBranchRelation, type BranchRelation } from './branch-relations';
import { getKstDate, type YMD } from './kst';
import { readPillar, RELATION_TEXT } from './period-fortune';
import { getMonthPillar, indexToPillar, type Pillar, type SajuResult } from './saju-calculator';
import { getGanSipsin, type Sipsin } from './sipsin';
import { getIpchunMs, getSolarTerms } from './solar-terms';

export interface Luck {
  pillar: Pillar;
  sipsin: Sipsin;
  relation: BranchRelation | null;
  summary: string;
}

export interface MonthLuck extends Luck {
  /** 절기가 바뀌어 이 달이 시작되는 날(한국 날짜) */
  start: YMD;
}

const YEAR_TEXT: Record<Sipsin, string> = {
  비견: '내 힘으로 서는 해예요. 남의 속도보다 내가 정한 순서를 지키면 자신감이 쌓여요.',
  겁재: '경쟁이 자극이 되는 해예요. 돈과 약속은 분명히 해 두고 내 실력에 집중해 보세요.',
  식신: '재능이 자연스럽게 드러나는 해예요. 좋아하는 일을 꾸준히 하면 결과가 따라와요.',
  상관: '표현하고 싶은 마음이 커지는 해예요. 새로운 시도는 좋지만 말은 한 번 더 고르세요.',
  편재: '활동 범위가 넓어지는 해예요. 기회가 많은 만큼 돈이 드나드는 것도 잘 살펴보세요.',
  정재: '성실함이 쌓여 결실이 되는 해예요. 저축이나 자격처럼 오래 남는 일에 힘을 써 보세요.',
  편관: '책임이 무거워지는 해예요. 무리한 일은 나누고, 맡은 일을 해내면 크게 성장해요.',
  정관: '자리와 역할이 분명해지는 해예요. 규칙을 지키고 꾸준히 하면 인정받기 쉬워요.',
  편인: '생각이 깊어지는 해예요. 관심 가는 분야를 파고들면 나만의 무기가 생겨요.',
  정인: '배움과 도움이 들어오는 해예요. 공부를 시작하거나 믿을 만한 사람에게 물어보세요.',
};

/** 입춘부터 이듬해 입춘 전까지를 한 해로 본 그해의 흐름(세운) */
export function getYearLuck(saju: SajuResult, year: number): Luck {
  const pillar = indexToPillar(year - 4);
  const sipsin = getGanSipsin(saju.ilgan, pillar.gan);
  const relation = getBranchRelation(saju.day.ji, pillar.ji);
  const summary = relation
    ? `${YEAR_TEXT[sipsin]} ${RELATION_TEXT[relation].summary}`
    : YEAR_TEXT[sipsin];
  return { pillar, sipsin, relation, summary };
}

/** 그해 입춘부터 이듬해 소한까지, 열두 달이 시작되는 시각 */
function getMonthStarts(year: number): number[] {
  return [...getSolarTerms(year).slice(1), getSolarTerms(year + 1)[0]].map((term) => term.utcMs);
}

/** 그해에 속한 열두 달의 흐름(월운) */
export function getMonthLucks(saju: SajuResult, year: number): MonthLuck[] {
  const yearGan = indexToPillar(year - 4).gan;
  return getMonthStarts(year).map((startMs) => {
    const start = getKstDate(new Date(startMs));
    const pillar = getMonthPillar(start.year, start.month, start.day, yearGan, startMs);
    return { start, pillar, ...readPillar(saju, pillar, '이달') };
  });
}

/** 지금이 속한 해와, 그해 입춘부터 센 달의 순서(0~11) */
export function getCurrentLuck(nowMs: number): { year: number; monthIndex: number } {
  const calendarYear = getKstDate(new Date(nowMs)).year;
  const year = nowMs < getIpchunMs(calendarYear) ? calendarYear - 1 : calendarYear;
  return { year, monthIndex: getMonthStarts(year).filter((ms) => ms <= nowMs).length - 1 };
}

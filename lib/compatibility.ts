import type { SajuResult } from './saju-calculator';
import { GAN_OHAENG, type Ohaeng } from './saju-data';
import { getOhaengRelationKey } from './ohaeng-relations';
import { getBranchRelation, getStemRelation, type BranchRelation } from './branch-relations';
import type { SajuInput } from './saju-calculator';
import { createSessionStore } from './session-store';

export interface CompatibilityFactor {
  label: string;
  detail: string;
  /** 기준점 60점에서 더하거나 뺀 점수 */
  delta: number;
}

export interface CompatibilityResult {
  score: number;
  grade: '최상' | '상' | '중' | '하';
  gradeLabel: string;
  summary: string;
  ohaengA: Record<Ohaeng, number>;
  ohaengB: Record<Ohaeng, number>;
  dominant: { a: Ohaeng; b: Ohaeng };
  factors?: CompatibilityFactor[];
}

export interface CompatibilityPerson {
  name: string;
  gender: 'M' | 'F';
  result: SajuResult;
  input?: SajuInput;
}

export interface CompatibilitySession {
  personA: CompatibilityPerson;
  personB: CompatibilityPerson;
  compatibility: CompatibilityResult;
}

const OHAENG_LIST: Ohaeng[] = ['목', '화', '토', '금', '수'];

const SANGSAENG = new Set(['목-화', '화-토', '토-금', '금-수', '수-목']);
const SANGGEUK = new Set(['목-토', '토-수', '수-화', '화-금', '금-목']);

function isSangsaeng(x: Ohaeng, y: Ohaeng): boolean {
  return SANGSAENG.has(`${x}-${y}`);
}

function isSanggeuk(x: Ohaeng, y: Ohaeng): boolean {
  return SANGGEUK.has(`${x}-${y}`);
}

function getDominant(ohaeng: Record<Ohaeng, number>): Ohaeng {
  return OHAENG_LIST.reduce((max, key) => (ohaeng[key] > ohaeng[max] ? key : max));
}

const GRADE_INFO: Record<'최상' | '상' | '중' | '하', { label: string; summary: string }> = {
  최상: {
    label: '천생연분',
    summary:
      '타고난 기운이 서로를 끌어당기고 채워주는 관계예요. 함께할수록 각자의 장점이 빛나며 서로에게 큰 힘이 돼요. 고마움을 자주 표현하면 좋은 인연이 더 오래가요.',
  },
  상: {
    label: '좋은 인연',
    summary:
      '두 사람 사이에 상생의 기운이 강해요. 서로의 부족함을 채워주며 함께 성장할 수 있는 좋은 궁합이에요. 작은 노력으로 더욱 깊은 관계를 만들어갈 수 있어요.',
  },
  중: {
    label: '보통 궁합',
    summary:
      '상생과 상극이 균형을 이루는 관계예요. 서로 이해하고 배려하는 노력이 필요하지만 그 과정에서 함께 성장할 수 있어요. 대화와 소통으로 좋은 관계를 만들어갈 수 있어요.',
  },
  하: {
    label: '주의 필요',
    summary:
      '두 사람은 기운이 부딪히는 부분이 있어요. 서로의 차이를 인정하고 이해하는 노력이 특히 중요해요. 서로를 존중하는 마음을 바탕으로 관계를 만들어가면 극복할 수 있어요.',
  },
};

function isCompatibilitySession(v: unknown): v is CompatibilitySession {
  if (typeof v !== 'object' || v === null) return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.personA === 'object' &&
    r.personA !== null &&
    typeof r.personB === 'object' &&
    r.personB !== null &&
    typeof r.compatibility === 'object' &&
    r.compatibility !== null
  );
}

const compatStore = createSessionStore('compatibility-session', isCompatibilitySession);

export const saveCompatSession = compatStore.save;
export const loadCompatSession = compatStore.load;

const BASE_SCORE = 60;

/** 일간(나를 뜻하는 글자)끼리의 관계: 성격과 끌림 */
function scoreStems(a: string, b: string): CompatibilityFactor {
  const label = '성격과 끌림';
  const special = getStemRelation(a, b);
  if (special === '천간합') {
    return { label, delta: 15, detail: '서로 자연스럽게 끌리고 부족한 면을 채워주는 짝이에요.' };
  }
  if (special === '천간충') {
    return { label, delta: -8, detail: '생각하는 방식이 정반대라 부딪히기도, 배우기도 해요.' };
  }
  switch (getOhaengRelationKey(GAN_OHAENG[a], GAN_OHAENG[b])) {
    case 'same':
      return { label, delta: 2, detail: '비슷한 기질이라 말이 잘 통하지만 고집도 닮았어요.' };
    case 'gen_me':
    case 'i_gen':
      return { label, delta: 9, detail: '한쪽이 다른 한쪽을 자연스럽게 북돋아 주는 사이예요.' };
    default:
      return { label, delta: -5, detail: '주도권을 두고 긴장이 생길 수 있어 배려가 필요해요.' };
  }
}

const DAY_BRANCH_SCORE: Record<BranchRelation, { delta: number; detail: string }> = {
  육합: { delta: 15, detail: '함께 있으면 편안하고 생활의 호흡이 잘 맞아요.' },
  삼합: { delta: 12, detail: '같은 목표를 향해 힘을 모으기 좋은 사이예요.' },
  충: { delta: -13, detail: '생활 습관이 많이 달라 서로 맞춰가는 시간이 필요해요.' },
  형: { delta: -8, detail: '가까울수록 사소한 일로 예민해질 수 있어요.' },
  원진: { delta: -9, detail: '이유 없이 서운할 때가 있어 대화를 자주 하는 게 좋아요.' },
  해: { delta: -6, detail: '작은 오해가 쌓이지 않게 바로바로 푸는 게 좋아요.' },
};

/** 일지(배우자 자리)끼리의 관계: 생활 궁합 */
function scoreDayBranches(a: string, b: string): CompatibilityFactor {
  const label = '생활 궁합';
  const relation = getBranchRelation(a, b);
  if (relation) return { label, ...DAY_BRANCH_SCORE[relation] };
  if (a === b) return { label, delta: 4, detail: '생활 방식이 닮아 금세 익숙해지는 사이예요.' };
  return { label, delta: 0, detail: '특별히 부딪히는 부분 없이 무난하게 맞춰갈 수 있어요.' };
}

/** 연지(띠)끼리의 관계: 첫인상과 집안 분위기 */
function scoreYearBranches(a: string, b: string): CompatibilityFactor {
  const label = '띠 궁합';
  const relation = getBranchRelation(a, b);
  if (relation === '육합' || relation === '삼합') {
    return { label, delta: 6, detail: '첫인상부터 편하고 주변에서도 잘 어울린다고 느껴요.' };
  }
  if (relation === '충') {
    return { label, delta: -5, detail: '자라온 분위기가 달라 처음엔 낯설 수 있어요.' };
  }
  if (relation) {
    return { label, delta: -3, detail: '처음에는 조금 어색해도 알아갈수록 나아져요.' };
  }
  return { label, delta: 0, detail: '띠로는 좋고 나쁨이 크게 갈리지 않아요.' };
}

/** 전체 오행 분포가 서로를 살리는지(상생), 누르는지(상극) */
function scoreOhaeng(
  ohaengA: Record<Ohaeng, number>,
  ohaengB: Record<Ohaeng, number>
): CompatibilityFactor {
  let raw = 0;
  let totalWeight = 0;
  for (const x of OHAENG_LIST) {
    for (const y of OHAENG_LIST) {
      const w = ohaengA[x] * ohaengB[y];
      if (isSangsaeng(x, y) || isSangsaeng(y, x)) raw += w;
      if (isSanggeuk(x, y) || isSanggeuk(y, x)) raw -= w;
      totalWeight += w;
    }
  }
  const ratio = totalWeight > 0 ? raw / totalWeight : 0;
  const delta = Math.round(Math.min(20, Math.max(-20, ratio * 80))) || 0;
  const detail =
    delta >= 4
      ? '두 사람의 기운이 서로를 살려주는 흐름이에요.'
      : delta <= -4
        ? '강한 기운끼리 맞서는 면이 있어 속도 조절이 필요해요.'
        : '기운의 균형이 치우치지 않고 고른 편이에요.';
  return { label: '기운의 균형', delta, detail };
}

export function calcCompatibility(a: SajuResult, b: SajuResult): CompatibilityResult {
  const ohaengA = a.ohaeng;
  const ohaengB = b.ohaeng;

  const factors = [
    scoreStems(a.ilgan, b.ilgan),
    scoreDayBranches(a.day.ji, b.day.ji),
    scoreYearBranches(a.year.ji, b.year.ji),
    scoreOhaeng(ohaengA, ohaengB),
  ];
  const total = factors.reduce((sum, f) => sum + f.delta, BASE_SCORE);
  const score = Math.min(100, Math.max(0, total));

  const grade: '최상' | '상' | '중' | '하' =
    score >= 85 ? '최상' : score >= 70 ? '상' : score >= 50 ? '중' : '하';

  const { label: gradeLabel, summary } = GRADE_INFO[grade];

  return {
    score,
    grade,
    gradeLabel,
    summary,
    ohaengA,
    ohaengB,
    dominant: {
      a: getDominant(ohaengA),
      b: getDominant(ohaengB),
    },
    factors,
  };
}

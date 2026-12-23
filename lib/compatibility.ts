import type { SajuResult } from './saju-calculator';
import { GAN_OHAENG, type Ohaeng } from './saju-data';
import { getOhaengRelationKey } from './ohaeng-relations';
import { getBranchRelation, getStemRelation, type BranchRelation } from './branch-relations';
import type { SajuInput } from './saju-calculator';
import { createSessionStore } from './session-store';

export type CompatRelation = 'lover' | 'friend' | 'coworker';

export const COMPAT_RELATIONS: Record<
  CompatRelation,
  { label: string; title: string; emoji: string; symbol: string }
> = {
  lover: { label: '연인·부부', title: '연인 궁합', emoji: '💞', symbol: '♡' },
  friend: { label: '친구', title: '친구 궁합', emoji: '🤝', symbol: '·' },
  coworker: { label: '동료', title: '동료 궁합', emoji: '💼', symbol: '·' },
};

export function isCompatRelation(v: unknown): v is CompatRelation {
  return typeof v === 'string' && Object.hasOwn(COMPAT_RELATIONS, v);
}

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
  /** 관계를 고르기 전에 저장된 결과에는 없으며, 연인으로 본다. */
  relation?: CompatRelation;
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

type Grade = CompatibilityResult['grade'];
type GradeInfo = Record<Grade, { label: string; summary: string }>;

const LOVER_GRADE: GradeInfo = {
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

const GRADE_INFO: Record<CompatRelation, GradeInfo> = {
  lover: LOVER_GRADE,
  friend: {
    최상: {
      label: '평생 친구',
      summary:
        '함께 있으면 편하고 서로에게 힘이 되는 사이예요. 오래 못 봐도 금세 어제 본 것처럼 이야기할 수 있어요. 고마운 마음을 가끔 말로 전하면 우정이 더 깊어져요.',
    },
    상: {
      label: '든든한 친구',
      summary:
        '서로의 부족한 점을 자연스럽게 채워주는 사이예요. 새로운 일을 같이 해보면 더 가까워져요. 약속을 먼저 잡아보세요.',
    },
    중: {
      label: '무난한 친구',
      summary:
        '맞는 점과 다른 점이 골고루 있는 사이예요. 다른 점을 재미로 받아들이면 오래 갈 수 있어요. 서로 편한 만남의 횟수를 찾아보세요.',
    },
    하: {
      label: '다름을 배우는 친구',
      summary:
        '생각과 속도가 달라 가끔 부딪힐 수 있어요. 적당한 거리를 지키면 오히려 배울 점이 많은 사이예요. 서운한 일은 쌓아두지 말고 가볍게 말해보세요.',
    },
  },
  coworker: {
    최상: {
      label: '환상의 팀',
      summary:
        '손발이 잘 맞아 함께할수록 성과가 커지는 사이예요. 중요한 일을 같이 맡아보세요. 잘한 일을 서로 알아봐 주면 팀워크가 오래가요.',
    },
    상: {
      label: '믿을 만한 동료',
      summary:
        '서로의 빈틈을 채워주며 함께 성장하는 사이예요. 잘하는 일을 기준으로 역할을 나누면 일이 더 빨라져요.',
    },
    중: {
      label: '맞춰가는 동료',
      summary:
        '잘 맞는 부분과 조율할 부분이 함께 있는 사이예요. 일을 시작하기 전에 목표와 마감을 먼저 맞추면 훨씬 수월해요.',
    },
    하: {
      label: '조율이 필요한 동료',
      summary:
        '일하는 방식이 달라 오해가 생기기 쉬워요. 역할과 책임을 글로 정해두면 부딪힐 일이 줄어요. 다른 시각을 가진 검토자로 삼아보세요.',
    },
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

const STEM_TEXT: Record<CompatRelation, { label: string; hap: string }> = {
  lover: {
    label: '성격과 끌림',
    hap: '서로 자연스럽게 끌리고 부족한 면을 채워주는 짝이에요.',
  },
  friend: { label: '성격과 대화', hap: '말이 잘 통하고 서로 부족한 면을 채워주는 사이예요.' },
  coworker: { label: '생각하는 방식', hap: '생각이 잘 통하고 서로의 빈틈을 채워주는 사이예요.' },
};

/** 일간(나를 뜻하는 글자)끼리의 관계 */
function scoreStems(a: string, b: string, relation: CompatRelation): CompatibilityFactor {
  const { label, hap } = STEM_TEXT[relation];
  const special = getStemRelation(a, b);
  if (special === '천간합') {
    return { label, delta: 15, detail: hap };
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

const COWORKER_BRANCH_TEXT: Record<BranchRelation, string> = {
  육합: '일하는 속도와 호흡이 잘 맞아요.',
  삼합: '같은 목표를 향해 힘을 모으기 좋은 사이예요.',
  충: '일하는 방식이 많이 달라 순서와 기준을 먼저 맞추는 게 좋아요.',
  형: '바쁠수록 사소한 일로 예민해질 수 있어요.',
  원진: '이유 없이 불편할 때가 있어 진행 상황을 자주 나누는 게 좋아요.',
  해: '작은 오해가 쌓이지 않게 바로바로 확인하는 게 좋아요.',
};

/** 일지(가까운 관계를 보는 자리)끼리의 관계: 함께 지내거나 일할 때의 호흡 */
function scoreDayBranches(a: string, b: string, relation: CompatRelation): CompatibilityFactor {
  const isWork = relation === 'coworker';
  const label = { lover: '생활 궁합', friend: '함께 있을 때', coworker: '일하는 호흡' }[relation];
  const branch = getBranchRelation(a, b);
  if (branch) {
    const { delta, detail } = DAY_BRANCH_SCORE[branch];
    return { label, delta, detail: isWork ? COWORKER_BRANCH_TEXT[branch] : detail };
  }
  if (a === b) {
    const detail = isWork
      ? '일하는 방식이 닮아 금세 손발이 맞는 사이예요.'
      : '생활 방식이 닮아 금세 익숙해지는 사이예요.';
    return { label, delta: 4, detail };
  }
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

/** 점수는 관계와 상관없이 같고, 설명만 관계에 맞게 바뀐다. */
export function calcCompatibility(
  a: SajuResult,
  b: SajuResult,
  relation: CompatRelation = 'lover'
): CompatibilityResult {
  const factors = [
    scoreStems(a.ilgan, b.ilgan, relation),
    scoreDayBranches(a.day.ji, b.day.ji, relation),
    scoreYearBranches(a.year.ji, b.year.ji),
    scoreOhaeng(a.ohaeng, b.ohaeng),
  ];
  const total = factors.reduce((sum, f) => sum + f.delta, BASE_SCORE);
  const score = Math.min(100, Math.max(0, total));

  const grade: Grade = score >= 85 ? '최상' : score >= 70 ? '상' : score >= 50 ? '중' : '하';

  const { label: gradeLabel, summary } = GRADE_INFO[relation][grade];

  return {
    score,
    grade,
    gradeLabel,
    summary,
    factors,
  };
}

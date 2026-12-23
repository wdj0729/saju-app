export type BranchRelation = '육합' | '삼합' | '충' | '형' | '원진' | '해';

function pairSet(pairs: string[]): Set<string> {
  return new Set(pairs.flatMap((p) => [p, p[1] + p[0]]));
}

const YUKHAP = pairSet(['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未']);
const CHUNG = pairSet(['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥']);
const HYEONG = pairSet(['寅巳', '巳申', '寅申', '丑戌', '戌未', '丑未', '子卯']);
const JAHYEONG = new Set(['辰辰', '午午', '酉酉', '亥亥']);
const WONJIN = pairSet(['子未', '丑午', '寅酉', '卯申', '辰亥', '巳戌']);
const HAE = pairSet(['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌']);
export const SAMHAP_GROUPS = ['寅午戌', '申子辰', '巳酉丑', '亥卯未'];

/** 두 지지의 관계를 영향이 큰 순서로 모두 돌려준다. */
export function getBranchRelations(a: string, b: string): BranchRelation[] {
  const pair = a + b;
  const result: BranchRelation[] = [];
  if (YUKHAP.has(pair)) result.push('육합');
  if (CHUNG.has(pair)) result.push('충');
  if (a !== b && SAMHAP_GROUPS.some((g) => g.includes(a) && g.includes(b))) result.push('삼합');
  if (HYEONG.has(pair) || JAHYEONG.has(pair)) result.push('형');
  if (WONJIN.has(pair)) result.push('원진');
  if (HAE.has(pair)) result.push('해');
  return result;
}

/** 두 지지의 관계. 여러 개가 겹치면 영향이 큰 하나만 고른다. */
export function getBranchRelation(a: string, b: string): BranchRelation | null {
  return getBranchRelations(a, b)[0] ?? null;
}

const GAN_HAP = pairSet(['甲己', '乙庚', '丙辛', '丁壬', '戊癸']);
const GAN_CHUNG = pairSet(['甲庚', '乙辛', '丙壬', '丁癸']);

export function getStemRelation(a: string, b: string): '천간합' | '천간충' | null {
  if (GAN_HAP.has(a + b)) return '천간합';
  if (GAN_CHUNG.has(a + b)) return '천간충';
  return null;
}

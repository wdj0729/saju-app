import { GAN, GAN_OHAENG, JIJANGGAN } from './saju-data';
import { getOhaengRelationKey, type RelationKey } from './ohaeng-relations';

export type Sipsin =
  | '비견'
  | '겁재'
  | '식신'
  | '상관'
  | '편재'
  | '정재'
  | '편관'
  | '정관'
  | '편인'
  | '정인';

/** 십성을 처음 보는 사람을 위한 뜻풀이 */
export const SIPSIN_MEANING: Record<Sipsin, string> = {
  비견: '나와 똑같은 기운이에요. 독립심, 자존심, 친구나 동료를 뜻해요.',
  겁재: '나와 비슷하지만 경쟁하는 기운이에요. 승부욕과 추진력을 뜻해요.',
  식신: '내가 편안하게 내보내는 기운이에요. 재능, 여유, 먹을 복을 뜻해요.',
  상관: '내가 톡톡 튀게 드러내는 기운이에요. 말재주, 창의력, 반항심을 뜻해요.',
  편재: '내가 크게 다루는 재물의 기운이에요. 사업 감각과 활동력을 뜻해요.',
  정재: '내가 꾸준히 모으는 재물의 기운이에요. 성실함과 알뜰함을 뜻해요.',
  편관: '나를 강하게 밀어붙이는 기운이에요. 책임감, 압박, 결단력을 뜻해요.',
  정관: '나를 바르게 이끄는 기운이에요. 규칙, 명예, 직장을 뜻해요.',
  편인: '나를 독특하게 채워주는 기운이에요. 직관, 눈치, 남다른 생각을 뜻해요.',
  정인: '나를 따뜻하게 채워주는 기운이에요. 배움, 도움, 보살핌을 뜻해요.',
};

// [음양이 같을 때, 다를 때]
const SIPSIN_BY_RELATION: Record<RelationKey, [Sipsin, Sipsin]> = {
  same: ['비견', '겁재'],
  i_gen: ['식신', '상관'],
  i_ctrl: ['편재', '정재'],
  ctrl_me: ['편관', '정관'],
  gen_me: ['편인', '정인'],
};

function isYang(gan: string): boolean {
  return GAN.indexOf(gan as (typeof GAN)[number]) % 2 === 0;
}

/** 일간 기준 천간의 십성 */
export function getGanSipsin(ilgan: string, gan: string): Sipsin {
  const relation = getOhaengRelationKey(GAN_OHAENG[ilgan], GAN_OHAENG[gan]);
  return SIPSIN_BY_RELATION[relation][isYang(ilgan) === isYang(gan) ? 0 : 1];
}

/** 일간 기준 지지의 십성 (지장간 정기 기준) */
export function getJiSipsin(ilgan: string, ji: string): Sipsin {
  return getGanSipsin(ilgan, JIJANGGAN[ji].at(-1)!);
}

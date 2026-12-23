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

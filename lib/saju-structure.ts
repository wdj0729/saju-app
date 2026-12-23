import type { SajuResult } from './saju-calculator';
import { GAN_OHAENG, JIJANGGAN, JI_OHAENG, type Ohaeng } from './saju-data';
import { OHAENG_CONTROLS, OHAENG_GENERATES } from './ohaeng-relations';
import { getMostLackingOhaeng } from './ohaeng-advice';
import { getGanSipsin } from './sipsin';

export type Strength = '신강' | '중화' | '신약';

export interface SajuStructure {
  strength: Strength;
  /** 나를 돕는 기운(비겁+인성)의 비율, 0~100 */
  supportRatio: number;
  yongsin: Ohaeng;
  yongsinReason: string;
  gyeokguk: string;
}

const ELEMENTS: Ohaeng[] = ['목', '화', '토', '금', '수'];
const SUMMER = new Set(['巳', '午', '未']);
const WINTER = new Set(['亥', '子', '丑']);

function findSource(map: Record<Ohaeng, Ohaeng>, target: Ohaeng): Ohaeng {
  return ELEMENTS.find((e) => map[e] === target)!;
}

/** 자리별 가중치(월지가 가장 큼)로 오행 세력을 더한다. 일간 자신은 제외. */
function weighElements(saju: SajuResult): Record<Ohaeng, number> {
  const weights: Record<Ohaeng, number> = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  weights[GAN_OHAENG[saju.year.gan]] += 8;
  weights[GAN_OHAENG[saju.month.gan]] += 12;
  weights[JI_OHAENG[saju.year.ji]] += 10;
  weights[JI_OHAENG[saju.month.ji]] += 30;
  weights[JI_OHAENG[saju.day.ji]] += 16;
  if (saju.hour) {
    weights[GAN_OHAENG[saju.hour.gan]] += 12;
    weights[JI_OHAENG[saju.hour.ji]] += 12;
  }
  return weights;
}

/** 월지 지장간 중 천간에 드러난 글자(정기 → 중기 → 여기 순), 없으면 정기로 격을 잡는다. */
function getGyeokguk(saju: SajuResult): string {
  const visible = [saju.month.gan, saju.year.gan, saju.hour?.gan];
  const hidden = [...JIJANGGAN[saju.month.ji]].reverse();
  const sipsin = getGanSipsin(saju.ilgan, hidden.find((g) => visible.includes(g)) ?? hidden[0]);
  if (sipsin === '비견') return '건록격';
  if (sipsin === '겁재') return '월겁격';
  return `${sipsin}격`;
}

/**
 * 억부(抑扶)를 기본으로, 균형 잡힌 사주는 조후(調候)로 용신을 추정하는 간이 판정.
 * 유파에 따라 결론이 다를 수 있어 화면에서도 '간이'로 안내한다.
 */
export function analyzeStructure(saju: SajuResult): SajuStructure {
  const me = GAN_OHAENG[saju.ilgan];
  const mother = findSource(OHAENG_GENERATES, me); // 인성
  const child = OHAENG_GENERATES[me]; // 식상
  const wealth = OHAENG_CONTROLS[me]; // 재성
  const officer = findSource(OHAENG_CONTROLS, me); // 관성

  const w = weighElements(saju);
  const total = ELEMENTS.reduce((sum, e) => sum + w[e], 0);
  const supportRatio = Math.round(((w[me] + w[mother]) / total) * 100);
  const strength: Strength = supportRatio >= 55 ? '신강' : supportRatio <= 35 ? '신약' : '중화';
  const gyeokguk = getGyeokguk(saju);

  let yongsin: Ohaeng;
  let yongsinReason: string;
  if (strength === '신강') {
    if (w[mother] > w[me]) {
      yongsin = wealth;
      yongsinReason = '받는 기운이 넘쳐서, 밖으로 나가 성과를 만드는 기운이 균형을 잡아줘요.';
    } else if (w[officer] >= w[child]) {
      yongsin = officer;
      yongsinReason = '내 기운이 강해서, 나를 다듬고 방향을 잡아주는 기운이 도움이 돼요.';
    } else {
      yongsin = child;
      yongsinReason = '내 기운이 강해서, 표현하고 풀어내는 기운이 도움이 돼요.';
    }
  } else if (strength === '신약') {
    if (w[wealth] > w[officer] && w[wealth] > w[child]) {
      yongsin = me;
      yongsinReason = '감당할 일이 많은 구조라, 함께 짐을 나눌 같은 편의 기운이 힘이 돼요.';
    } else {
      yongsin = mother;
      yongsinReason = '에너지를 많이 쓰는 구조라, 나를 채워주고 받쳐주는 기운이 힘이 돼요.';
    }
  } else if (SUMMER.has(saju.month.ji)) {
    yongsin = '수';
    yongsinReason = '균형은 좋지만 더운 계절에 태어나, 열기를 식혀주는 물의 기운이 도움이 돼요.';
  } else if (WINTER.has(saju.month.ji)) {
    yongsin = '화';
    yongsinReason = '균형은 좋지만 추운 계절에 태어나, 온기를 더하는 불의 기운이 도움이 돼요.';
  } else {
    yongsin = getMostLackingOhaeng(saju.ohaeng) ?? mother;
    yongsinReason = '전체 균형이 좋은 편이라, 가장 옅은 기운을 보태면 더 편안해져요.';
  }

  return { strength, supportRatio, yongsin, yongsinReason, gyeokguk };
}

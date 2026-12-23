import type { DaewoonResult } from './daewoon';
import { getDaewoonInterpretation } from './daewoon-text';
import { OHAENG_NAME } from './ganji-label';
import { getOhaengRelationKey, type RelationKey } from './ohaeng-relations';
import type { SajuResult } from './saju-calculator';
import { GAN_OHAENG, type Ohaeng } from './saju-data';
import { analyzeStructure } from './saju-structure';

export interface SajuSummary {
  me: string;
  now: string;
  help: string;
}

const ME_TEXT: Record<string, string> = {
  甲: '큰 나무처럼 곧고, 먼저 나서서 이끄는 사람이에요.',
  乙: '덩굴처럼 유연하고, 어디서든 잘 어울리는 사람이에요.',
  丙: '한낮의 해처럼 밝고, 숨김없이 표현하는 사람이에요.',
  丁: '촛불처럼 따뜻하고, 한 가지에 깊이 집중하는 사람이에요.',
  戊: '큰 산처럼 듬직하고, 쉽게 흔들리지 않는 사람이에요.',
  己: '기름진 밭처럼 꼼꼼하고, 사람과 일을 잘 키우는 사람이에요.',
  庚: '단단한 바위처럼 결단력 있고, 의리를 지키는 사람이에요.',
  辛: '잘 다듬은 보석처럼 섬세하고, 보는 눈이 높은 사람이에요.',
  壬: '넓은 바다처럼 생각이 크고, 변화에 잘 적응하는 사람이에요.',
  癸: '촉촉한 이슬비처럼 차분하고, 마음을 잘 읽는 사람이에요.',
};

const NOW_TIP: Record<RelationKey, string> = {
  same: '남과 비교하기보다 내 힘으로 서는 연습을 해 보세요.',
  gen_me: '배우고 도움받는 일에 시간을 써 보세요.',
  i_gen: '생각만 하던 것을 밖으로 꺼내 보세요.',
  ctrl_me: '맡은 일을 하나씩 해내면 크게 성장해요.',
  i_ctrl: '목표를 정하고 움직이면 성과로 이어져요.',
};

const HELP_TIP: Record<Ohaeng, string> = {
  목: '산책과 초록색을 가까이해 보세요.',
  화: '햇볕을 쬐고 사람들과 어울려 보세요.',
  토: '규칙적인 식사와 일기 쓰기를 해 보세요.',
  금: '주변을 정리하고 하루 계획을 지켜 보세요.',
  수: '물가를 걷거나 조용히 쉬는 시간을 가져 보세요.',
};

/** 결과 맨 위에 보여줄 세 줄 요약. 명리학 용어 없이 쓰고 AI는 부르지 않는다. */
export function getSajuSummary(
  saju: SajuResult,
  daewoon: DaewoonResult,
  currentAge: number,
  birthYear: number
): SajuSummary {
  const me = GAN_OHAENG[saju.ilgan];
  const { yongsin } = analyzeStructure(saju);
  const current = daewoon.pillars.find((p) => p.startAge <= currentAge && currentAge <= p.endAge);
  return {
    me: ME_TEXT[saju.ilgan],
    now: current
      ? `${birthYear + current.startAge}~${birthYear + current.endAge}년은 ${
          getDaewoonInterpretation(me, current.ganElement, current.jiElement).label
        }이에요. ${NOW_TIP[getOhaengRelationKey(me, current.ganElement)]}`
      : '아직 첫 번째 10년의 흐름이 시작되기 전이에요. 타고난 모습 그대로 자라는 때예요.',
    help: `${OHAENG_NAME[yongsin]}의 기운이 힘이 돼요. ${HELP_TIP[yongsin]}`,
  };
}

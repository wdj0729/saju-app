import type { Pillar, SajuResult } from './saju-calculator';
import { getDayPillar, getMonthPillar, getYearPillar } from './saju-calculator';
import type { YMD } from './kst';
import { getBranchRelation, type BranchRelation } from './branch-relations';
import { getGanSipsin, type Sipsin } from './sipsin';

export type FortunePeriodKey = '오늘' | '이달' | '올해';

export interface PeriodFortune {
  pillar: Pillar;
  sipsin: Sipsin;
  relation: BranchRelation | null;
  summary: string;
  details: { 흐름: string; 재물: string; 건강: string; 인간관계: string };
}

interface SipsinText {
  summary: Record<FortunePeriodKey, string>;
  flow: string;
  money: string;
  health: string;
  people: string;
}

const SIPSIN_TEXT: Record<Sipsin, SipsinText> = {
  비견: {
    summary: {
      오늘: '내 페이스가 살아나는 날이에요. 남의 속도에 맞추기보다 스스로 정한 순서대로 움직여 보세요.',
      이달: '독립심이 강해지는 달이에요. 혼자서도 해낼 수 있다는 자신감이 일을 앞으로 밀어줘요.',
      올해: '홀로서기의 기운이 강한 해예요. 내 이름을 걸고 하는 일에 힘이 실려요.',
    },
    flow: '주도권을 쥐면 술술 풀리고, 끌려가면 답답해져요. 작은 것이라도 직접 결정해 보세요.',
    money: '친구나 동료와 함께 쓰는 돈이 늘기 쉬워요. 나눌 몫과 지킬 몫을 미리 정해두세요.',
    health: '체력은 좋은 편이지만 무리하기 쉬워요. 운동은 평소의 80%만 해도 충분해요.',
    people: '비슷한 사람끼리 통하지만 고집이 맞부딪칠 수 있어요. 한 번은 먼저 양보해 보세요.',
  },
  겁재: {
    summary: {
      오늘: '승부욕이 올라오는 날이에요. 경쟁심을 좋은 자극으로만 쓰면 기대 이상의 힘이 나와요.',
      이달: '경쟁과 자극이 많은 달이에요. 비교보다 내 기록을 넘는 데 집중하면 얻는 게 많아요.',
      올해: '경쟁 속에서 단단해지는 해예요. 사람과 돈이 함께 움직이니 약속은 분명히 해두세요.',
    },
    flow: '속도는 빠른데 변수가 많아요. 중요한 결정은 하루 묵혔다가 내리는 편이 좋아요.',
    money: '충동구매나 빌려주는 돈을 조심하세요. 큰 지출은 한 번 더 확인하는 게 안전해요.',
    health: '긴장이 어깨와 목에 쌓이기 쉬워요. 틈틈이 스트레칭으로 풀어주세요.',
    people: '가까운 사이일수록 돈과 공로 이야기는 분명하게 해두는 편이 서로 편해요.',
  },
  식신: {
    summary: {
      오늘: '여유와 재미가 따라오는 날이에요. 즐기면서 하는 일에서 좋은 결과가 나와요.',
      이달: '꾸준히 만들어내는 힘이 좋은 달이에요. 손에 익은 일을 조금씩 쌓아가 보세요.',
      올해: '재능이 자연스럽게 드러나는 해예요. 좋아하는 일을 오래 붙들수록 결실이 커져요.',
    },
    flow: '서두르지 않아도 일이 제자리를 찾아가요. 아이디어가 떠오르면 바로 적어두세요.',
    money: '먹고 즐기는 지출이 늘 수 있지만, 솜씨와 기술로 버는 흐름도 함께 좋아져요.',
    health: '입맛이 도는 시기라 과식을 조심하세요. 가벼운 산책이 잘 맞아요.',
    people: '편안한 분위기 덕분에 사람이 모여요. 함께 밥 먹는 자리가 좋은 인연을 만들어요.',
  },
  상관: {
    summary: {
      오늘: '말과 감각이 빛나는 날이에요. 재치 있는 한마디가 분위기를 바꿀 수 있어요.',
      이달: '표현력이 살아나는 달이에요. 발표, 글, 콘텐츠처럼 드러내는 일에 힘을 실어보세요.',
      올해: '틀을 깨고 새로운 방식을 찾는 해예요. 창의적인 시도가 주목받아요.',
    },
    flow: '번뜩이는 생각이 많아요. 다만 규칙이나 절차를 건너뛰면 되돌아올 수 있어요.',
    money: '아이디어가 돈이 되는 흐름이에요. 기분 전환용 소비는 한도를 정해두세요.',
    health: '생각이 많아 잠이 얕아질 수 있어요. 자기 전에는 화면을 잠시 꺼두세요.',
    people: '솔직함이 매력이지만 날카롭게 들릴 수 있어요. 윗사람에게는 한 박자 쉬고 말하세요.',
  },
  편재: {
    summary: {
      오늘: '움직일수록 기회가 보이는 날이에요. 새로운 장소와 사람에게서 힌트를 얻어요.',
      이달: '활동 범위가 넓어지는 달이에요. 바쁘게 움직인 만큼 성과도 커져요.',
      올해: '큰 판을 보는 눈이 열리는 해예요. 기회가 많은 만큼 고르는 기준이 중요해요.',
    },
    flow: '여러 일이 한꺼번에 들어와요. 가장 중요한 한 가지를 먼저 끝내면 나머지도 풀려요.',
    money: '들어오는 돈도 나가는 돈도 큰 흐름이에요. 확실하지 않은 투자는 금액을 줄이세요.',
    health: '바깥 활동이 늘어 피로가 쌓이기 쉬워요. 쉬는 시간을 일정에 먼저 넣어두세요.',
    people: '사교운이 좋아 만남이 늘어요. 약속을 너무 많이 잡지만 않으면 돼요.',
  },
  정재: {
    summary: {
      오늘: '꼼꼼함이 보상받는 날이에요. 미뤄둔 정리와 계산을 끝내기 좋아요.',
      이달: '성실하게 쌓은 것이 눈에 보이는 달이에요. 계획대로 가는 것이 가장 빠른 길이에요.',
      올해: '생활의 기반이 단단해지는 해예요. 저축과 자산 정리에 힘을 쏟기 좋아요.',
    },
    flow: '무리한 도전보다 하던 일을 마무리하는 데 유리해요. 작은 완성이 자신감을 줘요.',
    money: '안정적인 수입과 저축에 좋은 흐름이에요. 고정 지출을 점검해 보세요.',
    health: '규칙적인 생활이 가장 좋은 약이에요. 식사와 수면 시간을 일정하게 지켜보세요.',
    people: '믿음직한 태도가 호감을 얻어요. 계산적으로 보이지 않게 마음도 함께 표현해 보세요.',
  },
  편관: {
    summary: {
      오늘: '긴장감이 도는 날이에요. 어려운 일일수록 정면으로 다루면 인정받을 수 있어요.',
      이달: '책임이 무거워지는 달이에요. 우선순위를 줄이면 압박이 실력으로 바뀌어요.',
      올해: '도전이 나를 키우는 해예요. 쉽지 않아도 지나고 나면 한 단계 올라서 있어요.',
    },
    flow: '예상 밖의 요청이 들어올 수 있어요. 다 떠안지 말고 할 수 있는 만큼만 약속하세요.',
    money: '갑작스러운 지출에 대비해 여윳돈을 남겨두세요. 보증이나 무리한 대출은 피하세요.',
    health: '스트레스가 몸으로 나타나기 쉬워요. 충분히 자고, 불편한 증상은 미루지 말고 살피세요.',
    people: '강한 사람과 부딪칠 수 있어요. 감정보다 사실로 이야기하면 관계가 지켜져요.',
  },
  정관: {
    summary: {
      오늘: '신뢰를 얻는 날이에요. 약속과 예의를 지키는 모습이 좋은 평가로 이어져요.',
      이달: '자리와 역할이 분명해지는 달이에요. 공식적인 일, 시험, 면접에 힘이 실려요.',
      올해: '명예와 책임이 함께 오는 해예요. 맡은 자리에서 인정받을 기회가 생겨요.',
    },
    flow: '정해진 절차를 따르면 막힘이 없어요. 지름길보다 정석이 빠른 때예요.',
    money: '큰 욕심보다 안정이 맞아요. 세금, 계약, 서류를 챙기면 새는 돈을 막을 수 있어요.',
    health: '몸가짐을 바르게 하면 컨디션도 좋아져요. 자세와 허리를 신경 써주세요.',
    people: '윗사람이나 조직의 도움을 받기 좋아요. 격식을 지키면 신뢰가 깊어져요.',
  },
  편인: {
    summary: {
      오늘: '직관이 예민해지는 날이에요. 혼자 깊이 생각하는 시간에서 답이 나와요.',
      이달: '남다른 분야에 마음이 가는 달이에요. 공부나 연구처럼 파고드는 일이 잘 맞아요.',
      올해: '생각의 방향이 바뀌는 해예요. 낯선 배움이 뜻밖의 길을 열어줘요.',
    },
    flow: '겉으로는 느려 보여도 속으로는 정리되는 때예요. 결론을 서두르지 마세요.',
    money: '새로운 수입보다 지출 습관을 돌아보기 좋아요. 귀가 솔깃한 제안은 꼭 확인하세요.',
    health: '생각이 많아 소화가 더딜 수 있어요. 따뜻한 음식과 가벼운 움직임이 도움이 돼요.',
    people: '혼자 있고 싶은 마음이 커져요. 연락이 뜸해지는 사람에게는 짧게라도 안부를 전하세요.',
  },
  정인: {
    summary: {
      오늘: '도움과 배움이 들어오는 날이에요. 모르는 것은 편하게 물어보면 길이 열려요.',
      이달: '든든한 지원을 받는 달이에요. 자격증, 공부, 문서와 관련된 일이 순조로워요.',
      올해: '나를 채우는 해예요. 배움과 귀인의 도움이 다음 몇 년의 밑거름이 돼요.',
    },
    flow: '받아들이는 만큼 성장해요. 조언을 들으면 시행착오가 줄어들어요.',
    money: '문서와 계약에 좋은 흐름이에요. 나를 키우는 배움에 쓰는 돈은 아깝지 않아요.',
    health: '회복력이 좋아지는 때예요. 푹 쉬는 것만으로도 컨디션이 돌아와요.',
    people: '어른이나 선배의 도움이 따라요. 고마움을 말로 표현하면 인연이 오래가요.',
  },
};

const RELATION_TEXT: Record<BranchRelation, { summary: string; people: string; health?: string }> =
  {
    육합: {
      summary: '마음이 잘 맞는 기운이 더해져 협력이 순조로워요.',
      people: '손발이 맞는 사람이 나타나니 함께하는 일을 늘려보세요.',
    },
    삼합: {
      summary: '여러 힘이 한 방향으로 모여 추진력이 붙어요.',
      people: '모임이나 팀에서 내 역할이 커져요.',
    },
    충: {
      summary: '변동의 기운이 있으니 일정에 여유를 두세요.',
      people: '가까운 사람과 의견이 엇갈릴 수 있으니 한 번 더 들어주세요.',
      health: '이동 중에는 서두르지 말고 안전을 먼저 챙기세요.',
    },
    형: {
      summary: '작은 마찰이 생기기 쉬우니 확인을 한 번 더 하세요.',
      people: '사소한 말이 오해가 될 수 있으니 부드럽게 표현해 보세요.',
    },
    원진: {
      summary: '괜히 예민해질 수 있으니 마음을 느긋하게 가지세요.',
      people: '이유 없이 서운해질 수 있어요. 혼자 짐작하지 말고 물어보세요.',
    },
    해: {
      summary: '사소한 방해가 있을 수 있으니 중요한 일부터 끝내세요.',
      people: '남의 말을 옮기는 일은 피하는 편이 좋아요.',
    },
  };

export function getPeriodPillar(period: FortunePeriodKey, today: YMD): Pillar {
  const { year, month, day } = today;
  if (period === '오늘') return getDayPillar(year, month, day);
  const yearPillar = getYearPillar(year, month, day);
  return period === '올해' ? yearPillar : getMonthPillar(year, month, day, yearPillar.gan);
}

/** 해당 기간의 간지를 일간(십성)·일지(합충)와 견주어 만든 기본 운세 */
export function getPeriodFortune(
  saju: SajuResult,
  period: FortunePeriodKey,
  today: YMD
): PeriodFortune {
  const pillar = getPeriodPillar(period, today);
  const sipsin = getGanSipsin(saju.ilgan, pillar.gan);
  const relation = getBranchRelation(saju.day.ji, pillar.ji);
  const text = SIPSIN_TEXT[sipsin];
  const extra = relation ? RELATION_TEXT[relation] : null;
  const join = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(' ');

  return {
    pillar,
    sipsin,
    relation,
    summary: join(text.summary[period], extra?.summary),
    details: {
      흐름: text.flow,
      재물: text.money,
      건강: join(text.health, extra?.health),
      인간관계: join(text.people, extra?.people),
    },
  };
}

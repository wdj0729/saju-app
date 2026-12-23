import type { MessageStreamParams } from '@anthropic-ai/sdk/resources/messages/messages';
import { AI_BASE_PARAMS } from './anthropic';
import type { Person } from './birth';
import { getBranchRelation, getStemRelation } from './branch-relations';
import { getFocusYear } from './constants';
import { calcMadeAge, calculateDaewoon } from './daewoon';
import type { YMD } from './kst';
import { getYearPillar, type Pillar, type SajuResult } from './saju-calculator';
import { analyzeStructure } from './saju-structure';
import { getSinsals } from './sinsal';
import { getGanSipsin, getJiSipsin } from './sipsin';

const ROLE = '당신은 30년 경력의 명리학 전문가입니다.';
const GROUNDING =
  '아래에 계산되어 있는 간지, 십성, 합충 관계를 그대로 사용하고 직접 다시 계산하지 마세요.';
const PLAIN_TONE =
  '말투 규칙: 친근하고 쉬운 해요체로 쓰세요. 명리학 전문 용어(일간, 십성, 대운, 용신 등)는 쓰지 마세요. 꼭 써야 할 경우 괄호 안에 쉬운 말로 풀어 쓰세요. 예: "목(나무 기운)". 사주를 전혀 모르는 사람도 바로 이해할 수 있어야 합니다.';
const SAFETY =
  '병명 진단, 투자 종목 추천, 사고나 죽음의 단정적 예언은 하지 마세요. 건강은 생활 습관 수준에서만 조언하세요.';

function ganji(p: Pillar): string {
  return `${p.gan}${p.ji}`;
}

function describePillar(label: string, pillar: Pillar, ilgan: string, isDay = false): string {
  const stem = isDay ? '일간(본인)' : getGanSipsin(ilgan, pillar.gan);
  return `- ${label}: ${ganji(pillar)} (천간 ${stem}, 지지 ${getJiSipsin(ilgan, pillar.ji)})`;
}

function describeSaju(saju: SajuResult): string[] {
  const { strength, yongsin, gyeokguk } = analyzeStructure(saju);
  const sinsals = getSinsals(saju);
  return [
    describePillar('연주', saju.year, saju.ilgan),
    describePillar('월주', saju.month, saju.ilgan),
    describePillar('일주', saju.day, saju.ilgan, true),
    saju.hour ? describePillar('시주', saju.hour, saju.ilgan) : '- 시주: 태어난 시간 모름',
    `- 오행 분포: ${Object.entries(saju.ohaeng)
      .map(([k, v]) => `${k} ${v.toFixed(1)}`)
      .join(' / ')}`,
    `- 기운의 세기: ${strength}, 도움이 되는 오행(간이 추정): ${yongsin}, 격: ${gyeokguk}`,
    `- 신살: ${sinsals.length > 0 ? sinsals.join(', ') : '없음'}`,
  ];
}

function describePerson({ saju, gender, birth }: Person, today: YMD): string[] {
  const solar = saju.solar!;
  const age = calcMadeAge(
    solar.year,
    solar.month,
    solar.day,
    new Date(today.year, today.month - 1, today.day)
  );
  const daewoon = calculateDaewoon(birth, gender, saju.year, saju.month, age).pillars.find(
    (p) => p.startAge <= age && age <= p.endAge
  );
  return [
    ...describeSaju(saju),
    `- 성별: ${gender === 'M' ? '남성' : '여성'}`,
    `- 출생 연도: ${solar.year}년, 만 ${age}세`,
    daewoon
      ? `- 현재 대운: ${daewoon.gan}${daewoon.ji} (${daewoon.startAge}~${daewoon.endAge}세, 천간 ${getGanSipsin(saju.ilgan, daewoon.gan)}, 지지 ${getJiSipsin(saju.ilgan, daewoon.ji)})`
      : '- 현재 대운: 첫 대운이 시작되기 전',
  ];
}

/** 특정 시기의 간지가 이 사주와 맺는 관계 */
function describePeriodPillar(label: string, pillar: Pillar, saju: SajuResult): string {
  const { ilgan } = saju;
  const relations = [
    getStemRelation(ilgan, pillar.gan) && `일간과 ${getStemRelation(ilgan, pillar.gan)}`,
    getBranchRelation(saju.day.ji, pillar.ji) &&
      `일지와 ${getBranchRelation(saju.day.ji, pillar.ji)}`,
    getBranchRelation(saju.month.ji, pillar.ji) &&
      `월지와 ${getBranchRelation(saju.month.ji, pillar.ji)}`,
  ].filter(Boolean);
  return `- ${label}: ${ganji(pillar)} (천간 ${getGanSipsin(ilgan, pillar.gan)}, 지지 ${getJiSipsin(ilgan, pillar.ji)}${relations.length > 0 ? `, ${relations.join(', ')}` : ''})`;
}

function toParams(lines: string[]): MessageStreamParams {
  return {
    ...AI_BASE_PARAMS,
    max_tokens: 8192,
    messages: [{ role: 'user', content: lines.join('\n') }],
  };
}

function formatRule(lastMarker: string): string {
  return `형식 규칙: 반드시 아래 마커 5개만 그대로 사용하세요. --- 구분선, 총평, 헤더(#), 마크다운 장식 일체를 쓰지 마세요. [${lastMarker}] 내용 뒤에 바로 응답을 끝내세요.`;
}

export function buildSajuPrompt(person: Person, today: YMD): MessageStreamParams {
  const year = getFocusYear(today);
  return toParams([
    ROLE,
    GROUNDING,
    '',
    '사주 정보',
    ...describePerson(person, today),
    describePeriodPillar(`${year}년의 연주`, getYearPillar(year, 6, 1), person.saju),
    ...(year === today.year
      ? []
      : [
          `지금은 ${today.year}년 12월이라 한 해가 거의 끝났습니다. 시기에 관한 내용은 ${year}년을 중심으로 쓰세요.`,
        ]),
    '',
    '위 사주를 바탕으로 아래 5가지 항목을 각 4~5문장씩 분석해주세요.',
    PLAIN_TONE,
    SAFETY,
    formatRule('직업운'),
    '',
    '[성격분석]',
    '(이 사람의 성격, 기질, 강점, 약점을 구체적인 상황 예시와 함께)',
    '',
    '[재물운]',
    '(돈을 버는 방식, 소비 습관, 지금 시기의 재물 흐름을 실생활 언어로)',
    '',
    '[건강운]',
    '(어떤 부분을 조심해야 하는지, 왜 그런지 이유와 함께 실천 가능한 관리법으로)',
    '',
    '[연애운]',
    '(연애 스타일, 잘 맞는 상대 유형, 지금 인연 흐름을 구체적으로)',
    '',
    '[직업운]',
    '(잘 맞는 직업 분야와 이유, 지금 커리어에서 집중할 점)',
  ]);
}

import {
  getBranchRelations,
  getStemRelation,
  SAMHAP_GROUPS,
  type BranchRelation,
} from './branch-relations';
import type { Pillar, SajuResult } from './saju-calculator';
import { JI, ganIndex, jiIndex } from './saju-data';

export type Pillars = Pick<SajuResult, 'year' | 'month' | 'day' | 'hour'>;

/** 만세력을 화면에 놓는 순서 */
export function getPillarColumns({ year, month, day, hour }: Pillars) {
  return [
    { label: '시', pillar: hour },
    { label: '일', pillar: day },
    { label: '월', pillar: month },
    { label: '년', pillar: year },
  ] as const;
}

export const TWELVE_STAGES = [
  '장생',
  '목욕',
  '관대',
  '건록',
  '제왕',
  '쇠',
  '병',
  '사',
  '묘',
  '절',
  '태',
  '양',
] as const;
export type TwelveStage = (typeof TWELVE_STAGES)[number];

export const STAGE_MEANING: Record<TwelveStage, string> = {
  장생: '새로 태어나는 단계예요. 시작하는 힘과 도움받는 복을 뜻해요.',
  목욕: '씻고 꾸미는 단계예요. 호기심과 매력, 잦은 변화를 뜻해요.',
  관대: '어른 옷을 입는 단계예요. 자신감과 도전하는 마음을 뜻해요.',
  건록: '제 몫을 하는 단계예요. 자립심과 꾸준한 실력을 뜻해요.',
  제왕: '힘이 가장 센 단계예요. 이끄는 힘과 강한 자존심을 뜻해요.',
  쇠: '한 걸음 물러서는 단계예요. 노련함과 신중함을 뜻해요.',
  병: '기운을 나눠 주는 단계예요. 공감하는 마음과 섬세함을 뜻해요.',
  사: '움직임을 멈추고 생각하는 단계예요. 집중력과 탐구심을 뜻해요.',
  묘: '거두어 간직하는 단계예요. 모으고 아끼는 힘을 뜻해요.',
  절: '끊고 새로 바뀌는 단계예요. 빠른 전환과 순발력을 뜻해요.',
  태: '새 씨앗이 생기는 단계예요. 상상력과 가능성을 뜻해요.',
  양: '품 안에서 자라는 단계예요. 여유와 보살핌받는 복을 뜻해요.',
};

/** 일간별로 장생이 되는 지지. 음간은 양간과 반대 방향으로 돈다(음생양사). */
const JANGSAENG: Record<string, string> = {
  甲: '亥',
  乙: '午',
  丙: '寅',
  丁: '酉',
  戊: '寅',
  己: '酉',
  庚: '巳',
  辛: '子',
  壬: '申',
  癸: '卯',
};

/** 일간의 기운이 그 지지에서 어느 단계인지(12운성) */
export function getTwelveStage(gan: string, ji: string): TwelveStage {
  const direction = ganIndex(gan) % 2 === 0 ? 1 : -1;
  const steps = (jiIndex(ji) - jiIndex(JANGSAENG[gan])) * direction;
  return TWELVE_STAGES[(steps + 12) % 12];
}

/** 같은 순(旬)의 열 간지에 들지 못해 짝이 없는 두 지지 */
export function getGongmang({ gan, ji }: Pillar): [string, string] {
  const start = jiIndex(ji) - ganIndex(gan) + 12;
  return [JI[(start + 10) % 12], JI[(start + 11) % 12]];
}

export type ChartRelationKind = '천간합' | '천간충' | '반합' | BranchRelation;

export const RELATION_MEANING: Record<ChartRelationKind, string> = {
  천간합: '윗글자끼리 서로 끌려요. 마음과 생각이 잘 통한다는 뜻이에요.',
  천간충: '윗글자끼리 부딪쳐요. 생각이 자주 바뀌거나 갈등한다는 뜻이에요.',
  육합: '아랫글자 둘이 짝을 이뤄요. 다정하게 묶이는 힘이에요.',
  삼합: '아랫글자 셋이 한 팀이 돼요. 한 방향으로 크게 모이는 힘이에요.',
  반합: '삼합의 세 글자 중 둘이 만났어요. 삼합보다 약하게 모이는 힘이에요.',
  충: '정반대 글자가 부딪쳐요. 변화와 이동이 많다는 뜻이에요.',
  형: '서로 다듬고 깎아요. 마찰이 있지만 고쳐 나가는 힘도 돼요.',
  원진: '가깝지만 서운함이 쌓이기 쉬운 사이예요.',
  해: '좋은 짝을 방해해요. 사소한 어긋남을 조심하라는 뜻이에요.',
};

export interface ChartRelation {
  kind: ChartRelationKind;
  /** 년간, 월지 같은 자리 이름 */
  places: string[];
  chars: string[];
}

function pairs<T>(items: T[]): [T, T][] {
  return items.flatMap((a, i) => items.slice(i + 1).map((b): [T, T] => [a, b]));
}

/** 사주 안의 글자끼리 맺는 합·충·형·원진·해를 모두 찾는다. */
export function getChartRelations({ year, month, day, hour }: Pillars): ChartRelation[] {
  const columns = [
    { name: '년', pillar: year },
    { name: '월', pillar: month },
    { name: '일', pillar: day },
    ...(hour ? [{ name: '시', pillar: hour }] : []),
  ];
  const stems = columns.map(({ name, pillar }) => ({ place: `${name}간`, char: pillar.gan }));
  const branches = columns.map(({ name, pillar }) => ({ place: `${name}지`, char: pillar.ji }));
  const toRelation = (kind: ChartRelationKind, members: typeof stems): ChartRelation => ({
    kind,
    places: members.map((m) => m.place),
    chars: members.map((m) => m.char),
  });

  const stemRelations = pairs(stems).flatMap(([a, b]) => {
    const kind = getStemRelation(a.char, b.char);
    return kind ? [toRelation(kind, [a, b])] : [];
  });
  const samhaps = SAMHAP_GROUPS.flatMap((group) => {
    const members = branches.filter((b) => group.includes(b.char));
    const count = new Set(members.map((m) => m.char)).size;
    return count < 2 ? [] : [toRelation(count === 3 ? '삼합' : '반합', members)];
  });
  const branchRelations = pairs(branches).flatMap(([a, b]) =>
    getBranchRelations(a.char, b.char)
      .filter((kind) => kind !== '삼합')
      .map((kind) => toRelation(kind, [a, b]))
  );
  return [...stemRelations, ...samhaps, ...branchRelations];
}

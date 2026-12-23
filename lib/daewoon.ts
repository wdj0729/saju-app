import { GAN, JI } from './saju-data';
import type { Ohaeng } from './saju-data';
import type { Pillar, SajuInput } from './saju-calculator';
import { resolveBirth, indexToPillar } from './saju-calculator';
import { getNextTerm, getPreviousTerm } from './solar-terms';

export interface DaewoonPillar {
  gan: string;
  ji: string;
  ganElement: Ohaeng;
  jiElement: Ohaeng;
  startAge: number;
  endAge: number;
}

export interface DaewoonResult {
  daewoonSu: number;
  direction: '순행' | '역행';
  pillars: DaewoonPillar[];
}

const YIN_GAN = new Set(['乙', '丁', '己', '辛', '癸']);

function isForward(yearGan: string, gender: 'M' | 'F'): boolean {
  const isYangYear = !YIN_GAN.has(yearGan);
  return (isYangYear && gender === 'M') || (!isYangYear && gender === 'F');
}

function pillarToIndex(gan: string, ji: string): number {
  const g = GAN.indexOf(gan as (typeof GAN)[number]);
  const j = JI.indexOf(ji as (typeof JI)[number]);
  for (let i = 0; i < 60; i++) {
    if (i % 10 === g && i % 12 === j) return i;
  }
  throw new Error(`간지 인덱스 탐색 실패: ${gan}${ji}`);
}

function indexToDaewoonPillar(index: number, startAge: number): DaewoonPillar {
  return { ...indexToPillar(index), startAge, endAge: startAge + 9 };
}

export function calcMadeAge(
  birthYear: number,
  birthMonth: number,
  birthDay: number,
  today: Date = new Date()
): number {
  const age = today.getFullYear() - birthYear;
  const hasBirthdayPassed =
    today.getMonth() + 1 > birthMonth ||
    (today.getMonth() + 1 === birthMonth && today.getDate() >= birthDay);
  return hasBirthdayPassed ? age : age - 1;
}

const MIN_PILLARS = 8;

/** 대운 8개를 계산하고, 나이가 그보다 많으면 지금 대운까지 이어서 계산한다. */
export function calculateDaewoon(
  input: SajuInput,
  gender: 'M' | 'F',
  yearPillar: Pillar,
  monthPillar: Pillar,
  currentAge = 0
): DaewoonResult {
  const { instantMs } = resolveBirth(input);

  const forward = isForward(yearPillar.gan, gender);
  const term = forward ? getNextTerm(instantMs) : getPreviousTerm(instantMs);
  const days = Math.abs(term.utcMs - instantMs) / 86400000;
  const daewoonSu = Math.max(1, Math.round(days / 3));

  const monthIndex = pillarToIndex(monthPillar.gan, monthPillar.ji);
  const step = forward ? 1 : -1;
  const pillars: DaewoonPillar[] = [];
  for (let i = 0; i < MIN_PILLARS || daewoonSu + i * 10 <= currentAge; i++) {
    pillars.push(indexToDaewoonPillar(monthIndex + step * (i + 1), daewoonSu + i * 10));
  }

  return { daewoonSu, direction: forward ? '순행' : '역행', pillars };
}

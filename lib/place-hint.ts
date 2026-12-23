import type { BirthDraft } from './birth-form';
import { BIRTH_PLACES, type BirthPlace } from './birth-places';
import { readGanjiChar } from './ganji-label';
import { calculateSaju, type Pillar } from './saju-calculator';

const read = (pillar: Pillar | null) =>
  pillar ? readGanjiChar(pillar.gan) + readGanjiChar(pillar.ji) : '';

/** 지역을 고르지 않았는데, 지역에 따라 시주나 일주가 바뀌는 시각이면 안내 문구를 돌려준다. */
export function getPlaceHint(draft: BirthDraft): string | null {
  const { year, month, day, hour, minute, place } = draft;
  if (place || year === null || month === null || day === null) return null;
  if (hour === null || minute === null || minute === undefined) return null;

  const readPillars = (birthPlace: BirthPlace | null) => {
    const saju = calculateSaju({ ...draft, year, month, day, place: birthPlace });
    return { 일주: read(saju.day), 시주: read(saju.hour) };
  };
  try {
    const current = readPillars(null);
    const places = Object.keys(BIRTH_PLACES) as BirthPlace[];
    const changed = places
      .map((name) => ({ name, pillars: readPillars(name) }))
      .filter(({ pillars }) => pillars.일주 !== current.일주 || pillars.시주 !== current.시주);
    if (changed.length === 0) return null;

    const [{ name, pillars }] = changed;
    const where = changed.length === places.length ? '국내' : `${name} 등 일부 지역`;
    const keys = (['일주', '시주'] as const).filter((key) => pillars[key] !== current[key]);
    const what = keys.map((key) => `${current[key]} → ${pillars[key]}`).join(', ');
    return `${where}에서 태어났다면 ${keys.join('와 ')}가 달라져요 (${what}). 태어난 지역을 골라주세요.`;
  } catch {
    return null; // 존재하지 않는 날짜는 제출할 때 알려준다.
  }
}

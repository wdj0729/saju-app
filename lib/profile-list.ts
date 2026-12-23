import { calcMadeAge } from './daewoon';
import { formatIlgan } from './ganji-label';
import type { Profile } from './profiles';
import { toSolarDate } from './saju-calculator';

/** 이보다 적으면 한눈에 보이므로 검색창을 띄우지 않는다. */
export const SEARCH_MIN_PROFILES = 5;

function getAge({ year, month, day, isLunar, isLeapMonth }: Profile): number | null {
  try {
    const solar = toSolarDate(year, month, day, isLunar, isLeapMonth);
    return calcMadeAge(solar.year, solar.month, solar.day);
  } catch {
    return null; // 예전에 저장된 존재하지 않는 날짜
  }
}

/** 1990.03.10 양력 · 만 36세 · 갑목(甲) */
export function formatProfileSummary(profile: Profile): string {
  const { year, month, day, isLunar, isLeapMonth, ilgan } = profile;
  const date = [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('.');
  const calendar = isLunar ? (isLeapMonth ? '음력 윤달' : '음력') : '양력';
  const age = getAge(profile);
  return [`${date} ${calendar}`, age === null ? null : `만 ${age}세`, formatIlgan(ilgan)]
    .filter(Boolean)
    .join(' · ');
}

/** 즐겨찾기를 앞에 둔다. 그 안에서는 저장한 순서를 지킨다. */
export function sortProfiles(profiles: Profile[]): Profile[] {
  return [...profiles].sort((a, b) => Number(b.favorite ?? false) - Number(a.favorite ?? false));
}

/** 이름, 메모, 생년월일, 일간에서 찾는다. */
export function searchProfiles(profiles: Profile[], query: string): Profile[] {
  const q = query.trim().toLowerCase();
  return profiles.filter((p) =>
    [p.name, p.memo ?? '', formatProfileSummary(p)].some((text) => text.toLowerCase().includes(q))
  );
}

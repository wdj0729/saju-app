import type { SajuInput } from './saju-calculator';
import type { SajuSessionInput } from './session';
import { makeBirthKey } from './birth';
import { profileToBirthForm } from './birth-form';

const KEY = 'saju-profiles';

export interface Profile extends SajuInput {
  id: string;
  name: string;
  gender: 'M' | 'F';
  ilgan: string;
  createdAt: number;
  favorite?: boolean;
  memo?: string;
}

export function isProfile(v: unknown): v is Profile {
  if (typeof v !== 'object' || v === null) return false;
  const r = v as Record<string, unknown>;
  // Migrate legacy data: if gender is missing, default to 'M'
  if (r.gender === undefined) r.gender = 'M';
  if (r.name === undefined) r.name = '';
  // 덧붙는 정보가 잘못됐다고 프로필까지 버리지는 않는다.
  if (typeof r.memo !== 'string') delete r.memo;
  if (typeof r.favorite !== 'boolean') delete r.favorite;
  return (
    typeof r.id === 'string' &&
    typeof r.name === 'string' &&
    typeof r.year === 'number' &&
    typeof r.month === 'number' &&
    typeof r.day === 'number' &&
    typeof r.isLunar === 'boolean' &&
    typeof r.ilgan === 'string' &&
    (r.gender === 'M' || r.gender === 'F')
  );
}

export function loadProfiles(): Profile[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isProfile);
  } catch {
    return [];
  }
}

/** 저장하지 못하면 false */
function persist(profiles: Profile[]): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(KEY, JSON.stringify(profiles));
    return true;
  } catch {
    return false; // 할당량 초과 또는 접근 불가
  }
}

function isSameProfile(p: Profile, input: SajuSessionInput): boolean {
  return p.name === input.name && makeBirthKey(p, p.gender) === makeBirthKey(input, input.gender);
}

export function isProfileSaved(input: SajuSessionInput): boolean {
  return loadProfiles().some((p) => isSameProfile(p, input));
}

export function saveProfile(input: SajuSessionInput, ilgan: string): void {
  if (typeof window === 'undefined') return;
  const profiles = loadProfiles();
  if (profiles.some((p) => isSameProfile(p, input))) return;
  profiles.push({
    id: crypto.randomUUID(),
    ...input,
    ilgan,
    createdAt: Date.now(),
  });
  persist(profiles);
}

export const profileToSessionInput: (profile: Profile) => SajuSessionInput = profileToBirthForm;

export function deleteProfile(id: string): void {
  if (typeof window === 'undefined') return;
  persist(loadProfiles().filter((p) => p.id !== id));
}

export type ProfilePatch = Partial<Omit<Profile, 'id' | 'createdAt'>>;

export function updateProfile(id: string, patch: ProfilePatch): boolean {
  return persist(loadProfiles().map((p) => (p.id === id ? { ...p, ...patch } : p)));
}

export interface ImportResult {
  added: number;
  /** 이미 있는 사람 중 비어 있던 메모나 즐겨찾기를 채운 수 */
  updated: number;
  /** 이미 있고 채울 것도 없던 수 */
  skipped: number;
}

export function parseImportedProfiles(raw: unknown): { profiles: Profile[]; total: number } {
  if (typeof raw !== 'object' || raw === null) throw new Error('올바른 프로필 파일이 아니에요.');
  const data = raw as Record<string, unknown>;
  if (!Array.isArray(data.profiles)) throw new Error('올바른 프로필 파일이 아니에요.');
  const profiles = (data.profiles as unknown[]).filter(isProfile);
  return { profiles, total: (data.profiles as unknown[]).length };
}

export function exportProfiles(): void {
  if (typeof window === 'undefined') return;
  const profiles = loadProfiles();
  const data = JSON.stringify({ version: 1, profiles }, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'saju-profiles.json';
  a.click();
  URL.revokeObjectURL(url);
}

export async function importProfiles(file: File): Promise<ImportResult> {
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('올바른 프로필 파일이 아니에요.');
  }
  let toMerge: Profile[];
  try {
    ({ profiles: toMerge } = parseImportedProfiles(parsed));
  } catch {
    throw new Error('올바른 프로필 파일이 아니에요.');
  }
  const profiles = loadProfiles();
  // 짝이 정해진 프로필. 파일에 같은 id가 있으면 그 사람의 몫으로 남겨 둔다.
  const matchedIds = new Set(toMerge.map((p) => p.id));
  const result: ImportResult = { added: 0, updated: 0, skipped: 0 };
  for (const incoming of toMerge) {
    // 고친 사람은 id로, 두 기기에서 따로 저장한 사람은 이름과 생년월일시로 찾는다.
    // 한 프로필에 두 명을 합치면 한쪽 메모가 사라지므로 짝이 없는 프로필과만 비교한다.
    let index = profiles.findIndex((p) => p.id === incoming.id);
    if (index === -1)
      index = profiles.findIndex((p) => !matchedIds.has(p.id) && isSameProfile(p, incoming));
    if (index === -1) {
      profiles.push(incoming);
      result.added++;
      continue;
    }
    const existing = profiles[index];
    matchedIds.add(existing.id);
    const patch: ProfilePatch = {
      ...(!existing.memo && incoming.memo && { memo: incoming.memo }),
      ...(!existing.favorite && incoming.favorite && { favorite: true }),
    };
    if (Object.keys(patch).length === 0) {
      result.skipped++;
      continue;
    }
    profiles[index] = { ...existing, ...patch };
    result.updated++;
  }
  if (result.added + result.updated > 0 && !persist(profiles)) {
    throw new Error('저장하지 못했어요. 브라우저의 저장 공간을 확인해 주세요.');
  }
  return result;
}

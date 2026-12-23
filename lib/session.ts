import type { SajuInput, SajuResult } from './saju-calculator';

export interface SajuSessionInput extends SajuInput {
  name: string;
  gender: 'M' | 'F';
}

export interface SajuSession {
  input: SajuSessionInput;
  result: SajuResult;
}

function isSajuSession(v: unknown): v is SajuSession {
  if (typeof v !== 'object' || v === null) return false;
  const r = v as Record<string, unknown>;
  if (typeof r.input !== 'object' || r.input === null) return false;
  if (typeof r.result !== 'object' || r.result === null) return false;
  const input = r.input as Record<string, unknown>;
  if (input.gender === undefined) input.gender = 'M';
  return (
    typeof input.year === 'number' &&
    typeof input.month === 'number' &&
    typeof input.day === 'number' &&
    typeof input.isLunar === 'boolean'
  );
}

const KEY = 'saju-session';

export function saveSession(session: SajuSession): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // 할당량 초과 또는 접근 불가 시 무시
  }
}

export function loadSession(): SajuSession | null {
  const raw = sessionStorage.getItem(KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isSajuSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

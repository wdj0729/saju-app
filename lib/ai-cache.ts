const PREFIX = 'saju-ai-cache:';
// v3: 만세력 계산과 AI 입력이 바뀌어 이전 풀이를 재사용하지 않는다.
const CACHE_VERSION = 3;
const TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30일

type CacheKind = 'saju' | 'daily' | 'yearly' | 'monthly' | 'compat';

export function makeAiCacheKey(kind: CacheKind, ...parts: (string | number)[]): string {
  return `${PREFIX}v${CACHE_VERSION}:${kind}:${parts.join(':')}`;
}

export function saveAiCache(key: string, sections: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify({ v: CACHE_VERSION, savedAt: Date.now(), sections }));
  } catch {
    // quota exceeded — ignore
  }
}

export function loadAiCache(key: string): Record<string, string> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
    const entry = parsed as Record<string, unknown>;
    if (entry.v !== CACHE_VERSION) return null;
    if (typeof entry.savedAt !== 'number') return null;
    if (Date.now() - entry.savedAt > TTL_MS) return null;
    if (
      typeof entry.sections !== 'object' ||
      entry.sections === null ||
      Array.isArray(entry.sections)
    )
      return null;
    return entry.sections as Record<string, string>;
  } catch {
    return null;
  }
}

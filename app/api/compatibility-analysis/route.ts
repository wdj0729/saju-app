import { createCachedAiRoute } from '@/lib/ai-route';
import { buildCompatibilityPrompt } from '@/lib/ai-prompts';
import { parsePerson, type Person } from '@/lib/birth';
import { isCompatRelation, type CompatRelation } from '@/lib/compatibility';

export const maxDuration = 60;

function parseCompatibilityRequest(
  v: unknown
): { a: Person; b: Person; relation: CompatRelation } | null {
  if (typeof v !== 'object' || v === null) return null;
  // 관계를 고르기 전 버전의 화면은 relation을 보내지 않는다.
  const { personA, personB, relation = 'lover' } = v as Record<string, unknown>;
  const a = parsePerson(personA);
  const b = parsePerson(personB);
  return a && b && isCompatRelation(relation) ? { a, b, relation } : null;
}

export const POST = createCachedAiRoute({
  kind: 'compat',
  ttlSeconds: 60 * 60 * 24 * 30,
  parse: parseCompatibilityRequest,
  build: ({ a, b, relation }) => buildCompatibilityPrompt(a, b, relation),
  usageName: ({ relation }) => `compat:${relation}`,
});

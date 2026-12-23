import { createCachedAiRoute } from '@/lib/ai-route';
import { buildCompatibilityPrompt } from '@/lib/ai-prompts';
import { parsePerson, type Person } from '@/lib/birth';

export const maxDuration = 60;

function parseCompatibilityRequest(v: unknown): { a: Person; b: Person } | null {
  if (typeof v !== 'object' || v === null) return null;
  const { personA, personB } = v as Record<string, unknown>;
  const a = parsePerson(personA);
  const b = parsePerson(personB);
  return a && b ? { a, b } : null;
}

export const POST = createCachedAiRoute({
  kind: 'compat',
  ttlSeconds: 60 * 60 * 24 * 30,
  parse: parseCompatibilityRequest,
  build: ({ a, b }) => buildCompatibilityPrompt(a, b),
});

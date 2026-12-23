import { createCachedAiRoute } from '@/lib/ai-route';
import { buildMonthlyPrompt } from '@/lib/ai-prompts';
import { parsePerson, type Person } from '@/lib/birth';
import { getFortuneYear } from '@/lib/constants';

export const maxDuration = 60;

function parseMonthlyRequest(v: unknown): { person: Person; month: number } | null {
  const person = parsePerson(v);
  if (!person) return null;
  const { month } = v as Record<string, unknown>;
  if (typeof month !== 'number' || !Number.isInteger(month) || month < 1 || month > 12) return null;
  return { person, month };
}

export const POST = createCachedAiRoute({
  kind: 'monthly',
  ttlSeconds: 60 * 60 * 24 * 30,
  parse: parseMonthlyRequest,
  build: ({ person, month }, today) => buildMonthlyPrompt(person, today, getFortuneYear(), month),
});

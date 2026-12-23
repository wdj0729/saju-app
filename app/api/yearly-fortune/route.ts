import { createCachedAiRoute } from '@/lib/ai-route';
import { buildYearlyPrompt } from '@/lib/ai-prompts';
import { parsePerson } from '@/lib/birth';
import { getFortuneYear } from '@/lib/constants';

export const maxDuration = 60;

export const POST = createCachedAiRoute({
  kind: 'yearly',
  ttlSeconds: 60 * 60 * 24 * 30,
  parse: parsePerson,
  build: (person, today) => buildYearlyPrompt(person, today, getFortuneYear()),
});

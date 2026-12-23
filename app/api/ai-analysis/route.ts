import { createCachedAiRoute } from '@/lib/ai-route';
import { buildDailyPrompt } from '@/lib/ai-prompts';
import { parsePerson } from '@/lib/birth';

export const maxDuration = 60;

export const POST = createCachedAiRoute({
  kind: 'daily',
  ttlSeconds: 60 * 60 * 24,
  parse: parsePerson,
  build: buildDailyPrompt,
});

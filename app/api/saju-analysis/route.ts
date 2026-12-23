import { createCachedAiRoute } from '@/lib/ai-route';
import { buildSajuPrompt } from '@/lib/ai-prompts';
import { parsePerson } from '@/lib/birth';

export const maxDuration = 60;

export const POST = createCachedAiRoute({
  kind: 'saju',
  ttlSeconds: 60 * 60 * 24 * 30,
  parse: parsePerson,
  build: buildSajuPrompt,
});

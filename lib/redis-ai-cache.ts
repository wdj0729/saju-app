import { createHash } from 'node:crypto';
import type { MessageStreamParams } from '@anthropic-ai/sdk/resources/messages/messages';
import { redis, withRedis } from './upstash';
import { streamAnthropicResponseWithCache } from './stream-anthropic';

/**
 * 모델에 보내는 내용 전체를 해시해 키로 쓴다. 프롬프트에 들어가는 값이 하나라도 다르면 키가 달라지므로
 * 다른 사람의 풀이가 섞여 나올 수 없다.
 */
export function makePromptCacheKey(kind: string, params: MessageStreamParams): string {
  const hash = createHash('sha256').update(JSON.stringify(params)).digest('hex');
  return `server-ai:v2:${kind}:${hash}`;
}

export function getRedisAiCache(key: string): Promise<string | null> {
  return withRedis(
    async () => (await redis.get<string>(key)) ?? null,
    () => null
  );
}

const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 30; // 30일

export async function setRedisAiCache(
  key: string,
  text: string,
  ttlSeconds = DEFAULT_TTL_SECONDS
): Promise<void> {
  await withRedis<unknown>(
    () => redis.set(key, text, { ex: ttlSeconds }),
    () => undefined
  );
}

export async function streamAnthropicResponseWithRedisCache(
  params: MessageStreamParams,
  cacheKey: string,
  ttlSeconds: number,
  /** 캐시에 없을 때 모델을 부르기 전에 확인한다. 응답을 돌려주면 모델을 부르지 않는다. */
  beforeGenerate?: () => Promise<Response | null>
): Promise<Response> {
  const cached = await getRedisAiCache(cacheKey);
  if (cached) {
    return new Response(cached, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  const blocked = await beforeGenerate?.();
  if (blocked) return blocked;
  return streamAnthropicResponseWithCache(params, (text) =>
    setRedisAiCache(cacheKey, text, ttlSeconds)
  );
}

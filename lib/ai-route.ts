import type { NextRequest } from 'next/server';
import type { MessageStreamParams } from '@anthropic-ai/sdk/resources/messages/messages';
import { getKstDate, type YMD } from './kst';
import { getAnalysisLimitResponse, getRateLimitResponse } from './rate-limit';
import { makePromptCacheKey, streamAnthropicResponseWithRedisCache } from './redis-ai-cache';
import { parseBody } from './stream-anthropic';
import { recordUsage } from './usage';

interface CachedAiRouteOptions<T> {
  kind: string;
  ttlSeconds: number;
  parse: (body: unknown) => T | null;
  build: (data: T, today: YMD) => MessageStreamParams;
  /** 이용 횟수를 나눠 셀 이름. 없으면 kind를 쓴다. */
  usageName?: (data: T) => string;
}

/** 분당 제한 → 검증 → 캐시 → (캐시에 없으면) 하루 제한 → 모델 호출 순서를 공유하는 AI 라우트 */
export function createCachedAiRoute<T>({
  kind,
  ttlSeconds,
  parse,
  build,
  usageName = () => kind,
}: CachedAiRouteOptions<T>) {
  return async function POST(req: NextRequest): Promise<Response> {
    const limited = await getRateLimitResponse(req);
    if (limited) return limited;
    const parsed = await parseBody(req, parse);
    if (parsed instanceof Response) return parsed;
    const params = build(parsed.data, getKstDate());
    const res = await streamAnthropicResponseWithRedisCache(
      params,
      makePromptCacheKey(kind, params),
      ttlSeconds,
      () => getAnalysisLimitResponse(req)
    );
    if (res.ok) await recordUsage(usageName(parsed.data));
    return res;
  };
}

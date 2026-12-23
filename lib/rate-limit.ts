import type { NextRequest } from 'next/server';
import { Ratelimit } from '@upstash/ratelimit';
import { redis, withRedis } from './upstash';

interface Limit {
  limiter: Ratelimit;
  max: number;
  windowMs: number;
  message: string;
}

const MINUTE_LIMIT: Limit = {
  limiter: new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(10, '60 s') }),
  max: 10,
  windowMs: 60_000,
  message: '요청이 너무 많습니다. 잠시 후 다시 시도해주세요.',
};

// 대화는 캐시가 되지 않아 매번 비용이 들기 때문에 하루 한도를 따로 둔다.
const CHAT_DAILY_LIMIT: Limit = {
  limiter: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(30, '1 d'),
    prefix: '@upstash/ratelimit:chat',
  }),
  max: 30,
  windowMs: 86_400_000,
  message: '오늘 질문할 수 있는 횟수를 모두 사용했어요. 내일 다시 만나요.',
};

const MAX_TRACKED = 10_000;
const memoryHits = new Map<string, number[]>();

/** Redis가 없을 때 쓰는 인스턴스 단위 제한. 정확하지는 않아도 무제한 호출은 막는다. */
function checkMemoryLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (memoryHits.get(key) ?? []).filter((t) => now - t < windowMs);
  const allowed = hits.length < max;
  if (allowed) hits.push(now);
  memoryHits.delete(key);
  memoryHits.set(key, hits);
  if (memoryHits.size > MAX_TRACKED) memoryHits.delete(memoryHits.keys().next().value!);
  return allowed;
}

function check(name: string, ip: string, { limiter, max, windowMs }: Limit): Promise<boolean> {
  return withRedis(
    async () => (await limiter.limit(ip)).success,
    () => checkMemoryLimit(`${name}:${ip}`, max, windowMs)
  );
}

export function checkRateLimit(ip: string): Promise<boolean> {
  return check('minute', ip, MINUTE_LIMIT);
}

function tooMany(message: string, retryAfterSeconds: number): Response {
  return new Response(message, {
    status: 429,
    headers: { 'Retry-After': String(retryAfterSeconds) },
  });
}

function getClientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous';
}

export async function getRateLimitResponse(req: NextRequest): Promise<Response | null> {
  if (await checkRateLimit(getClientIp(req))) return null;
  return tooMany(MINUTE_LIMIT.message, 60);
}

export async function getChatLimitResponse(req: NextRequest): Promise<Response | null> {
  if (await check('chat', getClientIp(req), CHAT_DAILY_LIMIT)) return null;
  return tooMany(CHAT_DAILY_LIMIT.message, 3600);
}

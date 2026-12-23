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

// 풀이는 생년월일만 바꾸면 캐시를 피해 계속 만들 수 있어 하루 한도를 둔다.
// 통신사 회선은 여러 사람이 IP를 함께 쓰므로 한 사람이 쓰는 양보다 넉넉하게 잡는다.
const ANALYSIS_DAILY_LIMIT: Limit = {
  limiter: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(100, '1 d'),
    prefix: '@upstash/ratelimit:analysis',
  }),
  max: 100,
  windowMs: 86_400_000,
  message: '오늘 받을 수 있는 AI 풀이를 모두 사용했어요. 내일 다시 만나요.',
};

const DEFAULT_TOTAL_DAILY_CALLS = 1000;

function getTotalDailyCalls(): number {
  const value = Number(process.env.AI_DAILY_CALL_LIMIT);
  return Number.isInteger(value) && value > 0 ? value : DEFAULT_TOTAL_DAILY_CALLS;
}

const totalDailyCalls = getTotalDailyCalls();

/** 여러 IP로 나눠 호출해도 하루 비용이 정해진 선을 넘지 않게 하는 서비스 전체 한도 */
const TOTAL_DAILY_LIMIT: Limit = {
  limiter: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(totalDailyCalls, '1 d'),
    prefix: '@upstash/ratelimit:total',
  }),
  max: totalDailyCalls,
  windowMs: 86_400_000,
  message: '오늘 준비한 AI 풀이가 모두 소진됐어요. 내일 다시 찾아와 주세요.',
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

/** IP별 하루 한도를 먼저 보고, 통과한 요청만 전체 한도에서 센다. */
async function getDailyLimitResponse(
  req: NextRequest,
  name: string,
  limit: Limit
): Promise<Response | null> {
  if (!(await check(name, getClientIp(req), limit))) return tooMany(limit.message, 3600);
  if (!(await check('total', 'all', TOTAL_DAILY_LIMIT))) {
    console.error('[rate-limit] 하루 전체 AI 호출 한도 도달:', totalDailyCalls);
    return tooMany(TOTAL_DAILY_LIMIT.message, 3600);
  }
  return null;
}

export function getChatLimitResponse(req: NextRequest): Promise<Response | null> {
  return getDailyLimitResponse(req, 'chat', CHAT_DAILY_LIMIT);
}

/** 캐시에 없어 모델을 새로 호출하기 직전에만 부른다. */
export function getAnalysisLimitResponse(req: NextRequest): Promise<Response | null> {
  return getDailyLimitResponse(req, 'analysis', ANALYSIS_DAILY_LIMIT);
}

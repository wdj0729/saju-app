import { Redis } from '@upstash/redis';

// 기본 재시도(5회, 약 4~5초)는 Redis 장애 시 모든 AI 요청을 그만큼 늦추므로 한 번만 재시도한다.
export const redis = Redis.fromEnv({ retry: { retries: 1, backoff: () => 100 } });

const COOLDOWN_MS = 60_000;
let unavailableUntil = 0;

/**
 * Redis는 요청 제한과 캐시를 위한 보조 수단이다. 접속이 안 되더라도 AI 기능은 동작해야 하므로
 * 실패하면 fallback을 돌려주고, 잠시 동안은 다시 접속을 시도하지 않는다.
 */
export async function withRedis<T>(run: () => Promise<T>, fallback: () => T): Promise<T> {
  if (Date.now() < unavailableUntil) return fallback();
  try {
    return await run();
  } catch (err) {
    unavailableUntil = Date.now() + COOLDOWN_MS;
    console.error('[upstash] Redis 사용 불가, 임시 동작으로 전환:', err);
    return fallback();
  }
}

export function resetRedisCooldown(): void {
  unavailableUntil = 0;
}

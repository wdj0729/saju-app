import { getKstDate } from './kst';
import { redis, withRedis } from './upstash';

/**
 * AI 기능별 이용 횟수를 월 단위로 더한다. 누가 무엇을 입력했는지는 남기지 않는다.
 * 미리보기 배포와 로컬 실행이 섞이지 않게 운영에서만 센다.
 */
export async function recordUsage(name: string): Promise<void> {
  if (process.env.VERCEL_ENV !== 'production') return;
  const { year, month } = getKstDate();
  const key = `usage:${year}-${String(month).padStart(2, '0')}`;
  await withRedis<unknown>(
    () => redis.hincrby(key, name, 1),
    () => undefined
  );
}

import { redis } from '@/lib/upstash';

/**
 * Redis가 끊겨도 AI 기능은 계속 동작해 알아채기 어려우므로, 매일 자동으로 호출해 확인한다.
 * 무료 데이터베이스는 오래 요청이 없으면 삭제되므로 PING 대신 실제로 값을 쓴다.
 */
export async function GET(): Promise<Response> {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    await redis.set('health:checked-at', new Date().toISOString());
    return Response.json({ redis: 'ok' }, { headers });
  } catch (err) {
    console.error('[health] Redis 연결 실패:', err);
    return Response.json({ redis: 'unavailable' }, { status: 503, headers });
  }
}

const mockSet = jest.fn();

jest.mock('@upstash/redis', () => ({
  Redis: { fromEnv: () => ({ set: (...a: unknown[]) => mockSet(...a) }) },
}));

import { GET } from '@/app/api/health/route';
import { resetRedisCooldown, withRedis } from '../upstash';

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  resetRedisCooldown();
  mockSet.mockResolvedValue('OK');
});

describe('Redis 연결 확인', () => {
  it('실제로 값을 쓰고 200을 돌려준다', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ redis: 'ok' });
    expect(mockSet).toHaveBeenCalledTimes(1);
  });

  it('쓰지 못하면 503을 돌려주고 접속 주소는 드러내지 않는다', async () => {
    mockSet.mockRejectedValue(new Error('getaddrinfo ENOTFOUND secret-host.upstash.io'));
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.text()).not.toContain('upstash.io');
  });

  it('다른 요청의 실패로 접속을 쉬는 중에도 직접 확인한다', async () => {
    await withRedis(
      () => Promise.reject(new Error('fetch failed')),
      () => null
    );
    expect((await GET()).status).toBe(200);
    expect(mockSet).toHaveBeenCalledTimes(1);
  });

  it('응답을 캐시하지 않는다', async () => {
    expect((await GET()).headers.get('Cache-Control')).toBe('no-store');
  });
});

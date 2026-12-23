const mockGet = jest.fn();
const mockSet = jest.fn();
const mockStream = jest.fn();

jest.mock('@upstash/redis', () => ({
  Redis: {
    fromEnv: jest.fn(() => ({
      get: (...args: unknown[]) => mockGet(...args),
      set: (...args: unknown[]) => mockSet(...args),
    })),
  },
}));

jest.mock('@anthropic-ai/sdk', () => {
  return jest.fn().mockImplementation(() => ({
    messages: {
      stream: (...args: unknown[]) => mockStream(...args),
    },
  }));
});

import {
  getRedisAiCache,
  setRedisAiCache,
  makePromptCacheKey,
  streamAnthropicResponseWithRedisCache,
} from '../redis-ai-cache';
import { resetRedisCooldown } from '../upstash';

function textDelta(text: string) {
  return { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } };
}

function fakeAnthropicStream(events: unknown[]) {
  return {
    [Symbol.asyncIterator]() {
      let i = 0;
      return {
        async next() {
          if (i < events.length) return { value: events[i++], done: false };
          return { value: undefined, done: true };
        },
      };
    },
  };
}

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  resetRedisCooldown();
  mockGet.mockReset();
  mockSet.mockReset();
});

describe('getRedisAiCache', () => {
  it('값이 있으면 string 반환', async () => {
    mockGet.mockResolvedValueOnce('cached text');
    expect(await getRedisAiCache('key')).toBe('cached text');
  });

  it('값이 없으면 null 반환', async () => {
    mockGet.mockResolvedValueOnce(null);
    expect(await getRedisAiCache('key')).toBeNull();
  });

  it('Redis 에러 시 null 반환 (예외 미전파)', async () => {
    mockGet.mockRejectedValueOnce(new Error('connection error'));
    expect(await getRedisAiCache('key')).toBeNull();
  });
});

describe('setRedisAiCache', () => {
  it('redis.set을 key/value/ex 옵션과 함께 호출', async () => {
    mockSet.mockResolvedValueOnce('OK');
    await setRedisAiCache('key', 'text', 3600);
    expect(mockSet).toHaveBeenCalledWith('key', 'text', { ex: 3600 });
  });

  it('Redis 에러 시 예외 미전파', async () => {
    mockSet.mockRejectedValueOnce(new Error('fail'));
    await expect(setRedisAiCache('key', 'text')).resolves.toBeUndefined();
  });
});

describe('makePromptCacheKey', () => {
  const params = (content: string) => ({
    model: 'claude-sonnet-5-6',
    max_tokens: 100,
    messages: [{ role: 'user' as const, content }],
  });

  it('프롬프트가 같으면 같은 키, 한 글자라도 다르면 다른 키', () => {
    expect(makePromptCacheKey('saju', params('가'))).toBe(makePromptCacheKey('saju', params('가')));
    expect(makePromptCacheKey('saju', params('가'))).not.toBe(
      makePromptCacheKey('saju', params('나'))
    );
  });

  it('키에 프롬프트 내용이 드러나지 않는다', () => {
    expect(makePromptCacheKey('saju', params('甲子'))).toMatch(/^server-ai:v2:saju:[0-9a-f]{64}$/);
  });
});

describe('streamAnthropicResponseWithRedisCache', () => {
  beforeEach(() => {
    mockStream.mockReset();
  });

  it('캐시 히트 시 스트리밍 없이 캐시된 텍스트를 바로 반환', async () => {
    mockGet.mockResolvedValueOnce('cached text');

    const res = await streamAnthropicResponseWithRedisCache({} as never, 'key', 3600);

    expect(await res.text()).toBe('cached text');
    expect(res.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
    expect(mockStream).not.toHaveBeenCalled();
  });

  it('캐시 미스 시 스트리밍하고 완료된 텍스트를 setRedisAiCache로 저장', async () => {
    mockGet.mockResolvedValueOnce(null);
    mockSet.mockResolvedValueOnce('OK');
    mockStream.mockReturnValue(fakeAnthropicStream([textDelta('안녕'), textDelta('하세요')]));

    const res = await streamAnthropicResponseWithRedisCache({} as never, 'key', 3600);

    expect(await res.text()).toBe('안녕하세요');
    expect(mockSet).toHaveBeenCalledWith('key', '안녕하세요', { ex: 3600 });
  });
});

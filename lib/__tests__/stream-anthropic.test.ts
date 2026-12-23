const mockStream = jest.fn();

jest.mock('@anthropic-ai/sdk', () => {
  return jest.fn().mockImplementation(() => ({
    messages: {
      stream: (...args: unknown[]) => mockStream(...args),
    },
  }));
});

import { streamAnthropicResponseWithCache } from '../stream-anthropic';
import { STREAM_ERROR_MARKER } from '../stream-error-marker';

function textDelta(text: string) {
  return { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } };
}

// Like fakeAnthropicStream, but the iterator hangs forever once `events` is
// exhausted instead of completing — simulates an Anthropic request that's
// still in flight, so a test can call res.body.cancel() mid-stream and
// observe whether the upstream call gets aborted.
function hangingAnthropicStream(events: unknown[]) {
  const abort = jest.fn();
  let i = 0;
  return {
    abort,
    [Symbol.asyncIterator]() {
      return {
        async next() {
          if (i < events.length) {
            return { value: events[i++], done: false };
          }
          return new Promise<never>(() => {});
        },
      };
    },
  };
}

// Builds a fake Anthropic MessageStream: yields `events` in order, then
// either ends normally or throws `errorAfter` once events are exhausted.
function fakeAnthropicStream(events: unknown[], errorAfter?: unknown) {
  return {
    [Symbol.asyncIterator]() {
      let i = 0;
      return {
        async next() {
          if (i < events.length) {
            return { value: events[i++], done: false };
          }
          if (errorAfter !== undefined) throw errorAfter;
          return { value: undefined, done: true };
        },
      };
    },
  };
}

beforeEach(() => {
  mockStream.mockReset();
});

describe('응답 스트리밍', () => {
  it('정상 스트리밍 시 전체 텍스트를 본문으로 반환', async () => {
    mockStream.mockReturnValue(fakeAnthropicStream([textDelta('안녕'), textDelta('하세요')]));

    const res = await streamAnthropicResponseWithCache({} as never, async () => {});

    expect(res.status).toBe(200);
    expect(await res.text()).toBe('안녕하세요');
  });

  it('첫 청크 전(연결 단계) 에러는 상태 코드와 본문에 담긴 에러 응답으로 반환', async () => {
    mockStream.mockReturnValue(fakeAnthropicStream([], new Error('auth failed')));

    const res = await streamAnthropicResponseWithCache({} as never, async () => {});

    expect(res.ok).toBe(false);
    expect(await res.text()).toBe('분석 중 오류가 발생했어요. 잠시 후 다시 시도해주세요.');
  });

  it('429 에러는 요청 과다 메시지로 매핑', async () => {
    mockStream.mockReturnValue(fakeAnthropicStream([], { status: 429 }));

    const res = await streamAnthropicResponseWithCache({} as never, async () => {});

    expect(res.ok).toBe(false);
    expect(await res.text()).toBe('요청이 너무 많아요. 잠시 후 다시 시도해주세요.');
  });

  it('5xx 에러는 일시적 서비스 오류 메시지로 매핑', async () => {
    mockStream.mockReturnValue(fakeAnthropicStream([], { status: 503 }));

    const res = await streamAnthropicResponseWithCache({} as never, async () => {});

    expect(res.ok).toBe(false);
    expect(await res.text()).toBe('AI 서비스에 일시적인 오류가 발생했어요.');
  });

  it('첫 청크 이후(스트리밍 도중) 에러는 이미 커밋된 200 응답 본문에 마커로 실어 보냄', async () => {
    mockStream.mockReturnValue(fakeAnthropicStream([textDelta('부분 결과')], { status: 500 }));

    const res = await streamAnthropicResponseWithCache({} as never, async () => {});

    // 스트리밍이 이미 시작된 뒤라 상태 코드를 바꿀 수 없다 — 200으로 커밋된 채
    // 마커를 통해서만 에러를 전달할 수 있다는 것이 이 테스트의 핵심 가정.
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toBe(
      '부분 결과' + STREAM_ERROR_MARKER + 'AI 서비스에 일시적인 오류가 발생했어요.'
    );
  });

  it('클라이언트가 스트리밍 도중 연결을 끊으면 상위 Anthropic 요청도 abort() 호출', async () => {
    const fake = hangingAnthropicStream([textDelta('첫 청크')]);
    mockStream.mockReturnValue(fake);

    const res = await streamAnthropicResponseWithCache({} as never, async () => {});
    // 두 번째 청크를 기다리는(=스트리밍 도중) 상태에서 클라이언트가 연결을 끊는다.
    await res.body!.cancel('client disconnected');

    expect(fake.abort).toHaveBeenCalledTimes(1);
  });
});

describe('풀이 저장', () => {
  it('정상 완료 시 saveFn을 전체 텍스트로 호출', async () => {
    mockStream.mockReturnValue(fakeAnthropicStream([textDelta('안녕'), textDelta('하세요')]));
    const saveFn = jest.fn().mockResolvedValue(undefined);

    const res = await streamAnthropicResponseWithCache({} as never, saveFn);
    await res.text();

    expect(saveFn).toHaveBeenCalledWith('안녕하세요');
  });

  it('연결 단계 에러 시 saveFn을 호출하지 않음', async () => {
    mockStream.mockReturnValue(fakeAnthropicStream([], new Error('auth failed')));
    const saveFn = jest.fn().mockResolvedValue(undefined);

    await streamAnthropicResponseWithCache({} as never, saveFn);

    expect(saveFn).not.toHaveBeenCalled();
  });

  it('스트리밍 도중 에러 시 부분 결과를 저장하지 않음', async () => {
    mockStream.mockReturnValue(fakeAnthropicStream([textDelta('부분 결과')], new Error('boom')));
    const saveFn = jest.fn().mockResolvedValue(undefined);

    const res = await streamAnthropicResponseWithCache({} as never, saveFn);
    await res.text();

    expect(saveFn).not.toHaveBeenCalled();
  });
});

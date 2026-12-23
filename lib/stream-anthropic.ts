import type { NextRequest } from 'next/server';
import type {
  MessageStreamEvent,
  MessageStreamParams,
} from '@anthropic-ai/sdk/resources/messages/messages';
import { anthropic } from './anthropic';
import { STREAM_ERROR_MARKER } from './stream-error-marker';

export async function parseBody<T>(
  req: NextRequest,
  parse: (v: unknown) => T | null
): Promise<{ data: T } | Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response('요청 형식이 잘못되었어요.', { status: 400 });
  }
  const data = parse(body);
  if (data === null) {
    return new Response('입력한 정보를 확인해주세요.', { status: 400 });
  }
  return { data };
}

function toFriendlyStreamErrorMessage(err: unknown): string {
  let message = '분석 중 오류가 발생했어요. 잠시 후 다시 시도해주세요.';
  if (err && typeof err === 'object' && 'status' in err) {
    const status = (err as { status: number }).status;
    if (status === 429) message = '요청이 너무 많아요. 잠시 후 다시 시도해주세요.';
    else if (typeof status === 'number' && status >= 500)
      message = 'AI 서비스에 일시적인 오류가 발생했어요.';
    // 키 오류, 크레딧 부족, 모델 설정 문제 등 다시 시도해도 풀리지 않는 오류
    else if (typeof status === 'number' && status >= 400)
      message = '지금은 AI 분석을 이용할 수 없어요. 나중에 다시 찾아와 주세요.';
  }
  return message;
}

/** 답변이 온전히 끝나지 않은 이유를 사용자용 문구로 바꾼다. 정상 종료면 null. */
function toIncompleteMessage(stopReason: string | null): string | null {
  if (stopReason === 'max_tokens') return '답변이 중간에 끊겼어요. 다시 시도해주세요.';
  if (stopReason === 'refusal') return '이 내용은 답변하기 어려워요. 다르게 물어봐 주세요.';
  return null;
}

// Errors that happen before any bytes are sent can be reported with a normal
// error Response (status + text), which the client already handles via
// `!res.ok`. But once streaming has started, the response is committed to
// status 200 — calling controller.error() at that point just resets the
// connection (net::ERR_EMPTY_RESPONSE) and the message never reaches the
// client. So we buffer the first content chunk before creating the
// Response: a connect/auth/rate-limit error surfaces as a proper error
// Response, and only a failure *after* that first chunk falls back to the
// in-stream STREAM_ERROR_MARKER, which the client parses out of the text.
async function createAnthropicStreamResponse(
  params: MessageStreamParams,
  onComplete?: (text: string) => Promise<void>
): Promise<Response> {
  const encoder = new TextEncoder();
  const chunks: string[] = [];
  let firstChunk: string | null = null;
  let iteratorDone = false;
  let iterator: AsyncIterator<MessageStreamEvent>;
  let abortUpstream: (() => void) | null = null;
  let stopReason: string | null = null;

  try {
    const stream = anthropic.messages.stream(params);
    abortUpstream = () => stream.abort();
    const streamIterator = stream[Symbol.asyncIterator]();
    while (firstChunk === null) {
      const { value, done } = await streamIterator.next();
      if (done) {
        iteratorDone = true;
        break;
      }
      if (value.type === 'content_block_delta' && value.delta.type === 'text_delta') {
        firstChunk = value.delta.text;
      } else if (value.type === 'message_delta') {
        stopReason = value.delta.stop_reason;
      }
    }
    iterator = streamIterator;
  } catch (err) {
    console.error('[stream-anthropic] error:', err);
    return new Response(toFriendlyStreamErrorMessage(err), { status: 502 });
  }

  if (firstChunk === null) {
    console.error('[stream-anthropic] empty response:', stopReason);
    return new Response(toIncompleteMessage(stopReason) ?? toFriendlyStreamErrorMessage(null), {
      status: 502,
    });
  }
  chunks.push(firstChunk);

  const readable = new ReadableStream({
    async start(controller) {
      try {
        controller.enqueue(encoder.encode(firstChunk));
        while (!iteratorDone) {
          const { value, done } = await iterator.next();
          if (done) break;
          if (value.type === 'content_block_delta' && value.delta.type === 'text_delta') {
            chunks.push(value.delta.text);
            controller.enqueue(encoder.encode(value.delta.text));
          } else if (value.type === 'message_delta') {
            stopReason = value.delta.stop_reason;
          }
        }
        // 잘렸거나 거절된 답변은 캐시에 남기지 않고, 화면에도 다시 시도할 수 있게 알린다.
        const incompleteMessage = toIncompleteMessage(stopReason);
        if (incompleteMessage) {
          console.error('[stream-anthropic] incomplete response:', stopReason);
          controller.enqueue(encoder.encode(STREAM_ERROR_MARKER + incompleteMessage));
        } else if (onComplete) {
          // 서버리스 함수는 응답이 닫히면 멈출 수 있어 저장을 먼저 끝낸다.
          await onComplete(chunks.join(''));
        }
        controller.close();
      } catch (err) {
        console.error('[stream-anthropic] error:', err);
        try {
          controller.enqueue(
            encoder.encode(STREAM_ERROR_MARKER + toFriendlyStreamErrorMessage(err))
          );
          controller.close();
        } catch {
          // client already disconnected (see cancel() below) — nothing left to deliver
        }
      }
    },
    // Fires when the client disconnects mid-stream (tab closed, navigated
    // away). Without this the loop above keeps pulling from Anthropic and
    // the upstream request runs to completion server-side for nothing.
    cancel(reason) {
      console.error('[stream-anthropic] client disconnected, aborting upstream:', reason);
      abortUpstream?.();
    },
  });

  return new Response(readable, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

export function streamAnthropicResponse(params: MessageStreamParams): Promise<Response> {
  return createAnthropicStreamResponse(params);
}

export function streamAnthropicResponseWithCache(
  params: MessageStreamParams,
  saveFn: (text: string) => Promise<void>
): Promise<Response> {
  return createAnthropicStreamResponse(params, saveFn);
}

'use client';

import { useState } from 'react';
import type { SajuInput } from '@/lib/saju-calculator';
import type { Gender } from '@/lib/birth';
import { MAX_QUESTION_LENGTH, splitFollowUps } from '@/lib/chat';
import { INPUT_CLASS, getFortuneYear } from '@/lib/constants';
import { useSajuChat } from '@/hooks/useSajuChat';

const getSuggestions = () => [
  `${getFortuneYear()}년에 이직해도 괜찮을까요?`,
  '나와 잘 맞는 사람은 어떤 사람이에요?',
  '돈을 모으려면 무엇을 조심해야 해요?',
];

function Bubble({ role, children }: { role: 'user' | 'assistant'; children: React.ReactNode }) {
  return (
    <div className={`flex ${role === 'user' ? 'justify-end' : 'justify-start'}`}>
      <p
        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
          role === 'user' ? 'bg-primary-gradient text-white' : 'bg-card-hover text-primary'
        }`}
      >
        {children}
      </p>
    </div>
  );
}

export default function SajuChat({ birth, gender }: { birth: SajuInput; gender: Gender }) {
  const { messages, question, answer, error, isStreaming, ask, abort, reset } = useSajuChat(
    birth,
    gender
  );
  const [draft, setDraft] = useState('');
  const last = messages.at(-1);
  const followUps =
    question === null && last?.role === 'assistant' ? splitFollowUps(last.content).followUps : [];
  const streamingAnswer = splitFollowUps(answer).answer;

  function submit(text: string) {
    if (isStreaming || !text.trim()) return;
    setDraft('');
    ask(text);
  }

  return (
    <div className="bg-card rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs text-muted">💬 내 사주에 물어보기</p>
        {messages.length > 0 && !isStreaming && (
          <button
            type="button"
            onClick={reset}
            className="min-h-11 -my-3 px-2 text-xs text-muted underline"
          >
            대화 지우기
          </button>
        )}
      </div>

      {messages.length === 0 && question === null ? (
        <div className="flex flex-col gap-2 mb-3">
          {getSuggestions().map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => submit(s)}
              className="text-left text-sm px-3.5 py-2.5 rounded-xl bg-card-hover text-primary"
            >
              {s}
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 mb-3" aria-live="polite" aria-busy={isStreaming}>
          {messages.map((m, i) => (
            <Bubble key={i} role={m.role}>
              {m.role === 'assistant' ? splitFollowUps(m.content).answer : m.content}
            </Bubble>
          ))}
          {question !== null && <Bubble role="user">{question}</Bubble>}
          {(isStreaming || answer) && (
            <Bubble role="assistant">
              {streamingAnswer || '사주를 살펴보고 있어요…'}
              {isStreaming && streamingAnswer && (
                <span className="animate-pulse opacity-70">▌</span>
              )}
            </Bubble>
          )}
        </div>
      )}

      {followUps.length > 0 && (
        <div
          className="flex flex-col items-start gap-2 mb-3"
          role="group"
          aria-label="이어서 물어보기"
        >
          {followUps.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => submit(s)}
              className="min-h-10 text-left text-sm px-3.5 py-2 rounded-xl border border-border text-primary hover:bg-card-hover transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-2 mb-3">
          <p className="text-xs text-hwa">{error}</p>
          {question !== null && (
            <button
              type="button"
              onClick={() => ask(question)}
              className="text-xs text-muted underline shrink-0"
            >
              다시 시도
            </button>
          )}
        </div>
      )}

      {isStreaming ? (
        <button
          type="button"
          onClick={abort}
          className="w-full py-2 rounded-xl bg-card-hover text-sm text-muted"
        >
          ✕ 답변 중단
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(draft);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={draft}
            maxLength={MAX_QUESTION_LENGTH}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="궁금한 것을 물어보세요"
            aria-label="질문 입력"
            className={INPUT_CLASS}
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="shrink-0 px-4 rounded-xl bg-primary-gradient text-white text-sm font-medium disabled:opacity-40"
          >
            질문
          </button>
        </form>
      )}
    </div>
  );
}

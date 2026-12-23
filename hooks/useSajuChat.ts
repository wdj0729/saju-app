'use client';

import { useCallback, useRef, useState } from 'react';
import type { ChatMessage } from '@/lib/ai-prompts';
import type { SajuInput } from '@/lib/saju-calculator';
import { makeBirthKey, type Gender } from '@/lib/birth';
import { loadChat, saveChat, clearChat } from '@/lib/chat-storage';
import { MAX_CONTEXT_MESSAGES } from '@/lib/chat';
import { useStreamingRequest } from './useStreamingRequest';

export function useSajuChat(birth: SajuInput, gender: Gender) {
  const storageKey = makeBirthKey(birth, gender);
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadChat(storageKey));
  const [question, setQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const pendingRef = useRef<{ history: ChatMessage[]; question: string } | null>(null);

  const {
    isStreaming,
    request,
    abort: abortRequest,
  } = useStreamingRequest({
    onStart: () => {
      setAnswer('');
      setError('');
    },
    onChunk: setAnswer,
    onComplete: (text) => {
      const pending = pendingRef.current;
      if (!pending) return;
      const next: ChatMessage[] = [
        ...pending.history,
        { role: 'user', content: pending.question },
        { role: 'assistant', content: text },
      ];
      pendingRef.current = null;
      setMessages(next);
      setQuestion(null);
      setAnswer('');
      saveChat(storageKey, next);
    },
    onError: setError,
  });

  const ask = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      pendingRef.current = { history: messages, question: trimmed };
      setQuestion(trimmed);
      void request('/api/chat', {
        birth,
        gender,
        messages: [
          ...messages.slice(-(MAX_CONTEXT_MESSAGES - 1)),
          { role: 'user', content: trimmed },
        ],
      });
    },
    [birth, gender, messages, request]
  );

  /** 답변을 멈추면 주고받은 내용이 완성되지 않으므로 그 질문은 대화에 남기지 않는다. */
  function abort() {
    abortRequest();
    pendingRef.current = null;
    setQuestion(null);
    setAnswer('');
  }

  function reset() {
    abort();
    setError('');
    setMessages([]);
    clearChat(storageKey);
  }

  return { messages, question, answer, error, isStreaming, ask, abort, reset };
}

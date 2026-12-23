import type { ChatMessage } from './ai-prompts';

export const MAX_QUESTION_LENGTH = 300;
const MAX_ANSWER_LENGTH = 4000;
/** 모델에 함께 보내는 최근 메시지 수. 항상 질문으로 시작해 질문으로 끝나도록 홀수로 둔다. */
export const MAX_CONTEXT_MESSAGES = 11;

export function parseChatMessages(v: unknown): ChatMessage[] | null {
  if (!Array.isArray(v) || v.length === 0 || v.length > MAX_CONTEXT_MESSAGES) return null;
  if (v.length % 2 === 0) return null;
  const messages: ChatMessage[] = [];
  for (const [i, item] of v.entries()) {
    const expectedRole = i % 2 === 0 ? 'user' : 'assistant';
    if (typeof item !== 'object' || item === null) return null;
    const { role, content } = item as Record<string, unknown>;
    if (role !== expectedRole || typeof content !== 'string') return null;
    let text = content.trim();
    if (text.length === 0) return null;
    if (role === 'user' && text.length > MAX_QUESTION_LENGTH) return null;
    // 지난 답변이 길다고 거절하면 그 대화에서는 더 질문할 수 없으므로 앞부분만 보낸다.
    if (text.length > MAX_ANSWER_LENGTH) {
      text = text.slice(0, MAX_ANSWER_LENGTH).replace(/[\uD800-\uDBFF]$/, '');
    }
    messages.push({ role: expectedRole, content: text });
  }
  return messages;
}

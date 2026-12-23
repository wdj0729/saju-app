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

/** AI가 답변 끝에 다음 질문을 붙일 때 쓰는 구분 표시 */
export const FOLLOW_UP_MARKER = '[다음 질문]';
const MAX_FOLLOW_UPS = 3;

/** 답변을 본문과 추천 질문으로 나눈다. 받는 도중이라 구분 표시가 잘려 있어도 본문에서 뺀다. */
export function splitFollowUps(text: string): { answer: string; followUps: string[] } {
  const start = text.indexOf(FOLLOW_UP_MARKER);
  if (start === -1) {
    let length = FOLLOW_UP_MARKER.length - 1;
    while (length > 0 && !text.endsWith(FOLLOW_UP_MARKER.slice(0, length))) length--;
    return { answer: text.slice(0, text.length - length).trimEnd(), followUps: [] };
  }
  const followUps = text
    .slice(start + FOLLOW_UP_MARKER.length)
    .split('\n')
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter((line) => line.length > 0 && line.length <= MAX_QUESTION_LENGTH)
    .slice(0, MAX_FOLLOW_UPS);
  return { answer: text.slice(0, start).trimEnd(), followUps };
}

/** 마지막 질문이 바로 앞 답변에서 추천한 질문인지 */
export function isFollowUpQuestion(messages: ChatMessage[]): boolean {
  const [answer, question] = messages.slice(-2);
  return Boolean(question) && splitFollowUps(answer.content).followUps.includes(question.content);
}

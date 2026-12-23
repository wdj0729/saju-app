import type { ChatMessage } from './ai-prompts';

const PREFIX = 'saju-chat:v1:';
const MAX_STORED_MESSAGES = 40;

function isChatMessage(v: unknown): v is ChatMessage {
  if (typeof v !== 'object' || v === null) return false;
  const { role, content } = v as Record<string, unknown>;
  return (role === 'user' || role === 'assistant') && typeof content === 'string';
}

/** 대화는 이 브라우저에만 저장한다. */
export function loadChat(key: string): ChatMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(PREFIX + key) ?? '[]');
    return Array.isArray(parsed) && parsed.every(isChatMessage) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveChat(key: string, messages: ChatMessage[]): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(messages.slice(-MAX_STORED_MESSAGES)));
  } catch {
    // 할당량 초과 또는 접근 불가 시 무시
  }
}

export function clearChat(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    // 접근 불가 시 무시
  }
}

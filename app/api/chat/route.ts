import type { NextRequest } from 'next/server';
import { buildChatPrompt, type ChatMessage } from '@/lib/ai-prompts';
import { parsePerson, type Person } from '@/lib/birth';
import { isFollowUpQuestion, parseChatMessages } from '@/lib/chat';
import { getKstDate } from '@/lib/kst';
import { getChatLimitResponse, getRateLimitResponse } from '@/lib/rate-limit';
import { parseBody, streamAnthropicResponse } from '@/lib/stream-anthropic';
import { recordUsage } from '@/lib/usage';

export const maxDuration = 60;

function parseChatRequest(v: unknown): { person: Person; messages: ChatMessage[] } | null {
  const person = parsePerson(v);
  if (!person) return null;
  const messages = parseChatMessages((v as Record<string, unknown>).messages);
  return messages ? { person, messages } : null;
}

export async function POST(req: NextRequest): Promise<Response> {
  const limited = await getRateLimitResponse(req);
  if (limited) return limited;
  const parsed = await parseBody(req, parseChatRequest);
  if (parsed instanceof Response) return parsed;
  const dailyLimited = await getChatLimitResponse(req);
  if (dailyLimited) return dailyLimited;
  const { person, messages } = parsed.data;
  const res = await streamAnthropicResponse(buildChatPrompt(person, getKstDate(), messages));
  if (res.ok) await recordUsage(isFollowUpQuestion(messages) ? 'chat:followup' : 'chat:typed');
  return res;
}

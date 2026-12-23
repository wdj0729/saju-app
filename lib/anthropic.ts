import Anthropic from '@anthropic-ai/sdk';

export const anthropic = new Anthropic();
export const AI_MODEL = 'claude-sonnet-5-6';

/**
 * Sonnet 5.6은 항상 추론한 뒤 답하고 추론을 끌 수 없다. 짧은 풀이에는 낮은 단계면 충분하며,
 * max_tokens는 추론에 쓰는 토큰까지 포함하므로 답변 길이보다 넉넉하게 잡아야 한다.
 */
export const AI_BASE_PARAMS = {
  model: AI_MODEL,
  thinking: { type: 'adaptive' },
  output_config: { effort: 'low' },
} as const;

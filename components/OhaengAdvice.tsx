'use client';

import { memo } from 'react';
import type { Ohaeng } from '@/lib/saju-data';
import { OHAENG_ADVICE } from '@/lib/ohaeng-advice';
import { OHAENG_NAME } from '@/lib/ganji-label';

interface OhaengAdviceProps {
  /** 보완하면 좋은 오행 */
  target: Ohaeng;
}

const TIPS = [
  { key: 'color' as const, emoji: '🎨' },
  { key: 'direction' as const, emoji: '🧭' },
  { key: 'food' as const, emoji: '🥘' },
  { key: 'activity' as const, emoji: '🏃' },
];

function OhaengAdvice({ target }: OhaengAdviceProps) {
  const entry = OHAENG_ADVICE[target];

  return (
    <div className="bg-card rounded-2xl p-4">
      <p className="text-xs text-muted mb-3">🌿 오행 균형 조언</p>
      <p className="text-sm font-semibold text-primary mb-3">
        {OHAENG_NAME[target]}({target})의 기운을 생활에서 채워보세요.
      </p>
      <div className="flex flex-col gap-2.5">
        {TIPS.map(({ key, emoji }) => (
          <div key={key} className="flex items-start gap-2.5">
            <span className="text-sm leading-relaxed">{emoji}</span>
            <div>
              <span className="text-sm font-semibold text-primary">{entry[key].label}&nbsp;</span>
              <span className="text-sm text-muted leading-relaxed">{entry[key].tip}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default memo(OhaengAdvice);

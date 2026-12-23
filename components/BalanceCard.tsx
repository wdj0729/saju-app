import { memo } from 'react';
import type { Ohaeng } from '@/lib/saju-data';
import type { SajuStructure } from '@/lib/saju-structure';
import { OHAENG_TEXT } from '@/lib/constants';
import { OHAENG_NAME } from '@/lib/ganji-label';
import { OHAENG_ADVICE } from '@/lib/ohaeng-advice';
import Disclosure from './Disclosure';
import OhaengChart from './OhaengChart';

const STRENGTH_TEXT: Record<SajuStructure['strength'], string> = {
  신강: '내 기운이 강한 편이에요. 스스로 밀고 나가는 힘이 있어요.',
  중화: '기운이 고르게 균형 잡힌 편이에요. 상황에 맞춰 유연하게 움직여요.',
  신약: '주변의 영향을 섬세하게 받는 편이에요. 좋은 환경과 사람을 만나면 크게 빛나요.',
};

const TIPS = [
  { key: 'color', emoji: '🎨' },
  { key: 'direction', emoji: '🧭' },
  { key: 'food', emoji: '🥘' },
  { key: 'activity', emoji: '🏃' },
] as const;

interface BalanceCardProps {
  ohaeng: Record<Ohaeng, number>;
  structure: SajuStructure;
}

/** 오행 분포 → 기운의 세기 → 보완할 기운 → 생활 조언을 한 흐름으로 보여준다. */
function BalanceCard({ ohaeng, structure }: BalanceCardProps) {
  const { strength, yongsin, yongsinReason } = structure;
  const advice = OHAENG_ADVICE[yongsin];
  return (
    <section aria-label="내 기운의 균형" className="bg-card rounded-2xl px-4 pt-4 pb-1">
      <p className="text-xs text-muted mb-4">⚖️ 내 기운의 균형</p>
      <OhaengChart ohaeng={ohaeng} />
      <p className="text-sm text-muted leading-relaxed mt-4">
        <span className="font-semibold text-primary">{strength}</span> · {STRENGTH_TEXT[strength]}
      </p>
      <p className="text-sm font-semibold text-primary mt-3 mb-1">
        도움이 되는 기운:{' '}
        <span className={OHAENG_TEXT[yongsin]}>
          {OHAENG_NAME[yongsin]}({yongsin})
        </span>
      </p>
      <p className="text-sm text-muted leading-relaxed">{yongsinReason}</p>
      <p className="text-xs text-muted leading-relaxed mt-2 mb-3">
        간이 판정이라 유파에 따라 다를 수 있어요.
      </p>
      <div className="border-t border-border">
        <Disclosure label={`🌿 ${OHAENG_NAME[yongsin]}의 기운을 생활에서 채우는 방법`}>
          {TIPS.map(({ key, emoji }) => (
            <div key={key} className="flex items-start gap-2.5">
              <span className="text-sm leading-relaxed">{emoji}</span>
              <p className="text-sm text-muted leading-relaxed">
                <span className="font-semibold text-primary">{advice[key].label}</span>{' '}
                {advice[key].tip}
              </p>
            </div>
          ))}
        </Disclosure>
      </div>
    </section>
  );
}

export default memo(BalanceCard);

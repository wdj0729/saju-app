import { memo } from 'react';
import type { SajuResult } from '@/lib/saju-calculator';
import { getSinsals, SINSAL_INFO } from '@/lib/sinsal';
import Disclosure from './Disclosure';

interface SinsalCardProps {
  saju: SajuResult;
}

function SinsalCard({ saju }: SinsalCardProps) {
  const sinsals = getSinsals(saju);
  if (sinsals.length === 0) return null;

  return (
    <div className="bg-card rounded-2xl px-4 py-1">
      <Disclosure
        label={
          <>
            ✨ 타고난 특징 · 신살 <span className="text-primary">{sinsals.join(', ')}</span>
          </>
        }
      >
        {sinsals.map((sinsal) => (
          <div key={sinsal}>
            <p className="text-sm font-semibold text-primary mb-0.5">{sinsal}</p>
            <p className="text-sm text-muted leading-relaxed">{SINSAL_INFO[sinsal].description}</p>
          </div>
        ))}
      </Disclosure>
    </div>
  );
}

export default memo(SinsalCard);

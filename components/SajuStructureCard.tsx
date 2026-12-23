'use client';

import { memo } from 'react';
import type { SajuStructure } from '@/lib/saju-structure';
import { OHAENG_TEXT } from '@/lib/constants';
import { OHAENG_NAME } from '@/lib/ganji-label';

const STRENGTH_TEXT: Record<SajuStructure['strength'], string> = {
  신강: '내 기운이 강한 편이에요. 스스로 밀고 나가는 힘이 있어요.',
  중화: '기운이 고르게 균형 잡힌 편이에요. 상황에 맞춰 유연하게 움직여요.',
  신약: '주변의 영향을 섬세하게 받는 편이에요. 좋은 환경과 사람을 만나면 크게 빛나요.',
};

function SajuStructureCard({ structure }: { structure: SajuStructure }) {
  const { strength, supportRatio, yongsin, yongsinReason, gyeokguk } = structure;
  return (
    <div className="bg-card rounded-2xl p-4">
      <p className="text-xs text-muted mb-3">⚖️ 사주의 균형</p>
      <div className="flex items-center justify-between mb-1.5">
        <p className="text-sm font-semibold text-primary">{strength}</p>
        <p className="text-xs text-muted">나를 돕는 기운 {supportRatio}%</p>
      </div>
      <div className="w-full bg-border rounded-full h-2 overflow-hidden mb-2">
        <div
          className="h-full rounded-full bg-primary-gradient"
          style={{ width: `${supportRatio}%` }}
        />
      </div>
      <p className="text-sm text-muted leading-relaxed mb-3">{STRENGTH_TEXT[strength]}</p>
      <p className="text-sm font-semibold text-primary mb-1">
        도움이 되는 기운:{' '}
        <span className={OHAENG_TEXT[yongsin]}>
          {OHAENG_NAME[yongsin]}({yongsin})
        </span>
      </p>
      <p className="text-sm text-muted leading-relaxed">{yongsinReason}</p>
      <p className="text-sm text-muted leading-relaxed mt-3">
        격국: {gyeokguk} · 자리별 가중치로 계산한 간이 판정이라 유파에 따라 다를 수 있어요.
      </p>
    </div>
  );
}

export default memo(SajuStructureCard);

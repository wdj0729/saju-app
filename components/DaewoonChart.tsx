'use client';

import { memo, useLayoutEffect, useRef, useState } from 'react';
import type { DaewoonResult } from '@/lib/daewoon';
import type { SajuResult } from '@/lib/saju-calculator';
import { GAN_OHAENG } from '@/lib/saju-data';
import { getDaewoonInterpretation } from '@/lib/daewoon-text';
import { OHAENG_TEXT } from '@/lib/constants';
import { OHAENG_NAME, formatGanji, readGanjiChar } from '@/lib/ganji-label';
import LuckYears from './LuckYears';

interface DaewoonChartProps {
  result: DaewoonResult;
  currentAge: number;
  saju: SajuResult;
  birthYear: number;
}

function DaewoonChart({ result, currentAge, saju, birthYear }: DaewoonChartProps) {
  const { pillars, daewoonSu, direction } = result;

  const currentIdx = pillars.findIndex((p) => currentAge >= p.startAge && currentAge <= p.endAge);
  const defaultIdx = currentIdx === -1 ? 0 : currentIdx;
  const [selectedIdx, setSelectedIdx] = useState(defaultIdx);

  const rowRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = rowRef.current;
    const card = row?.children[currentIdx];
    // scrollIntoView는 페이지까지 함께 움직이므로 목록만 옮긴다.
    if (!row || !(card instanceof HTMLElement)) return;
    row.scrollLeft = card.offsetLeft - (row.clientWidth - card.offsetWidth) / 2;
  }, [currentIdx]);

  const selected = pillars[selectedIdx];
  const interpretation = getDaewoonInterpretation(
    GAN_OHAENG[saju.ilgan],
    selected.ganElement,
    selected.jiElement
  );

  const isCurrentSelected = selectedIdx === currentIdx;
  const isPastSelected = currentIdx !== -1 && selectedIdx < currentIdx;

  return (
    <div className="bg-card rounded-2xl p-4">
      <p className="text-xs text-muted mb-1">🌊 10년마다 바뀌는 큰 흐름 · 대운</p>
      <p className="text-xs text-muted mb-4">
        {daewoonSu}세부터 10년 단위로 바뀌어요 ({direction})
      </p>

      {/* 가로 스크롤 카드 행 */}
      <div className="relative">
        <div ref={rowRef} className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
          {pillars.map((pillar, i) => {
            const isCurrent = i === currentIdx;
            const isPast = currentIdx !== -1 && i < currentIdx;
            const isSelected = i === selectedIdx;
            const futureSteps = currentIdx === -1 ? i : i - currentIdx;
            const opacity = isPast ? 0.35 : isCurrent ? 1 : Math.max(0.45, 1 - futureSteps * 0.1);

            return (
              <button
                key={pillar.gan + pillar.ji}
                onClick={() => setSelectedIdx(i)}
                aria-label={`${pillar.startAge}~${pillar.endAge}세 대운 ${formatGanji(pillar.gan, pillar.ji)}`}
                aria-pressed={isSelected}
                className="flex-shrink-0 rounded-xl p-2.5 text-center transition-all"
                style={{
                  minWidth: '58px',
                  opacity,
                  background: isSelected
                    ? 'linear-gradient(135deg, rgba(102,126,234,0.25), rgba(118,75,162,0.25))'
                    : 'var(--color-card-hover)',
                  border: `1px solid ${isSelected ? 'rgba(102,126,234,0.7)' : 'transparent'}`,
                }}
              >
                {isCurrent && (
                  <div
                    className="text-xs text-center mb-1 leading-none"
                    style={{ color: '#a0a0ff' }}
                  >
                    현재
                  </div>
                )}
                <div className={`text-lg font-bold leading-none ${OHAENG_TEXT[pillar.ganElement]}`}>
                  {pillar.gan}
                </div>
                <div
                  className={`text-lg font-bold leading-none mt-0.5 ${OHAENG_TEXT[pillar.jiElement]}`}
                >
                  {pillar.ji}
                </div>
                <div className="text-xs text-primary mt-1">
                  {readGanjiChar(pillar.gan)}
                  {readGanjiChar(pillar.ji)}
                </div>
                <div className="text-xs text-muted mt-1">
                  {pillar.startAge}~{pillar.endAge}세
                </div>
                <div className="text-[11px] text-muted mt-0.5">
                  {birthYear + pillar.startAge}~{birthYear + pillar.endAge}
                </div>
              </button>
            );
          })}
        </div>
        <div
          className="absolute right-0 top-0 bottom-2 w-8 pointer-events-none"
          style={{ background: 'linear-gradient(to right, transparent, var(--color-card))' }}
        />
      </div>

      {/* 상세 패널 */}
      <div
        className="rounded-xl p-4 mt-3"
        style={{
          background: isCurrentSelected
            ? 'linear-gradient(135deg, rgba(102,126,234,0.1), rgba(118,75,162,0.1))'
            : isPastSelected
              ? 'rgba(255,255,255,0.03)'
              : 'rgba(255,255,255,0.04)',
          border: `1px solid ${isCurrentSelected ? 'rgba(102,126,234,0.3)' : 'var(--color-border)'}`,
        }}
      >
        <div className="flex items-center gap-4">
          <div className="text-center">
            <div
              className={`font-serif text-3xl font-bold leading-none ${OHAENG_TEXT[selected.ganElement]}`}
            >
              {selected.gan}
            </div>
            <div
              className={`font-serif text-3xl font-bold leading-none mt-1 ${OHAENG_TEXT[selected.jiElement]}`}
            >
              {selected.ji}
            </div>
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-primary mb-0.5">{interpretation.label}</p>
            <p className="text-xs text-muted">
              {selected.startAge} ~ {selected.endAge}세
            </p>
            <p className="text-xs text-muted">
              {birthYear + selected.startAge} ~ {birthYear + selected.endAge}년
            </p>
            <p className="text-xs text-muted mt-0.5">
              {formatGanji(selected.gan, selected.ji)} · {OHAENG_NAME[selected.ganElement]}·
              {OHAENG_NAME[selected.jiElement]}의 기운
            </p>
          </div>
        </div>
        <p className="text-sm text-muted leading-relaxed mt-3">{interpretation.desc}</p>
      </div>

      <LuckYears
        key={selectedIdx}
        saju={saju}
        startYear={birthYear + selected.startAge}
        isCurrentDaewoon={isCurrentSelected}
      />
    </div>
  );
}

export default memo(DaewoonChart);

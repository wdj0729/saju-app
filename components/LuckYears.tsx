'use client';

import { useMemo, useState } from 'react';
import { OHAENG_TEXT } from '@/lib/constants';
import { formatGanji, readGanjiChar } from '@/lib/ganji-label';
import { getCurrentLuck, getMonthLucks, getYearLuck, type Luck } from '@/lib/luck-flow';
import type { SajuResult } from '@/lib/saju-calculator';

interface LuckCellProps {
  luck: Luck;
  title: string;
  /** 화면 낭독기가 읽을 날짜 */
  dateLabel: string;
  nowLabel: string | null;
  isSelected: boolean;
  onClick: () => void;
  expanded?: boolean;
}

function LuckCell({
  luck,
  title,
  dateLabel,
  nowLabel,
  isSelected,
  onClick,
  expanded,
}: LuckCellProps) {
  const { pillar, sipsin } = luck;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={expanded === undefined ? isSelected : undefined}
      aria-expanded={expanded}
      aria-label={[`${dateLabel} ${formatGanji(pillar.gan, pillar.ji)}`, sipsin, nowLabel]
        .filter(Boolean)
        .join(', ')}
      className={`rounded-xl border py-2 text-center transition-colors ${
        isSelected
          ? 'bg-[#667eea]/25 border-[#667eea]/70'
          : `bg-card-hover ${nowLabel ? 'border-accent/60' : 'border-transparent'}`
      }`}
    >
      <span className={`block text-xs ${nowLabel ? 'text-accent' : 'text-muted'}`}>{title}</span>
      <span className="block text-base font-bold leading-tight mt-0.5">
        <span className={OHAENG_TEXT[pillar.ganElement]}>{pillar.gan}</span>
        <span className={OHAENG_TEXT[pillar.jiElement]}>{pillar.ji}</span>
      </span>
      <span className="block text-xs text-primary">
        {readGanjiChar(pillar.gan)}
        {readGanjiChar(pillar.ji)}
      </span>
      <span className="block text-[11px] text-muted">{sipsin}</span>
    </button>
  );
}

interface LuckYearsProps {
  saju: SajuResult;
  birthYear: number;
  startYear: number;
  isCurrentDaewoon: boolean;
}

/** 대운 10년을 연도별로 보여주고, 연도를 누르면 그해의 열두 달을 펼친다. */
export default function LuckYears({
  saju,
  birthYear,
  startYear,
  isCurrentDaewoon,
}: LuckYearsProps) {
  const [current] = useState(() => getCurrentLuck(Date.now()));
  const [openYear, setOpenYear] = useState<number | null>(null);
  const [monthIndex, setMonthIndex] = useState<number | null>(null);

  const years = useMemo(() => {
    // 대운은 만 나이로 바뀌어 11개 해에 걸친다. 지금 대운이면 올해가 빠지지 않게 앞뒤로 늘린다.
    const first = isCurrentDaewoon ? Math.min(startYear, current.year) : startYear;
    const last = isCurrentDaewoon ? Math.max(startYear + 9, current.year) : startYear + 9;
    return Array.from({ length: last - first + 1 }, (_, i) => ({
      year: first + i,
      luck: getYearLuck(saju, first + i),
    }));
  }, [saju, startYear, isCurrentDaewoon, current.year]);
  const months = useMemo(
    () => (openYear === null ? [] : getMonthLucks(saju, openYear)),
    [saju, openYear]
  );

  function toggleYear(year: number) {
    setOpenYear(openYear === year ? null : year);
    setMonthIndex(year === current.year ? current.monthIndex : null);
  }

  const opened = years.find(({ year }) => year === openYear);
  const month = monthIndex === null ? undefined : months[monthIndex];

  return (
    <div className="mt-5">
      <p className="text-xs text-muted mb-2">📆 연도를 누르면 달별 흐름이 보여요</p>
      <div role="group" aria-label="연도별 흐름" className="grid grid-cols-5 gap-1.5">
        {years.map(({ year, luck }) => (
          <LuckCell
            key={year}
            luck={luck}
            title={String(year)}
            dateLabel={`${year}년`}
            nowLabel={year === current.year ? '올해' : null}
            isSelected={year === openYear}
            expanded={year === openYear}
            onClick={() => toggleYear(year)}
          />
        ))}
      </div>

      {opened && (
        <div className="mt-4">
          <p className="text-sm font-semibold text-primary mb-1">
            {opened.year}년 {formatGanji(opened.luck.pillar.gan, opened.luck.pillar.ji)}
            <span className="font-normal text-muted">
              {' '}
              · 만 {opened.year - birthYear}세가 되는 해
            </span>
          </p>
          <p className="text-sm text-muted leading-relaxed mb-3">{opened.luck.summary}</p>
          <div
            role="group"
            aria-label={`${opened.year}년 달별 흐름`}
            className="grid grid-cols-4 gap-1.5"
          >
            {months.map((m, i) => (
              <LuckCell
                key={i}
                luck={m}
                title={`${m.start.month}/${m.start.day}~`}
                dateLabel={`${m.start.year}년 ${m.start.month}월 ${m.start.day}일부터`}
                nowLabel={
                  opened.year === current.year && i === current.monthIndex ? '이번 달' : null
                }
                isSelected={i === monthIndex}
                onClick={() => setMonthIndex(i)}
              />
            ))}
          </div>
          {month && (
            <p className="text-sm text-muted leading-relaxed mt-3" aria-live="polite">
              <span className="font-semibold text-primary">
                {month.start.month}월 {month.start.day}일부터
              </span>{' '}
              {month.summary}
            </p>
          )}
          <p className="text-xs text-muted leading-relaxed mt-3">
            사주에서는 1일이 아니라 절기에 달이 바뀌어요. 한 해도 입춘(2월 초)에 시작해요.
          </p>
        </div>
      )}
    </div>
  );
}

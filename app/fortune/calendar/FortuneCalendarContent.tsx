'use client';

import { useMemo, useState } from 'react';
import { loadSession } from '@/lib/session';
import { getFortuneCalendar, type CalendarDay } from '@/lib/fortune-calendar';
import { getPeriodFortune } from '@/lib/period-fortune';
import { getKstDate } from '@/lib/kst';
import { useSessionOrRedirect } from '@/hooks/useSessionOrRedirect';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import BackButton from '@/components/BackButton';
import DailyGuideList from '@/components/DailyGuideList';
import SessionExpiredPage from '@/components/SessionExpiredPage';
import { FortuneCalendarSkeleton } from './FortuneCalendarSkeleton';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const GOOD_SCORE = 80;
const CAREFUL_SCORE = 60;

function scoreColor(score: number): string {
  if (score >= GOOD_SCORE) return 'text-mok';
  return score < CAREFUL_SCORE ? 'text-hwa' : 'text-muted';
}

function formatDay({ date, weekday }: CalendarDay): string {
  return `${date.month}월 ${date.day}일 ${WEEKDAYS[weekday]}요일`;
}

export default function FortuneCalendarContent() {
  const session = useSessionOrRedirect(loadSession, null);
  const [today] = useState(() => getKstDate());
  const [selectedIdx, setSelectedIdx] = useState(0);
  const saju = session && session !== 'not-found' ? session.result : null;
  const days = useMemo(() => (saju ? getFortuneCalendar(saju, today) : []), [saju, today]);
  useDocumentTitle(saju ? '30일 운세 캘린더 — 사주팔자' : undefined);

  if (session === 'not-found') {
    return <SessionExpiredPage redirectPath="/saju?next=/fortune/calendar" />;
  }
  if (!session) return <FortuneCalendarSkeleton />;

  const selected = days[selectedIdx];
  const { summary } = getPeriodFortune(session.result, '오늘', selected.date);

  return (
    <div className="flex flex-col flex-1">
      <header className="flex items-center gap-3 px-4 min-h-14 border-b border-border">
        <BackButton href="/fortune" label="운세" />
        <h1 className="flex-1 min-w-0 truncate text-sm font-semibold text-primary">
          {session.input.name ? `${session.input.name}의 30일 캘린더` : '30일 운세 캘린더'}
        </h1>
      </header>

      <div className="flex flex-col gap-4 px-4 py-6 flex-1">
        <div className="bg-card rounded-2xl p-3">
          <div className="grid grid-cols-7 mb-1" aria-hidden="true">
            {WEEKDAYS.map((weekday) => (
              <span key={weekday} className="text-center text-xs text-muted py-1">
                {weekday}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, i) => {
              const { date, guide, isBest } = day;
              const isSelected = i === selectedIdx;
              return (
                <button
                  key={`${date.month}-${date.day}`}
                  type="button"
                  onClick={() => setSelectedIdx(i)}
                  aria-pressed={isSelected}
                  aria-label={`${formatDay(day)} ${guide.score}점${isBest ? ', 가장 좋은 날' : ''}`}
                  style={i === 0 ? { gridColumnStart: day.weekday + 1 } : undefined}
                  className={`min-h-14 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    isSelected ? 'border-[#667eea] bg-card-hover' : 'border-transparent'
                  } ${isBest ? 'bg-mok/15' : 'hover:bg-card-hover'}`}
                >
                  <span className="text-xs text-primary whitespace-nowrap">
                    {i === 0 ? '오늘' : date.day === 1 ? `${date.month}/1` : date.day}
                  </span>
                  <span className={`text-sm font-semibold ${scoreColor(guide.score)}`}>
                    {guide.score}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted leading-relaxed mt-3 px-1">
            초록 바탕은 가장 좋은 3일이에요. 재미로 봐 주세요.
          </p>
        </div>

        <section aria-label="고른 날의 운세" aria-live="polite" className="bg-card rounded-2xl p-4">
          <div className="flex items-center justify-between gap-3 mb-1.5">
            <p className="text-xs text-muted">
              {formatDay(selected)}
              {selected.isBest && <span className="text-mok"> · 가장 좋은 날</span>}
            </p>
            <p className="text-lg font-bold text-primary shrink-0">{selected.guide.score}점</p>
          </div>
          <p className="text-sm text-primary leading-relaxed">{summary}</p>
          <DailyGuideList guide={selected.guide} />
        </section>
      </div>
    </div>
  );
}

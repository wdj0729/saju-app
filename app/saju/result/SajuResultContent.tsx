'use client';

import { useMemo } from 'react';
import { loadSession } from '@/lib/session';
import { formatBirth } from '@/lib/birth-label';
import { analyzeStructure } from '@/lib/saju-structure';
import { getSajuSummary } from '@/lib/saju-summary';
import { calculateDaewoon, calcMadeAge } from '@/lib/daewoon';
import { useStoredSession } from '@/hooks/useStoredSession';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import SajuSummaryCard from '@/components/SajuSummaryCard';
import SajuGrid from '@/components/SajuGrid';
import IljuCard from '@/components/IljuCard';
import BalanceCard from '@/components/BalanceCard';
import SinsalCard from '@/components/SinsalCard';
import DaewoonChart from '@/components/DaewoonChart';
import BackButton from '@/components/BackButton';
import SessionExpiredPage from '@/components/SessionExpiredPage';
import { SajuResultSkeleton } from './SajuResultSkeleton';

export default function SajuResultContent() {
  const session = useStoredSession(loadSession);

  // 음력 생일이나 업데이트 전 세션도 양력 생일로 나이를 계산한다.
  const currentAge = useMemo(() => {
    if (!session || session === 'not-found') return 0;
    const { year, month, day } = session.result.solar ?? session.input;
    return calcMadeAge(year, month, day);
  }, [session]);

  const daewoon = useMemo(() => {
    if (!session || session === 'not-found' || !session.input.gender) return null;
    return calculateDaewoon(
      session.input,
      session.input.gender,
      session.result.year,
      session.result.month,
      currentAge
    );
  }, [session, currentAge]);

  const structure = useMemo(
    () => (session && session !== 'not-found' ? analyzeStructure(session.result) : null),
    [session]
  );
  const solarBirth = session && session !== 'not-found' ? session.result.solar : undefined;
  const birthYear =
    solarBirth?.year ?? (session && session !== 'not-found' ? session.input.year : 0);

  const summary = useMemo(
    () =>
      session && session !== 'not-found' && daewoon
        ? getSajuSummary(session.result, daewoon, currentAge)
        : null,
    [session, daewoon, currentAge]
  );

  const docTitle =
    session && session !== 'not-found'
      ? `${session.input.name ? `${session.input.name}의 사주` : '사주 결과'} — 사주팔자`
      : undefined;
  useDocumentTitle(docTitle);

  if (session === 'not-found') return <SessionExpiredPage />;
  if (!session) return <SajuResultSkeleton />;

  const { input, result } = session;
  const displayName = input.name ? `${input.name}의 사주` : '사주 결과';

  return (
    <div className="flex flex-col flex-1">
      <header className="flex items-center gap-3 px-4 min-h-14 border-b border-border">
        <BackButton href="/?edit=1" label="다시 입력하기" />
        <h1 className="flex-1 min-w-0 truncate text-sm font-semibold text-primary">
          {displayName}
        </h1>
      </header>

      <div className="flex flex-col gap-6 px-4 py-6 flex-1">
        <section aria-label="만세력">
          <SajuGrid
            year={result.year}
            month={result.month}
            day={result.day}
            hour={result.hour}
            caption={
              <>
                <p className="text-xs text-muted text-center leading-relaxed">
                  {formatBirth(input, result.solar)}
                </p>
                {result.adjustedTime && (
                  <p className="text-xs text-muted text-center">
                    🕐 서머타임·지역 보정 후 {result.adjustedTime} 기준으로 계산했어요
                  </p>
                )}
                {result.isTermDay && (
                  <p className="text-xs text-to text-center leading-relaxed">
                    절기가 바뀌는 날에 태어나 시각에 따라 월주가 달라질 수 있어요. 태어난 시를 알면
                    더 정확해져요.
                  </p>
                )}
              </>
            }
          />
        </section>

        {summary && <SajuSummaryCard summary={summary} />}

        {/* 타고난 것부터 시간에 따라 바뀌는 것 순서로 읽는다. */}
        <IljuCard gan={result.day.gan} ji={result.day.ji} />

        <SinsalCard saju={result} />

        {structure && <BalanceCard ohaeng={result.ohaeng} structure={structure} />}

        {daewoon && (
          <section aria-label="대운">
            <DaewoonChart
              result={daewoon}
              currentAge={currentAge}
              saju={result}
              birthYear={birthYear}
            />
          </section>
        )}
      </div>
    </div>
  );
}

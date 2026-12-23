'use client';

import { useCallback, useMemo } from 'react';
import { loadSession } from '@/lib/session';
import { useSessionOrRedirect } from '@/hooks/useSessionOrRedirect';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useYearlySections } from '@/hooks/useYearlySections';
import YearlySections from '@/components/YearlySections';
import MonthlyFortune from '@/components/MonthlyFortune';
import BackButton from '@/components/BackButton';
import { SkeletonBox, SkeletonHeader } from '@/components/Skeleton';
import SessionExpiredPage from '@/components/SessionExpiredPage';
import { getFortuneYear, getFortuneGanjee } from '@/lib/constants';
import { makeAiCacheKey } from '@/lib/ai-cache';
import { makeBirthKey } from '@/lib/birth';
import { toSajuInput } from '@/lib/birth-form';
import { formatIlgan } from '@/lib/ganji-label';

function YearlyFortuneSkeleton() {
  return (
    <div className="flex flex-col flex-1">
      <SkeletonHeader titleWidth="w-32" />
      <div className="flex flex-col gap-4 px-4 py-6 flex-1">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-card rounded-2xl p-4 flex flex-col gap-2">
            <SkeletonBox className="h-3 w-24" />
            <SkeletonBox className="h-4 w-full" />
            <SkeletonBox className="h-4 w-[80%]" />
            <SkeletonBox className="h-4 w-[60%]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function YearlyFortuneContent() {
  const session = useSessionOrRedirect(loadSession, null);
  const fortuneYear = getFortuneYear();
  const fortuneGanjee = getFortuneGanjee(fortuneYear);
  const birth = useMemo(
    () => (session && session !== 'not-found' ? toSajuInput(session.input) : null),
    [session]
  );
  const gender = session && session !== 'not-found' ? session.input.gender : 'M';
  const { sections, activeSection, isStreaming, aiError, request, abort } = useYearlySections(
    birth ? makeAiCacheKey('yearly', makeBirthKey(birth, gender), fortuneYear) : undefined
  );

  const handleRequest = useCallback(() => {
    if (birth) request('/api/yearly-fortune', { birth, gender });
  }, [request, birth, gender]);

  const docTitle =
    session && session !== 'not-found'
      ? `${session.input.name ? `${session.input.name}의 ` : ''}${fortuneYear} 신년운세 — 사주팔자`
      : undefined;
  useDocumentTitle(docTitle);

  if (session === 'not-found')
    return <SessionExpiredPage redirectPath="/saju?next=/fortune/yearly" />;
  if (!session) return <YearlyFortuneSkeleton />;

  const { input, result } = session;

  return (
    <div className="flex flex-col flex-1">
      <header className="flex items-center gap-3 px-4 min-h-14 border-b border-border">
        <BackButton href="/saju/result" label="내 사주" />
        <h1 className="text-sm font-semibold text-primary">
          {input.name ? `${input.name} · ${fortuneYear} 신년운세` : `${fortuneYear} 신년운세`}
        </h1>
      </header>

      <div className="flex flex-col gap-4 px-4 py-6 flex-1">
        <div className="bg-card rounded-2xl p-4">
          <p className="text-xs text-muted mb-1">
            ✨ {fortuneYear}년 {fortuneGanjee}
          </p>
          <p className="text-xs text-primary">
            나를 뜻하는 글자 {formatIlgan(result.ilgan)} · AI 신년운세 분석
          </p>
        </div>

        <YearlySections
          sections={sections}
          activeSection={activeSection}
          isStreaming={isStreaming}
          aiError={aiError}
          onRequest={handleRequest}
          onAbort={abort}
        />

        <div className="border-t border-border pt-4">
          <MonthlyFortune birth={birth!} gender={gender} />
        </div>
      </div>
    </div>
  );
}

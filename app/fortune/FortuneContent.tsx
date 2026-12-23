'use client';

import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { loadSession } from '@/lib/session';
import { getPeriodFortune, type FortunePeriodKey } from '@/lib/period-fortune';
import { getKstDate } from '@/lib/kst';
import { makeBirthKey } from '@/lib/birth';
import { toSajuInput } from '@/lib/birth-form';
import { useSessionOrRedirect } from '@/hooks/useSessionOrRedirect';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import ShareButton from '@/components/ShareButton';
import BackButton from '@/components/BackButton';
import AiContent from '@/components/AiContent';
import { useAiText } from '@/hooks/useAiText';
import { makeAiCacheKey } from '@/lib/ai-cache';
import { SkeletonBox, SkeletonHeader } from '@/components/Skeleton';
import SessionExpiredPage from '@/components/SessionExpiredPage';
import { OHAENG_LABEL } from '@/lib/constants';

const PERIODS: FortunePeriodKey[] = ['오늘', '이달', '올해'];
const PILLAR_UNIT: Record<FortunePeriodKey, string> = { 오늘: '일', 이달: '월', 올해: '년' };

function FortuneSkeleton() {
  return (
    <div className="flex flex-col flex-1">
      <SkeletonHeader titleWidth="w-28" />
      <div className="flex border-b border-border">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex-1 py-3 flex justify-center">
            <SkeletonBox className="h-4 w-8" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-4 px-4 py-6 flex-1">
        <div className="bg-card rounded-2xl p-4 flex flex-col gap-2">
          <SkeletonBox className="h-3 w-32" />
          <SkeletonBox className="h-4 w-full" />
          <SkeletonBox className="h-4 w-full" />
          <SkeletonBox className="h-4 w-3/4" />
        </div>
        <div className="bg-card rounded-2xl p-4 flex flex-col gap-2">
          <SkeletonBox className="h-3 w-24" />
          <SkeletonBox className="h-10 w-full rounded-xl" />
        </div>
      </div>
      <div className="flex gap-3 px-4 pb-8">
        <SkeletonBox className="flex-1 h-12 rounded-2xl" />
        <SkeletonBox className="h-12 w-12 rounded-2xl" />
      </div>
    </div>
  );
}

export default function FortuneContent() {
  const router = useRouter();
  const session = useSessionOrRedirect(loadSession, null);
  const [activeTab, setActiveTab] = useState<FortunePeriodKey>('오늘');
  const [isExpanded, setIsExpanded] = useState(false);

  const [today] = useState(() => getKstDate());

  const fortuneDayCacheKey = useMemo(() => {
    if (!session || session === 'not-found') return undefined;
    return makeAiCacheKey(
      'daily',
      makeBirthKey(session.input, session.input.gender),
      `${today.year}-${today.month}-${today.day}`
    );
  }, [session, today]);

  const { aiText, isStreaming, aiError, request, abort } = useAiText(fortuneDayCacheKey);
  const todayDateStr = `${today.year}년 ${today.month}월 ${today.day}일`;

  const handleAiRequest = useCallback(() => {
    if (!session || session === 'not-found') return;
    void request('/api/ai-analysis', {
      birth: toSajuInput(session.input),
      gender: session.input.gender,
    });
  }, [request, session]);

  const docTitle =
    session && session !== 'not-found'
      ? `${session.input.name ? `${session.input.name}의 ` : ''}${activeTab} 운세 · ${session.result.ilgan} 일간 — 사주팔자`
      : undefined;
  useDocumentTitle(docTitle);

  if (session === 'not-found') return <SessionExpiredPage redirectPath="/saju" />;
  if (!session) return <FortuneSkeleton />;

  const { ilgan } = session.result;
  const currentPeriod = getPeriodFortune(session.result, activeTab, today);
  const { pillar } = currentPeriod;
  const pillarText = `${pillar.gan}${pillar.ji}${PILLAR_UNIT[activeTab]} (${OHAENG_LABEL[pillar.ganElement]})`;

  function handleTabChange(tab: FortunePeriodKey) {
    setActiveTab(tab);
    setIsExpanded(false);
  }

  return (
    <div className="flex flex-col flex-1">
      <header className="flex items-center gap-3 px-4 py-4 border-b border-border">
        <BackButton href="/saju/result" label="내 사주" />
        <h1 className="text-sm font-semibold text-primary">
          {session.input.name ? `${session.input.name} · ${ilgan} 일간` : `${ilgan} 일간`}
        </h1>
      </header>

      <div className="flex border-b border-border" role="tablist" aria-label="운세 기간 선택">
        {PERIODS.map((period) => (
          <button
            key={period}
            id={`fortune-tab-${period}`}
            role="tab"
            aria-selected={activeTab === period}
            aria-controls="fortune-tabpanel"
            onClick={() => handleTabChange(period)}
            className={`flex-1 py-3 text-sm font-medium transition-colors relative ${
              activeTab === period ? 'text-primary' : 'text-muted'
            }`}
          >
            {period}
            {activeTab === period && (
              <span
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-gradient"
                aria-hidden="true"
              />
            )}
          </button>
        ))}
      </div>

      <div
        id="fortune-tabpanel"
        className="flex flex-col gap-4 px-4 py-6 flex-1"
        role="tabpanel"
        aria-labelledby={`fortune-tab-${activeTab}`}
      >
        <div className="bg-card rounded-2xl overflow-hidden">
          <div className="p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-muted">
                💫 {activeTab}의 운세 · {ilgan} 일간
              </p>
              <p className="text-xs text-muted">{pillarText}</p>
            </div>
            <p className="text-sm text-primary leading-relaxed">{currentPeriod.summary}</p>
          </div>

          <button
            onClick={() => setIsExpanded((prev) => !prev)}
            className="w-full px-4 py-2.5 flex items-center justify-between border-t border-border text-xs text-muted hover:text-primary transition-colors"
          >
            <span>영역별 상세</span>
            <span>{isExpanded ? '∧ 접기' : '∨ 자세히'}</span>
          </button>

          {isExpanded && (
            <div className="px-4 pb-4 pt-3 flex flex-col gap-3">
              {(Object.entries(currentPeriod.details) as [string, string][]).map(([key, value]) => (
                <div key={key}>
                  <span className="text-xs text-muted font-medium">{key}</span>
                  <p className="text-sm text-primary leading-relaxed mt-0.5">{value}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-card rounded-2xl p-4">
          <p className="text-xs text-muted mb-3">🤖 AI 심층 분석</p>
          <AiContent
            aiText={aiText}
            isStreaming={isStreaming}
            aiError={aiError}
            onRequest={handleAiRequest}
            onAbort={abort}
          />
        </div>
      </div>

      <div className="flex gap-3 px-4 pb-8">
        <button
          onClick={() => router.push('/compatibility')}
          className="flex-1 py-3 rounded-2xl bg-card text-muted text-sm font-medium hover:bg-card-hover transition-colors"
        >
          💑 궁합 보기
        </button>
        <ShareButton
          cardProps={{
            type: 'fortune',
            name: session.input.name,
            ilgan,
            period: activeTab,
            summary: currentPeriod.summary,
            date: todayDateStr,
          }}
          filename="fortune.png"
          shareTitle={`${activeTab} 운세`}
        />
      </div>
    </div>
  );
}

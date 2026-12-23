'use client';

import { useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { loadCompatSession } from '@/lib/compatibility';
import { useSessionOrRedirect } from '@/hooks/useSessionOrRedirect';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import ShareButton from '@/components/ShareButton';
import BackButton from '@/components/BackButton';
import AiContent from '@/components/AiContent';
import { useAiText } from '@/hooks/useAiText';
import { makeAiCacheKey } from '@/lib/ai-cache';
import { makeBirthKey } from '@/lib/birth';
import { OHAENG_ORDER, OHAENG_BAR } from '@/lib/constants';
import { OHAENG_NAME } from '@/lib/ganji-label';
import { SkeletonBox, SkeletonHeader } from '@/components/Skeleton';
import SessionExpiredPage from '@/components/SessionExpiredPage';

function CompatibilityResultSkeleton() {
  return (
    <div className="flex flex-col flex-1">
      <SkeletonHeader titleWidth="w-20" />
      <div className="flex flex-col gap-4 px-4 py-6 flex-1">
        <div className="bg-card rounded-2xl p-5 flex flex-col items-center gap-3">
          <SkeletonBox className="h-4 w-28" />
          <SkeletonBox className="h-16 w-24" />
          <SkeletonBox className="h-4 w-20" />
        </div>
        <div className="bg-card rounded-2xl p-4 flex flex-col gap-3">
          <SkeletonBox className="h-3 w-20" />
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-2">
              <SkeletonBox className="flex-1 h-3" />
              <SkeletonBox className="h-3 w-4 shrink-0" />
              <SkeletonBox className="flex-1 h-3" />
            </div>
          ))}
        </div>
        <div className="bg-card rounded-2xl p-4 flex flex-col gap-2">
          <SkeletonBox className="h-3 w-20" />
          <SkeletonBox className="h-4 w-full" />
          <SkeletonBox className="h-4 w-4/5" />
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

export default function CompatibilityResultContent() {
  const router = useRouter();
  const session = useSessionOrRedirect(loadCompatSession, null);
  const cacheKey = useMemo(() => {
    if (!session || session === 'not-found') return undefined;
    const { personA, personB } = session;
    if (!personA.input || !personB.input) return undefined;
    return makeAiCacheKey(
      'compat',
      makeBirthKey(personA.input, personA.gender),
      makeBirthKey(personB.input, personB.gender)
    );
  }, [session]);
  const { aiText, isStreaming, aiError, request, abort } = useAiText(cacheKey);

  const handleAiRequest = useCallback(() => {
    if (!session || session === 'not-found') return;
    const { personA, personB } = session;
    if (!personA.input || !personB.input) {
      // 업데이트 전에 저장된 결과에는 생년월일시가 없어 다시 입력받아야 한다.
      router.push('/compatibility');
      return;
    }
    request('/api/compatibility-analysis', {
      personA: { birth: personA.input, gender: personA.gender },
      personB: { birth: personB.input, gender: personB.gender },
    });
  }, [request, router, session]);

  const { maxA, maxB } = useMemo(() => {
    if (!session || session === 'not-found') return { maxA: 1, maxB: 1 };
    return {
      maxA: Math.max(...Object.values(session.compatibility.ohaengA), 1),
      maxB: Math.max(...Object.values(session.compatibility.ohaengB), 1),
    };
  }, [session]);

  const docTitle =
    session && session !== 'not-found'
      ? `${session.personA.name || '나'} ♡ ${session.personB.name || '상대'} 궁합 결과 — 사주팔자`
      : undefined;
  useDocumentTitle(docTitle);

  if (session === 'not-found')
    return (
      <SessionExpiredPage
        redirectPath="/compatibility"
        redirectLabel="두 사람 정보 입력하기"
        title="먼저 두 사람의 정보를 알려주세요"
        showProfiles={false}
      />
    );
  if (!session) return <CompatibilityResultSkeleton />;

  const { personA, personB, compatibility } = session;
  const { score, grade, gradeLabel, summary, ohaengA, ohaengB, factors } = compatibility;

  const nameA = personA.name || '나';
  const nameB = personB.name || '상대';

  return (
    <div className="flex flex-col flex-1">
      <header className="flex items-center gap-3 px-4 min-h-14 border-b border-border">
        <BackButton href="/compatibility?edit=1" label="다시 입력하기" />
        <h1 className="text-sm font-semibold text-primary">궁합 결과</h1>
      </header>

      <div className="flex flex-col gap-4 px-4 py-6 flex-1">
        <div className="bg-card rounded-2xl p-5 flex flex-col items-center gap-2">
          <p className="text-sm text-muted">
            {nameA} ♡ {nameB}
          </p>
          <p
            className="text-6xl font-bold"
            style={{
              background: 'linear-gradient(to right, #667eea, #764ba2)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {score}
          </p>
          <p className="text-sm font-semibold text-primary">
            {grade} · {gradeLabel}
          </p>
        </div>

        <div className="bg-card rounded-2xl p-4">
          <p className="text-xs text-muted mb-3">오행 비교</p>
          <div className="flex justify-between text-xs text-muted mb-2 px-6">
            <span>{nameA}</span>
            <span>{nameB}</span>
          </div>
          {OHAENG_ORDER.map((key) => (
            <div key={key} className="flex items-center gap-2 mb-2">
              <div className="flex-1 flex justify-end">
                <div className="w-full bg-border rounded-full h-3 overflow-hidden flex flex-row-reverse">
                  <div
                    className={`h-full rounded-full ${OHAENG_BAR[key]}`}
                    style={{ width: `${(ohaengA[key] / maxA) * 100}%` }}
                  />
                </div>
              </div>
              <span className="text-xs text-muted w-7 text-center shrink-0">
                {OHAENG_NAME[key]}
              </span>
              <div className="flex-1">
                <div className="w-full bg-border rounded-full h-3 overflow-hidden">
                  <div
                    className={`h-full rounded-full opacity-70 ${OHAENG_BAR[key]}`}
                    style={{ width: `${(ohaengB[key] / maxB) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-card rounded-2xl p-4">
          <p className="text-xs text-muted mb-2">💫 궁합 해석</p>
          <p className="text-sm text-primary leading-relaxed">{summary}</p>
        </div>

        {factors && (
          <div className="bg-card rounded-2xl p-4">
            <p className="text-xs text-muted mb-3">🔍 점수는 이렇게 나왔어요 (기준 60점)</p>
            <div className="flex flex-col gap-3">
              {factors.map(({ label, detail, delta }) => (
                <div key={label} className="flex items-start gap-3">
                  <span
                    className={`text-xs font-semibold w-9 shrink-0 text-right ${
                      delta > 0 ? 'text-mok' : delta < 0 ? 'text-hwa' : 'text-muted'
                    }`}
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-primary mb-0.5">{label}</p>
                    <p className="text-sm text-muted leading-relaxed">{detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-card rounded-2xl p-4">
          <p className="text-xs text-muted mb-3">🤖 AI 심층 분석</p>
          <AiContent
            aiText={aiText}
            isStreaming={isStreaming}
            aiError={aiError}
            onRequest={handleAiRequest}
            onAbort={abort}
            requestLabel="AI 궁합 분석 요청하기"
          />
        </div>
      </div>

      <div className="flex gap-3 px-4 pb-8">
        <button
          onClick={() => router.push('/compatibility?edit=1')}
          className="flex-1 py-3 rounded-2xl bg-card text-muted text-sm font-medium hover:bg-card-hover transition-colors"
        >
          다시 분석하기
        </button>
        <ShareButton
          cardProps={{
            type: 'compatibility',
            nameA,
            nameB,
            ilganA: personA.result.ilgan,
            ilganB: personB.result.ilgan,
            score,
            grade,
            gradeLabel,
            summary,
          }}
          filename="compatibility-result.png"
          shareTitle="궁합 결과"
        />
      </div>
    </div>
  );
}

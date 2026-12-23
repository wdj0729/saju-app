'use client';

import { memo, useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { loadSession } from '@/lib/session';
import { makeAiCacheKey } from '@/lib/ai-cache';
import { makeBirthKey } from '@/lib/birth';
import { toSajuInput } from '@/lib/birth-form';
import { getKstDate } from '@/lib/kst';
import { analyzeStructure } from '@/lib/saju-structure';
import { GAN_OHAENG, JI_OHAENG } from '@/lib/saju-data';
import { OHAENG_TEXT } from '@/lib/constants';
import { getYearPillar } from '@/lib/saju-calculator';
import type { Ohaeng } from '@/lib/saju-data';
import { getSeunInterpretation } from '@/lib/seun-text';
import { saveProfile, isProfileSaved } from '@/lib/profiles';
import { encodeSajuShare } from '@/lib/saju-share';
import { calculateDaewoon, calcMadeAge } from '@/lib/daewoon';
import { useSessionOrRedirect } from '@/hooks/useSessionOrRedirect';
import { useAiSections } from '@/hooks/useAiSections';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import SajuGrid from '@/components/SajuGrid';
import IljuCard from '@/components/IljuCard';
import OhaengChart from '@/components/OhaengChart';
import OhaengAdvice from '@/components/OhaengAdvice';
import SinsalCard from '@/components/SinsalCard';
import SajuStructureCard from '@/components/SajuStructureCard';
import SajuChat from '@/components/SajuChat';
import DaewoonChart from '@/components/DaewoonChart';
import AiSections from '@/components/AiSections';
import ShareButton from '@/components/ShareButton';
import BackButton from '@/components/BackButton';
import SessionExpiredPage from '@/components/SessionExpiredPage';
import { SajuResultSkeleton } from './SajuResultSkeleton';

const SeunSection = memo(function SeunSection({
  ilganElement,
  todayYear,
  todayMonth,
  todayDate,
}: {
  ilganElement: Ohaeng;
  todayYear: number;
  todayMonth: number;
  todayDate: number;
}) {
  const seun = getYearPillar(todayYear, todayMonth, todayDate);
  const relation = getSeunInterpretation(ilganElement, GAN_OHAENG[seun.gan]);

  return (
    <div className="bg-card rounded-2xl p-4">
      <p className="text-xs text-muted mb-3">세운 (歲運) · {todayYear}년</p>
      <div className="flex items-center gap-4">
        <div className="text-center">
          <div
            className={`font-serif text-3xl font-bold leading-none ${OHAENG_TEXT[GAN_OHAENG[seun.gan]]}`}
          >
            {seun.gan}
          </div>
          <div
            className={`font-serif text-3xl font-bold leading-none mt-1 ${OHAENG_TEXT[JI_OHAENG[seun.ji]]}`}
          >
            {seun.ji}
          </div>
        </div>
        <div className="flex-1">
          <p className="text-xs font-semibold text-primary mb-0.5">{relation.label}</p>
          <p className="text-xs text-muted leading-relaxed">{relation.desc}</p>
        </div>
      </div>
    </div>
  );
});

export default function SajuResultContent() {
  const router = useRouter();
  const [isSaved, setIsSaved] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const cacheKey = useMemo(() => {
    const s = loadSession();
    if (!s) return undefined;
    return makeAiCacheKey('saju', makeBirthKey(s.input, s.input.gender), getKstDate().year);
  }, []);

  const { sections, activeSection, isStreaming, aiError, request, abort } = useAiSections(cacheKey);
  const session = useSessionOrRedirect(loadSession, null, (s) =>
    setIsSaved(isProfileSaved(s.input))
  );

  const [today] = useState(() => getKstDate());

  const daewoon = useMemo(() => {
    if (!session || session === 'not-found' || !session.input.gender) return null;
    return calculateDaewoon(
      session.input,
      session.input.gender,
      session.result.year,
      session.result.month
    );
  }, [session]);

  const structure = useMemo(
    () => (session && session !== 'not-found' ? analyzeStructure(session.result) : null),
    [session]
  );
  const sajuInput = useMemo(
    () => (session && session !== 'not-found' ? toSajuInput(session.input) : null),
    [session]
  );

  // 음력 생일이나 업데이트 전 세션도 양력 생일로 나이를 계산한다.
  const solarBirth = session && session !== 'not-found' ? session.result.solar : undefined;
  const birthYear =
    solarBirth?.year ?? (session && session !== 'not-found' ? session.input.year : 0);
  const currentAge = useMemo(() => {
    if (!session || session === 'not-found') return 0;
    const { year, month, day } = session.result.solar ?? session.input;
    return calcMadeAge(year, month, day);
  }, [session]);

  const handleAiRequest = useCallback(() => {
    if (!session || session === 'not-found') return;
    request('/api/saju-analysis', {
      birth: toSajuInput(session.input),
      gender: session.input.gender,
    });
  }, [request, session]);

  const handleSave = useCallback(() => {
    if (!session || session === 'not-found') return;
    try {
      saveProfile(session.input, session.result.ilgan);
      setIsSaved(true);
    } catch {
      // localStorage unavailable or quota exceeded — ignore silently
    }
  }, [session]);

  const handleLinkShare = useCallback(() => {
    if (!session || session === 'not-found') return;
    // 생년월일시는 # 뒤에 담아 서버와 방문 통계에 남지 않게 하고, 이름은 넣지 않는다.
    const encoded = encodeSajuShare({
      ...toSajuInput(session.input),
      gender: session.input.gender,
    });
    const url = `${window.location.origin}/saju/share#d=${encoded}`;
    navigator.clipboard.writeText(url).then(
      () => {
        setLinkCopied(true);
        setTimeout(() => setLinkCopied(false), 2000);
      },
      () => {
        // clipboard 접근 거부 또는 HTTPS 미지원 — silent fail
      }
    );
  }, [session]);

  const docTitle =
    session && session !== 'not-found'
      ? `${session.input.name ? `${session.input.name}의 사주` : '사주 결과'} · ${session.result.ilgan} 일간 — 사주팔자`
      : undefined;
  useDocumentTitle(docTitle);

  if (session === 'not-found') return <SessionExpiredPage redirectPath="/saju" />;
  if (!session) return <SajuResultSkeleton />;

  const { input, result } = session;
  const displayName = input.name ? `${input.name}의 사주` : '사주 결과';

  return (
    <div className="flex flex-col flex-1">
      <header className="flex items-center gap-3 px-4 py-4 border-b border-border">
        <BackButton href="/saju" label="다시 입력하기" />
        <h1 className="text-sm font-semibold text-primary">{displayName}</h1>
      </header>

      <div className="flex flex-col gap-6 px-4 py-6 flex-1">
        <SajuGrid year={result.year} month={result.month} day={result.day} hour={result.hour} />

        {result.adjustedTime && (
          <p className="text-xs text-muted text-center">
            🕐 서머타임·지역 보정 후 {result.adjustedTime} 기준으로 계산했어요
          </p>
        )}
        {result.isTermDay && (
          <p className="text-xs text-to text-center leading-relaxed">
            절기가 바뀌는 날에 태어나 시각에 따라 월주가 달라질 수 있어요. 태어난 시를 알면 더
            정확해져요.
          </p>
        )}

        <IljuCard gan={result.day.gan} ji={result.day.ji} />

        <div className="bg-card rounded-2xl p-4">
          <p className="text-xs text-muted mb-4">오행 분포</p>
          <OhaengChart ohaeng={result.ohaeng} />
        </div>

        {structure && <SajuStructureCard structure={structure} />}

        {structure && <OhaengAdvice target={structure.yongsin} />}

        <SinsalCard saju={result} />

        <SeunSection
          ilganElement={GAN_OHAENG[result.ilgan]}
          todayYear={today.year}
          todayMonth={today.month}
          todayDate={today.day}
        />

        <div className="bg-card rounded-2xl p-4">
          <p className="text-xs text-muted mb-3">🤖 AI 심층 분석</p>
          <AiSections
            sections={sections}
            activeSection={activeSection}
            isStreaming={isStreaming}
            aiError={aiError}
            onRequest={handleAiRequest}
            onAbort={abort}
          />
        </div>

        {sajuInput && <SajuChat birth={sajuInput} gender={input.gender} />}

        {daewoon && (
          <DaewoonChart
            result={daewoon}
            currentAge={currentAge}
            ilganElement={GAN_OHAENG[result.ilgan]}
            birthYear={birthYear}
          />
        )}
      </div>

      <div className="flex flex-col gap-3 px-4 pb-8">
        <div className="flex gap-3">
          <button
            onClick={() => router.push('/fortune/yearly')}
            className="flex-1 py-3 rounded-2xl bg-primary-gradient text-white text-sm font-medium"
          >
            ✨ 신년운세
          </button>
          <button
            onClick={() => router.push('/fortune')}
            className="flex-1 py-3 rounded-2xl bg-card text-muted text-sm font-medium hover:bg-card-hover transition-colors"
          >
            💫 오늘 운세
          </button>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => router.push('/compatibility')}
            className="flex-1 py-3 rounded-2xl bg-card text-muted text-sm font-medium hover:bg-card-hover transition-colors"
          >
            💑 궁합 보기
          </button>
          <button
            onClick={handleSave}
            disabled={isSaved}
            className="bg-card text-muted py-3 px-4 rounded-2xl hover:bg-card-hover transition-colors disabled:opacity-50"
            aria-label="프로필 저장"
          >
            {isSaved ? '✓' : '💾'}
          </button>
          <button
            onClick={handleLinkShare}
            className="bg-card text-muted py-3 px-4 rounded-2xl hover:bg-card-hover transition-colors"
            aria-label="링크 복사"
          >
            {linkCopied ? '✓' : '🔗'}
          </button>
          <ShareButton
            cardProps={{
              type: 'saju',
              name: input.name,
              ilgan: result.ilgan,
              pillars: {
                year: result.year.gan + result.year.ji,
                month: result.month.gan + result.month.ji,
                day: result.day.gan + result.day.ji,
                hour: result.hour ? result.hour.gan + result.hour.ji : undefined,
              },
              ohaeng: result.ohaeng,
            }}
            filename="saju-result.png"
            shareTitle="내 사주 결과"
          />
        </div>
      </div>
    </div>
  );
}

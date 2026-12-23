'use client';

import { memo, useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { loadSession } from '@/lib/session';
import { makeAiCacheKey } from '@/lib/ai-cache';
import { makeBirthKey } from '@/lib/birth';
import { toSajuInput } from '@/lib/birth-form';
import { analyzeStructure } from '@/lib/saju-structure';
import { GAN_OHAENG, JI_OHAENG } from '@/lib/saju-data';
import { OHAENG_TEXT, getFortuneYear } from '@/lib/constants';
import { formatGanji } from '@/lib/ganji-label';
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
  year,
}: {
  ilganElement: Ohaeng;
  year: number;
}) {
  const seun = getYearPillar(year, 6, 1);
  const relation = getSeunInterpretation(ilganElement, GAN_OHAENG[seun.gan]);

  return (
    <div className="bg-card rounded-2xl p-4">
      <p className="text-xs text-muted mb-3">
        📅 {year}년의 흐름 · {formatGanji(seun.gan, seun.ji, '년')}
      </p>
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
          <p className="text-sm font-semibold text-primary mb-0.5">{relation.label}</p>
          <p className="text-sm text-muted leading-relaxed">{relation.desc}</p>
        </div>
      </div>
    </div>
  );
});

export default function SajuResultContent() {
  const router = useRouter();
  const [isSaved, setIsSaved] = useState(false);
  const [linkStatus, setLinkStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  const session = useSessionOrRedirect(loadSession, null, (s) =>
    setIsSaved(isProfileSaved(s.input))
  );
  // 첫 화면부터 저장된 풀이를 보여주려고 세션을 직접 읽고, 프로필을 골라 세션이 바뀌면 다시 계산한다.
  const cacheKey = useMemo(() => {
    const s = session && session !== 'not-found' ? session : loadSession();
    if (!s) return undefined;
    return makeAiCacheKey('saju', makeBirthKey(s.input, s.input.gender), getFortuneYear());
  }, [session]);

  const { sections, activeSection, isStreaming, aiError, request, abort } = useAiSections(cacheKey);

  const [fortuneYear] = useState(() => getFortuneYear());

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
  const sajuInput = useMemo(
    () => (session && session !== 'not-found' ? toSajuInput(session.input) : null),
    [session]
  );

  const solarBirth = session && session !== 'not-found' ? session.result.solar : undefined;
  const birthYear =
    solarBirth?.year ?? (session && session !== 'not-found' ? session.input.year : 0);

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
        setLinkStatus('copied');
        setTimeout(() => setLinkStatus('idle'), 2000);
      },
      () => {
        // clipboard 접근 거부 또는 HTTPS 미지원
        setLinkStatus('failed');
      }
    );
  }, [session]);

  const docTitle =
    session && session !== 'not-found'
      ? `${session.input.name ? `${session.input.name}의 사주` : '사주 결과'} — 사주팔자`
      : undefined;
  useDocumentTitle(docTitle);

  if (session === 'not-found') return <SessionExpiredPage redirectPath="/saju" />;
  if (!session) return <SajuResultSkeleton />;

  const { input, result } = session;
  const displayName = input.name ? `${input.name}의 사주` : '사주 결과';

  return (
    <div className="flex flex-col flex-1">
      <header className="flex items-center gap-3 px-4 min-h-14 border-b border-border">
        <BackButton href="/saju?edit=1" label="다시 입력하기" />
        <h1 className="flex-1 min-w-0 truncate text-sm font-semibold text-primary">
          {displayName}
        </h1>
        <button
          onClick={handleSave}
          disabled={isSaved}
          className="shrink-0 min-h-10 px-3 rounded-xl bg-card text-primary text-sm font-medium hover:bg-card-hover transition-colors disabled:text-muted"
        >
          {isSaved ? '✓ 저장됨' : '💾 저장'}
        </button>
      </header>

      <div className="flex flex-col gap-6 px-4 py-6 flex-1">
        {!isSaved && (
          <p className="text-xs text-muted text-center -mb-2">
            저장해 두면 다음에 다시 입력하지 않아도 돼요.
          </p>
        )}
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

        <div className="bg-card rounded-2xl p-4">
          <p className="text-xs text-muted mb-4">오행 분포</p>
          <OhaengChart ohaeng={result.ohaeng} />
        </div>

        {structure && <SajuStructureCard structure={structure} />}

        {structure && <OhaengAdvice target={structure.yongsin} />}

        <SinsalCard saju={result} />

        <SeunSection ilganElement={GAN_OHAENG[result.ilgan]} year={fortuneYear} />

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
        <button
          onClick={() => router.push('/compatibility')}
          className="py-3 rounded-2xl bg-card text-muted text-sm font-medium hover:bg-card-hover transition-colors"
        >
          💑 이 사주로 궁합 보기
        </button>
        <div className="grid grid-cols-2 gap-3 items-start">
          <button
            onClick={handleLinkShare}
            className="bg-card text-muted text-sm font-medium py-3 px-4 rounded-2xl hover:bg-card-hover transition-colors"
          >
            {linkStatus === 'copied' ? '✓ 복사했어요' : '🔗 링크 복사'}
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
        {linkStatus === 'failed' && (
          <p role="alert" className="text-xs text-hwa text-center">
            링크를 복사하지 못했어요. 브라우저의 복사 권한을 확인해주세요.
          </p>
        )}
      </div>
    </div>
  );
}

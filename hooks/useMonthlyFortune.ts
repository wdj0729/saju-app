'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { makeAiCacheKey, saveAiCache, loadAiCache } from '@/lib/ai-cache';
import {
  parseYearlySections,
  emptyYearlySections,
  YEARLY_SECTION_KEYS,
} from '@/lib/yearly-sections';
import type { YearlySectionKey } from '@/lib/yearly-sections';
import type { SajuInput } from '@/lib/saju-calculator';
import { makeBirthKey, type Gender } from '@/lib/birth';
import { getFortuneYear } from '@/lib/constants';
import { getKstDate } from '@/lib/kst';
import { useStreamingRequest } from './useStreamingRequest';

const REVERSED_MONTHLY_KEYS = [...YEARLY_SECTION_KEYS].reverse();

export interface MonthlyFortuneInput {
  birth: SajuInput;
  gender: Gender;
}

export interface UseMonthlyFortuneReturn {
  selectedMonth: number;
  setSelectedMonth: (m: number) => void;
  sections: Record<YearlySectionKey, string>;
  activeSection: YearlySectionKey | null;
  isStreaming: boolean;
  aiError: string;
  hasCachedResult: boolean;
  requestAi: () => void;
  abort: () => void;
}

export function useMonthlyFortune(input: MonthlyFortuneInput): UseMonthlyFortuneReturn {
  const fortuneYear = getFortuneYear();
  // 12월에는 다음 해 운세를 보여주므로 1월부터 시작한다.
  const [initialMonth] = useState(() => {
    const today = getKstDate();
    return today.year === fortuneYear ? today.month : 1;
  });
  const [selectedMonth, setSelectedMonthState] = useState(initialMonth);
  const requestedMonthRef = useRef(initialMonth);
  const [sections, setSections] = useState<Record<YearlySectionKey, string>>(emptyYearlySections());
  const [activeSection, setActiveSection] = useState<YearlySectionKey | null>(null);
  const [aiError, setAiError] = useState('');
  const [hasCachedResult, setHasCachedResult] = useState(false);

  const birthKey = makeBirthKey(input.birth, input.gender);
  const makeCacheKey = useCallback(
    (month: number) => makeAiCacheKey('monthly', birthKey, fortuneYear, month),
    [birthKey, fortuneYear]
  );

  const loadCache = useCallback(
    (month: number) => {
      const cached = loadAiCache(makeCacheKey(month));
      if (cached) {
        const validated = YEARLY_SECTION_KEYS.reduce(
          (acc, k) => {
            acc[k] = typeof cached[k] === 'string' ? cached[k] : '';
            return acc;
          },
          {} as Record<YearlySectionKey, string>
        );
        setSections(validated);
        setHasCachedResult(true);
      } else {
        setSections(emptyYearlySections());
        setHasCachedResult(false);
      }
      setAiError('');
    },
    [makeCacheKey]
  );

  useEffect(() => {
    loadCache(selectedMonth);
  }, [selectedMonth, loadCache]);

  const { isStreaming, request, abort } = useStreamingRequest({
    onStart: () => {
      setSections(emptyYearlySections());
      setActiveSection(null);
      setAiError('');
      setHasCachedResult(false);
    },
    onChunk: (text) => {
      const parsed = parseYearlySections(text);
      setSections(parsed);
      setActiveSection(REVERSED_MONTHLY_KEYS.find((k) => parsed[k].length > 0) ?? null);
    },
    onComplete: (text) => {
      const final = parseYearlySections(text);
      setSections(final);
      setActiveSection(null);
      setHasCachedResult(true);
      saveAiCache(makeCacheKey(requestedMonthRef.current), final);
    },
    onError: (msg) => {
      setActiveSection(null);
      setAiError(msg);
    },
  });

  function setSelectedMonth(m: number) {
    abort();
    setActiveSection(null);
    setSelectedMonthState(m);
  }

  function requestAi() {
    requestedMonthRef.current = selectedMonth;
    request('/api/monthly-fortune', { ...input, month: selectedMonth });
  }

  return {
    selectedMonth,
    setSelectedMonth,
    sections,
    activeSection,
    isStreaming,
    aiError,
    hasCachedResult,
    requestAi,
    abort,
  };
}

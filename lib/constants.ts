import type { Ohaeng } from '@/lib/saju-data';
import { getKstDate, type YMD } from '@/lib/kst';

/** 한 해의 흐름을 말할 때 기준이 되는 해. 12월에는 며칠 남지 않은 올해 대신 다음 해를 본다. */
export function getFocusYear({ year, month }: YMD): number {
  return month === 12 ? year + 1 : year;
}

export function getFortuneYear(now: Date = new Date()): number {
  return getFocusYear(getKstDate(now));
}

export const INPUT_CLASS =
  'w-full bg-card border border-border rounded-xl px-4 py-3 text-primary text-base appearance-none';
export const LABEL_CLASS = 'block text-xs text-muted mb-1.5';

export const SIJIN = [
  { label: '조자시 (00:00 ~ 01:00)', value: 0 },
  { label: '축시 (01:00 ~ 03:00)', value: 1 },
  { label: '인시 (03:00 ~ 05:00)', value: 3 },
  { label: '묘시 (05:00 ~ 07:00)', value: 5 },
  { label: '진시 (07:00 ~ 09:00)', value: 7 },
  { label: '사시 (09:00 ~ 11:00)', value: 9 },
  { label: '오시 (11:00 ~ 13:00)', value: 11 },
  { label: '미시 (13:00 ~ 15:00)', value: 13 },
  { label: '신시 (15:00 ~ 17:00)', value: 15 },
  { label: '유시 (17:00 ~ 19:00)', value: 17 },
  { label: '술시 (19:00 ~ 21:00)', value: 19 },
  { label: '해시 (21:00 ~ 23:00)', value: 21 },
  { label: '야자시 (23:00 ~ 24:00)', value: 23 },
] as const;

export const OHAENG_ORDER: Ohaeng[] = ['목', '화', '토', '금', '수'];

export const OHAENG_BAR: Record<Ohaeng, string> = {
  목: 'bg-mok',
  화: 'bg-hwa',
  토: 'bg-to',
  금: 'bg-geum',
  수: 'bg-su',
};

export const OHAENG_COLORS: Record<Ohaeng, string> = {
  목: '#4ade80',
  화: '#f87171',
  토: '#facc15',
  금: '#e2e8f0',
  수: '#60a5fa',
};

export const OHAENG_TEXT: Record<Ohaeng, string> = {
  목: 'text-mok',
  화: 'text-hwa',
  토: 'text-to',
  금: 'text-geum',
  수: 'text-su',
};

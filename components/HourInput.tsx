'use client';

import { SIJIN, INPUT_CLASS, LABEL_CLASS } from '@/lib/constants';
import { BIRTH_PLACES, isBirthPlace, type BirthPlace } from '@/lib/birth-places';
import type { ZiRule } from '@/lib/saju-calculator';
import type { TimeMode } from '@/lib/birth-form';

export interface BirthTime {
  hour: number | null;
  minute?: number | null;
  place?: BirthPlace | null;
  ziRule?: ZiRule;
  timeMode?: TimeMode;
}

interface HourInputProps {
  value: BirthTime;
  onChange: (patch: Partial<BirthTime>) => void;
  /** 지역에 따라 시주가 바뀔 때의 안내 */
  placeHint?: string | null;
}

const MODES: { mode: TimeMode; label: string }[] = [
  { mode: 'exact', label: '정확한 시각' },
  { mode: 'sijin', label: '시간대만' },
  { mode: 'unknown', label: '모름' },
];

/** 시계의 시(0~23)를 시진 선택지의 값으로 바꾼다. */
export function clockHourToSijin(hour: number): number {
  if (hour === 0 || hour === 23) return hour;
  return hour % 2 === 0 ? hour - 1 : hour;
}

const pad = (n: number) => String(n).padStart(2, '0');

function getMode({ hour, minute, timeMode }: BirthTime): TimeMode {
  if (hour === null) return timeMode ?? 'unknown';
  return minute === null || minute === undefined ? 'sijin' : 'exact';
}

export default function HourInput({ value, onChange, placeHint }: HourInputProps) {
  const mode = getMode(value);
  // 출생지 보정으로 0시대도 전날 밤 11시대가 될 수 있어 자시 전체에서 묻는다.
  const isNearMidnight = value.hour === 23 || (mode === 'exact' && value.hour === 0);

  function selectMode(next: TimeMode) {
    if (next === mode) return;
    // 정확한 시각에서 시간대로 바꿀 때는 해당하는 시진을 골라 둔다.
    const keepHour = next === 'sijin' && value.hour !== null;
    onChange({
      timeMode: next,
      hour: keepHour ? clockHourToSijin(value.hour!) : null,
      minute: null,
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-1.5" role="group" aria-label="태어난 시 입력 방법">
        {MODES.map(({ mode: m, label }) => (
          <button
            key={m}
            type="button"
            onClick={() => selectMode(m)}
            aria-pressed={mode === m}
            className={`flex-1 text-xs px-2 py-2.5 rounded-xl transition-colors ${
              mode === m ? 'bg-primary-gradient text-white' : 'bg-card text-muted'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === 'exact' && (
        <>
          <input
            type="time"
            aria-label="태어난 시각"
            value={value.hour === null ? '' : `${pad(value.hour)}:${pad(value.minute ?? 0)}`}
            onChange={(e) => {
              // 시각을 지우면 이전 값으로 계산되지 않게 함께 비운다.
              if (e.target.value === '') onChange({ timeMode: 'exact', hour: null, minute: null });
              const [h, m] = e.target.value.split(':').map(Number);
              if (Number.isInteger(h) && Number.isInteger(m)) onChange({ hour: h, minute: m });
            }}
            className={INPUT_CLASS}
          />
          <label className={LABEL_CLASS} style={{ marginBottom: 0 }}>
            태어난 지역
            <select
              value={value.place ?? ''}
              onChange={(e) =>
                onChange({ place: isBirthPlace(e.target.value) ? e.target.value : null })
              }
              className={`${INPUT_CLASS} mt-1.5`}
            >
              <option value="">모름 · 해외 (지역 보정 안 함)</option>
              {Object.keys(BIRTH_PLACES).map((place) => (
                <option key={place} value={place}>
                  {place}
                </option>
              ))}
            </select>
          </label>
          <p role="status" className="text-xs text-to leading-relaxed empty:hidden">
            {placeHint}
          </p>
          <p className="text-xs text-muted leading-relaxed">
            지역을 고르면 실제 해의 위치에 맞춰 시각을 보정해요. 서울은 약 32분을 빼요. 서머타임은
            자동으로 반영돼요.
          </p>
        </>
      )}

      {mode === 'sijin' && (
        <div role="listbox" aria-label="시진 선택" className="grid grid-cols-2 gap-1.5">
          {SIJIN.map((s) => (
            <button
              key={s.value}
              type="button"
              role="option"
              aria-selected={value.hour === s.value}
              onClick={() => onChange({ hour: s.value, minute: null })}
              className={`text-xs px-2 py-2.5 rounded-xl text-left transition-colors ${
                value.hour === s.value
                  ? 'bg-primary-gradient text-white'
                  : 'bg-card text-muted hover:bg-card-hover hover:text-primary'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      {isNearMidnight && (
        <label className="flex items-start gap-2 text-xs text-muted leading-relaxed">
          <input
            type="checkbox"
            checked={value.ziRule === 'zi'}
            onChange={(e) => onChange({ ziRule: e.target.checked ? 'zi' : 'midnight' })}
            className="mt-0.5"
          />
          밤 11시부터 다음 날로 보기 (정자시 기준). 유파에 따라 다르며, 선택하지 않으면 자정에
          날짜가 바뀌어요.
        </label>
      )}
    </div>
  );
}

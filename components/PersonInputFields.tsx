'use client';

import { useMemo, type ReactNode } from 'react';
import { INPUT_CLASS, LABEL_CLASS } from '@/lib/constants';
import { getMaxDay, normalizeBirthForm, type BirthDraft } from '@/lib/birth-form';
import { hasLeapMonth } from '@/lib/korean-lunar';
import { getPlaceHint } from '@/lib/place-hint';
import DateInput from './DateInput';
import HourInput from './HourInput';

interface PersonInputFieldsProps {
  value: BirthDraft;
  onChange: (value: BirthDraft) => void;
  showOptionalHints?: boolean;
  namePlaceholder?: string;
  compact?: boolean;
  label?: string;
  profileChips?: ReactNode;
}

const CALENDARS = [
  { label: '양력', isLunar: false, isLeapMonth: false },
  { label: '음력', isLunar: true, isLeapMonth: false },
  { label: '음력 윤달', isLunar: true, isLeapMonth: true },
];

export default function PersonInputFields({
  value,
  onChange,
  showOptionalHints = false,
  namePlaceholder,
  compact = false,
  label,
  profileChips,
}: PersonInputFieldsProps) {
  const update = (patch: Partial<BirthDraft>) =>
    onChange(normalizeBirthForm({ ...value, ...patch }));
  const placeHint = useMemo(() => getPlaceHint(value), [value]);
  const optionClass = (selected: boolean) =>
    `flex-1 ${compact ? 'py-2' : 'py-2.5'} rounded-xl text-sm font-medium transition-colors disabled:opacity-40 ${
      selected ? 'bg-primary-gradient text-white' : 'bg-card text-muted'
    }`;

  const fields = (
    <>
      <div>
        <label className={LABEL_CLASS}>이름{showOptionalHints ? ' (선택)' : ''}</label>
        <input
          type="text"
          value={value.name}
          maxLength={20}
          onChange={(e) => update({ name: e.target.value })}
          placeholder={namePlaceholder}
          className={INPUT_CLASS}
        />
      </div>
      <div>
        <label className={LABEL_CLASS}>성별</label>
        <div className="flex gap-2">
          {(['M', 'F'] as const).map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={value.gender === g}
              onClick={() => update({ gender: g })}
              className={optionClass(value.gender === g)}
            >
              {g === 'M' ? '남성' : '여성'}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className={LABEL_CLASS}>양력 / 음력</label>
        <div className="flex gap-2">
          {CALENDARS.map(({ label: calendarLabel, isLunar, isLeapMonth }) => (
            <button
              key={calendarLabel}
              type="button"
              disabled={
                isLeapMonth &&
                (value.year === null ||
                  value.month === null ||
                  !hasLeapMonth(value.year, value.month))
              }
              onClick={() => update({ isLunar, isLeapMonth })}
              className={optionClass(
                value.isLunar === isLunar && (value.isLeapMonth ?? false) === isLeapMonth
              )}
            >
              {calendarLabel}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className={LABEL_CLASS}>생년월일</label>
        <DateInput
          year={value.year}
          month={value.month}
          day={value.day}
          maxDay={getMaxDay(value)}
          onYearChange={(year) => update({ year })}
          onMonthChange={(month) => update({ month })}
          onDayChange={(day) => update({ day })}
        />
      </div>
      <div>
        <label className={LABEL_CLASS}>태어난 시{showOptionalHints ? ' (선택)' : ''}</label>
        <HourInput value={value} onChange={update} placeHint={placeHint} />
      </div>
    </>
  );

  if (label) {
    return (
      <div className="bg-card rounded-2xl px-4 py-4 flex flex-col gap-4">
        <p className="text-xs font-semibold text-primary">{label}</p>
        {profileChips}
        {fields}
      </div>
    );
  }

  return (
    <>
      {profileChips}
      {fields}
    </>
  );
}

'use client';

import { useEffect, useRef, useState, type Ref } from 'react';

const formatNumber = (value: number | null, length: number) =>
  value === null ? '' : String(value).padStart(length, '0');

interface NumberFieldProps {
  ref?: Ref<HTMLInputElement>;
  label: string;
  unit: string;
  placeholder: string;
  className: string;
  /** 자릿수. 다 채우면 바로 반영한다. */
  length: number;
  value: number | null;
  min: number;
  max: number;
  /** 범위를 벗어났을 때 안내할 문구의 주어 */
  subject: string;
  /** 있으면 덜 채운 값을 반영하지 않고 이 문구로 알려준다. */
  incompleteNotice?: string;
  onChange: (value: number) => void;
  onComplete?: () => void;
  onNotice: (message: string) => void;
}

function NumberField({
  ref,
  label,
  unit,
  placeholder,
  className,
  length,
  value,
  min,
  max,
  subject,
  incompleteNotice,
  onChange,
  onComplete,
  onNotice,
}: NumberFieldProps) {
  const [text, setText] = useState(formatNumber(value, length));
  // 다음 칸으로 넘어가면 화면을 다시 그리기 전에 onBlur가 불리므로 방금 쓴 값을 따로 둔다.
  const textRef = useRef(text);

  function updateText(next: string) {
    textRef.current = next;
    setText(next);
  }

  // 밖에서 값이 바뀌면(다시 입력하기, 새로 입력) 칸에도 반영한다.
  useEffect(() => {
    const next = formatNumber(value, length);
    textRef.current = next;
    setText(next);
  }, [value, length]);

  function commit() {
    const typed = Number(textRef.current);
    const fixed = Math.min(Math.max(typed, min), max);
    updateText(formatNumber(fixed, length));
    onChange(fixed);
    if (fixed !== typed) onNotice(`${subject} ${min}~${max} 사이여야 해요`);
  }

  function handleChange(input: string) {
    const digits = input.replace(/\D/g, '').slice(0, length);
    updateText(digits);
    if (digits.length < length) return;
    commit();
    onComplete?.();
  }

  function handleBlur() {
    const typed = textRef.current;
    if (typed !== '' && (typed.length === length || !incompleteNotice)) return commit();
    // 비우거나 덜 채운 채로 벗어나면 이전 값을 되돌린다.
    updateText(formatNumber(value, length));
    if (typed !== '' && incompleteNotice) onNotice(incompleteNotice);
  }

  return (
    <>
      <input
        ref={ref}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={length}
        value={text}
        className={`placeholder:text-muted/50 bg-card border border-border rounded-xl text-primary text-base text-center appearance-none py-3 ${className}`}
        placeholder={placeholder}
        aria-label={label}
        onFocus={(e) => e.target.select()}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={handleBlur}
      />
      <span className="text-muted text-sm shrink-0">{unit}</span>
    </>
  );
}

interface DateInputProps {
  /** 아직 입력하지 않았으면 null */
  year: number | null;
  month: number | null;
  day: number | null;
  maxDay: number;
  onYearChange: (v: number) => void;
  onMonthChange: (v: number) => void;
  onDayChange: (v: number) => void;
}

export default function DateInput({
  year,
  month,
  day,
  maxDay,
  onYearChange,
  onMonthChange,
  onDayChange,
}: DateInputProps) {
  const [notice, setNotice] = useState('');
  const monthRef = useRef<HTMLInputElement>(null);
  const dayRef = useRef<HTMLInputElement>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  function flashNotice(message: string) {
    setNotice(message);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(''), 2000);
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <NumberField
          label="년도"
          unit="년"
          placeholder="1993"
          className="w-20 px-2"
          length={4}
          value={year}
          min={1900}
          max={new Date().getFullYear()}
          subject="년도는"
          incompleteNotice="년도 4자리를 입력해주세요"
          onChange={onYearChange}
          onComplete={() => monthRef.current?.focus()}
          onNotice={flashNotice}
        />
        <NumberField
          ref={monthRef}
          label="월"
          unit="월"
          placeholder="06"
          className="w-12 px-1"
          length={2}
          value={month}
          min={1}
          max={12}
          subject="월은"
          onChange={onMonthChange}
          onComplete={() => dayRef.current?.focus()}
          onNotice={flashNotice}
        />
        <NumberField
          ref={dayRef}
          label="일"
          unit="일"
          placeholder="15"
          className="w-12 px-1"
          length={2}
          value={day}
          min={1}
          max={maxDay}
          subject="일은"
          onChange={onDayChange}
          onNotice={flashNotice}
        />
      </div>
      {notice && (
        <p role="status" className="text-xs text-to">
          {notice}
        </p>
      )}
    </div>
  );
}

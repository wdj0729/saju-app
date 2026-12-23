'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { calculateSaju } from '@/lib/saju-calculator';
import { loadSession, saveSession, type SajuSession } from '@/lib/session';
import {
  emptyBirthForm,
  inputToBirthForm,
  validateBirthForm,
  type BirthDraft,
} from '@/lib/birth-form';
import BackButton from '@/components/BackButton';
import PersonInputFields from '@/components/PersonInputFields';

export default function SajuLoader() {
  const router = useRouter();
  const [form, setForm] = useState<BirthDraft>(emptyBirthForm);
  const [previous, setPrevious] = useState<SajuSession | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const session = loadSession();
    if (!session) return;
    setPrevious(session);
    // ‘다시 입력하기’로 왔을 때만 채운다. 다른 사람을 볼 때는 빈 칸에서 시작한다.
    if (new URLSearchParams(window.location.search).get('edit') === '1') {
      setIsEditing(true);
      setForm(inputToBirthForm(session.input));
    }
  }, []);

  function handleChange(next: BirthDraft) {
    setForm(next);
    setError('');
  }

  /** 고치던 사람을 두고 다른 사람을 빈 칸부터 입력한다. */
  function handleStartNew() {
    window.history.replaceState(null, '', '/');
    setIsEditing(false);
    handleChange(emptyBirthForm());
  }

  function handleSubmit() {
    const { value, error: message } = validateBirthForm(form);
    setError(message ?? '');
    if (!value) return;
    try {
      saveSession({ input: value, result: calculateSaju(value) });
      router.push('/saju/result');
    } catch {
      setError('입력한 날짜를 확인해주세요.');
    }
  }

  return (
    <div className="flex flex-col flex-1">
      <header className="flex items-center gap-3 px-4 min-h-14 border-b border-border">
        {isEditing && <BackButton href="/saju/result" label="뒤로" />}
        <h1 className="text-sm font-semibold text-primary">생년월일시 입력</h1>
        {isEditing && (
          <button
            type="button"
            onClick={handleStartNew}
            className="ml-auto min-h-11 px-2 text-sm text-muted hover:text-primary transition-colors"
          >
            새로 입력
          </button>
        )}
      </header>

      <div className="flex flex-col gap-5 px-4 py-6 flex-1">
        {previous && !isEditing && (
          <Link
            href="/saju/result"
            className="bg-card rounded-2xl px-4 min-h-12 flex items-center justify-between text-sm text-primary hover:bg-card-hover transition-colors"
          >
            <span className="truncate">
              🔮 {previous.input.name ? `${previous.input.name}의 사주` : '보던 사주'} 이어서 보기
            </span>
            <span className="text-muted" aria-hidden="true">
              →
            </span>
          </Link>
        )}

        <PersonInputFields value={form} onChange={handleChange} />

        {error && (
          <p role="alert" className="text-sm text-hwa text-center">
            {error}
          </p>
        )}
      </div>

      <div className="px-4 pb-8">
        <button
          onClick={handleSubmit}
          className="w-full py-4 rounded-2xl bg-primary-gradient text-white font-semibold text-sm"
        >
          사주 분석하기
        </button>
      </div>
    </div>
  );
}

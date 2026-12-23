'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { calculateSaju } from '@/lib/saju-calculator';
import { loadSession, saveSession, type SajuSession } from '@/lib/session';
import { loadProfiles } from '@/lib/profiles';
import type { Profile } from '@/lib/profiles';
import { formatProfileSummary, sortProfiles } from '@/lib/profile-list';
import {
  emptyBirthForm,
  profileToBirthForm,
  validateBirthForm,
  type BirthDraft,
} from '@/lib/birth-form';
import BackButton from '@/components/BackButton';
import PersonInputFields from '@/components/PersonInputFields';

/** 운세 화면에서 넘어온 경우 입력을 마치고 돌아갈 수 있는 화면 */
const NEXT_PATHS = ['/fortune', '/fortune/yearly', '/fortune/calendar'];

export default function SajuLoader() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [form, setForm] = useState<BirthDraft>(emptyBirthForm);
  const [previous, setPrevious] = useState<SajuSession | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setProfiles(sortProfiles(loadProfiles()));
    const session = loadSession();
    if (!session) return;
    setPrevious(session);
    // ‘다시 입력하기’로 왔을 때만 채운다. 새 프로필을 추가할 때는 빈 칸에서 시작한다.
    if (new URLSearchParams(window.location.search).get('edit') === '1') {
      setIsEditing(true);
      setForm(profileToBirthForm(session.input));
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
      const next = new URLSearchParams(window.location.search).get('next');
      router.push(next && NEXT_PATHS.includes(next) ? next : '/saju/result');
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

        {profiles.length > 0 && (
          <div className="bg-card rounded-2xl px-4 py-3">
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs text-muted font-medium">저장된 프로필 불러오기</p>
              <Link
                href="/profiles"
                className="min-h-11 -mr-2 px-2 inline-flex items-center text-xs text-primary"
              >
                프로필 관리
              </Link>
            </div>
            <div className="flex flex-col gap-2">
              {profiles.map((profile) => (
                <div
                  key={profile.id}
                  className="flex justify-between items-center bg-card-hover rounded-xl px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-primary font-medium">
                      {profile.favorite && '★ '}
                      {profile.name || '이름 없음'}
                    </p>
                    <p className="truncate text-xs text-muted">{formatProfileSummary(profile)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleChange(profileToBirthForm(profile))}
                    className="min-h-11 -my-1 px-3 text-sm text-primary hover:opacity-70 transition-opacity flex-shrink-0"
                    aria-label={`${profile.name || '이름 없음'} 선택`}
                  >
                    선택
                  </button>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted mt-3 text-center">또는 새로 입력하기 ↓</p>
          </div>
        )}

        <PersonInputFields
          value={form}
          onChange={handleChange}
          showOptionalHints
          namePlaceholder="이름을 입력하세요"
        />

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

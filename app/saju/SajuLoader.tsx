'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { calculateSaju } from '@/lib/saju-calculator';
import { loadSession, saveSession, type SajuSession } from '@/lib/session';
import { loadProfiles } from '@/lib/profiles';
import type { Profile } from '@/lib/profiles';
import {
  emptyBirthForm,
  profileToBirthForm,
  validateBirthForm,
  type BirthDraft,
} from '@/lib/birth-form';
import { formatIlgan } from '@/lib/ganji-label';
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
    setProfiles(loadProfiles());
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
        <BackButton href={isEditing ? '/saju/result' : '/'} label="뒤로" />
        <h1 className="text-sm font-semibold text-primary">생년월일시 입력</h1>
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
            <p className="text-xs text-muted mb-2 font-medium">저장된 프로필 불러오기</p>
            <div className="flex flex-col gap-2">
              {profiles.map((profile) => (
                <div
                  key={profile.id}
                  className="flex justify-between items-center bg-card-hover rounded-xl px-3 py-2"
                >
                  <div className="min-w-0 truncate">
                    <span className="text-sm text-primary font-medium">
                      {profile.name || '이름 없음'}
                    </span>
                    <span className="text-xs text-muted ml-2">
                      {profile.year}.{String(profile.month).padStart(2, '0')}.
                      {String(profile.day).padStart(2, '0')}
                      {' · '}
                      {profile.isLunar ? (profile.isLeapMonth ? '음력 윤달' : '음력') : '양력'}
                      {' · '}
                      {formatIlgan(profile.ilgan)}
                    </span>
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

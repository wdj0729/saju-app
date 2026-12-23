'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { calculateSaju } from '@/lib/saju-calculator';
import { saveSession } from '@/lib/session';
import { loadProfiles } from '@/lib/profiles';
import type { Profile } from '@/lib/profiles';
import { emptyBirthForm, profileToBirthForm } from '@/lib/birth-form';
import BackButton from '@/components/BackButton';
import PersonInputFields from '@/components/PersonInputFields';

export default function SajuLoader() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [form, setForm] = useState(emptyBirthForm);
  const [error, setError] = useState('');

  useEffect(() => {
    setProfiles(loadProfiles());
  }, []);

  function handleSubmit() {
    setError('');
    try {
      saveSession({ input: form, result: calculateSaju(form) });
      router.push('/saju/result');
    } catch {
      setError('입력한 날짜를 확인해주세요.');
    }
  }

  return (
    <div className="flex flex-col flex-1">
      <header className="flex items-center gap-3 px-4 py-4 border-b border-border">
        <BackButton href="/" label="뒤로" />
        <h1 className="text-sm font-semibold text-primary">생년월일시 입력</h1>
      </header>

      <div className="flex flex-col gap-5 px-4 py-6 flex-1">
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
                      {profile.ilgan}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm(profileToBirthForm(profile))}
                    className="text-xs text-primary hover:opacity-70 transition-opacity ml-3 flex-shrink-0"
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
          onChange={setForm}
          showOptionalHints
          namePlaceholder="이름을 입력하세요"
        />

        {error && <p className="text-sm text-hwa text-center">{error}</p>}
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

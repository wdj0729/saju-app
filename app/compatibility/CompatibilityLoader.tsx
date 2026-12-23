'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { calculateSaju } from '@/lib/saju-calculator';
import { calcCompatibility, saveCompatSession } from '@/lib/compatibility';
import { loadProfiles } from '@/lib/profiles';
import type { Profile } from '@/lib/profiles';
import { getPrefillA, clearPrefillA } from '@/lib/compatibility-prefill';
import {
  emptyBirthForm,
  profileToBirthForm,
  toSajuInput,
  type BirthFormValue,
} from '@/lib/birth-form';
import BackButton from '@/components/BackButton';
import PersonInputFields from '@/components/PersonInputFields';

export default function CompatibilityLoader() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [formA, setFormA] = useState(emptyBirthForm);
  const [formB, setFormB] = useState(emptyBirthForm);
  const [error, setError] = useState('');

  useEffect(() => {
    setProfiles(loadProfiles());
    const prefill = getPrefillA();
    if (prefill) {
      clearPrefillA();
      setFormA(profileToBirthForm(prefill));
    }
  }, []);

  function handleSubmit() {
    setError('');
    try {
      const [personA, personB] = [formA, formB].map((form) => ({
        name: form.name,
        gender: form.gender,
        input: toSajuInput(form),
        result: calculateSaju(form),
      }));
      const compatibility = calcCompatibility(personA.result, personB.result);
      saveCompatSession({ personA, personB, compatibility });
      router.push('/compatibility/result');
    } catch {
      setError('입력한 날짜를 확인해주세요.');
    }
  }

  function renderProfileChips(onSelect: (form: BirthFormValue) => void) {
    if (profiles.length === 0) return undefined;
    return (
      <div>
        <p className="text-xs text-muted mb-1.5">저장된 프로필 불러오기</p>
        <div className="flex flex-wrap gap-2">
          {profiles.map((profile) => (
            <button
              key={profile.id}
              type="button"
              onClick={() => onSelect(profileToBirthForm(profile))}
              className="bg-card-hover rounded-full px-3 py-1.5 text-xs text-primary"
            >
              {profile.name || '이름 없음'} · {profile.ilgan}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1">
      <header className="flex items-center gap-3 px-4 py-4 border-b border-border">
        <BackButton href="/" label="뒤로" />
        <h1 className="text-sm font-semibold text-primary">궁합 보기</h1>
      </header>

      <div className="flex flex-col gap-4 px-4 py-6 flex-1">
        <PersonInputFields
          label="💑 나의 정보"
          profileChips={renderProfileChips(setFormA)}
          value={formA}
          onChange={setFormA}
          showOptionalHints
          namePlaceholder="이름을 입력하세요"
        />

        <div className="flex items-center justify-center py-1">
          <span className="text-muted text-lg">♡</span>
        </div>

        <PersonInputFields
          label="💑 상대방 정보"
          profileChips={renderProfileChips(setFormB)}
          value={formB}
          onChange={setFormB}
          showOptionalHints
          namePlaceholder="이름을 입력하세요"
        />

        {error && <p className="text-sm text-hwa text-center">{error}</p>}
      </div>

      <div className="px-4 pb-8 flex flex-col gap-3">
        <button
          onClick={handleSubmit}
          className="w-full py-4 rounded-2xl bg-primary-gradient text-white font-semibold text-sm"
        >
          궁합 분석하기
        </button>
      </div>
    </div>
  );
}

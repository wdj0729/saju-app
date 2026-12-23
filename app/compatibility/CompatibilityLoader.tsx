'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { calculateSaju } from '@/lib/saju-calculator';
import {
  COMPAT_RELATIONS,
  calcCompatibility,
  loadCompatSession,
  saveCompatSession,
  type CompatibilityPerson,
  type CompatRelation,
} from '@/lib/compatibility';
import { loadSession } from '@/lib/session';
import { loadProfiles } from '@/lib/profiles';
import type { Profile } from '@/lib/profiles';
import { sortProfiles } from '@/lib/profile-list';
import { getPrefillA, clearPrefillA } from '@/lib/compatibility-prefill';
import {
  emptyBirthForm,
  profileToBirthForm,
  toSajuInput,
  validateBirthForm,
  type BirthDraft,
} from '@/lib/birth-form';
import { formatIlgan } from '@/lib/ganji-label';
import BackButton from '@/components/BackButton';
import PersonInputFields from '@/components/PersonInputFields';

function personToForm({ input, name, gender }: CompatibilityPerson): BirthDraft {
  return input ? profileToBirthForm({ ...input, name, gender }) : emptyBirthForm();
}

export default function CompatibilityLoader() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [formA, setFormA] = useState<BirthDraft>(emptyBirthForm);
  const [formB, setFormB] = useState<BirthDraft>(emptyBirthForm);
  const [relation, setRelation] = useState<CompatRelation>('lover');
  const [error, setError] = useState('');

  // 넘겨받은 프로필은 한 번 읽고 지운다. 개발 모드에서 effect가 두 번 실행돼도 덮어쓰지 않게 한다.
  const isInitialized = useRef(false);

  useEffect(() => {
    if (isInitialized.current) return;
    isInitialized.current = true;
    setProfiles(sortProfiles(loadProfiles()));
    const prefill = getPrefillA();
    if (prefill) {
      clearPrefillA();
      setFormA(profileToBirthForm(prefill));
      return;
    }
    // ‘다시 입력하기’로 왔으면 두 사람 모두, 아니면 방금 본 사주를 내 정보로 채운다.
    const isEditing = new URLSearchParams(window.location.search).get('edit') === '1';
    const previous = isEditing ? loadCompatSession() : null;
    if (previous) {
      setFormA(personToForm(previous.personA));
      setFormB(personToForm(previous.personB));
      setRelation(previous.relation ?? 'lover');
      return;
    }
    const session = loadSession();
    if (session) setFormA(profileToBirthForm(session.input));
  }, []);

  function handleSubmit() {
    const a = validateBirthForm(formA);
    const b = validateBirthForm(formB);
    if (!a.value || !b.value) {
      setError(a.error ? `나의 정보: ${a.error}` : `상대방 정보: ${b.error}`);
      return;
    }
    setError('');
    try {
      const [personA, personB] = [a.value, b.value].map((form) => ({
        name: form.name,
        gender: form.gender,
        input: toSajuInput(form),
        result: calculateSaju(form),
      }));
      const compatibility = calcCompatibility(personA.result, personB.result, relation);
      saveCompatSession({ personA, personB, compatibility, relation });
      router.push('/compatibility/result');
    } catch {
      setError('입력한 날짜를 확인해주세요.');
    }
  }

  function renderProfileChips(onSelect: (form: BirthDraft) => void) {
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
              className="bg-card-hover rounded-full px-3 min-h-10 text-xs text-primary"
            >
              {profile.favorite && '★ '}
              {profile.name || '이름 없음'} · {formatIlgan(profile.ilgan)}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1">
      <header className="flex items-center gap-3 px-4 min-h-14 border-b border-border">
        <BackButton href="/" label="뒤로" />
        <h1 className="text-sm font-semibold text-primary">궁합 보기</h1>
      </header>

      <div className="flex flex-col gap-4 px-4 py-6 flex-1">
        <div role="group" aria-labelledby="compat-relation-label">
          <p id="compat-relation-label" className="text-xs text-muted mb-1.5">
            어떤 사이인가요?
          </p>
          <div className="flex gap-2">
            {(Object.keys(COMPAT_RELATIONS) as CompatRelation[]).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={relation === key}
                onClick={() => setRelation(key)}
                className={`flex-1 min-h-11 rounded-xl text-sm font-medium transition-colors ${
                  relation === key ? 'bg-primary-gradient text-white' : 'bg-card text-muted'
                }`}
              >
                {COMPAT_RELATIONS[key].emoji} {COMPAT_RELATIONS[key].label}
              </button>
            ))}
          </div>
        </div>

        <PersonInputFields
          label="🙋 나의 정보"
          profileChips={renderProfileChips(setFormA)}
          value={formA}
          onChange={setFormA}
          showOptionalHints
          namePlaceholder="이름을 입력하세요"
        />

        <div className="flex items-center justify-center py-1">
          <span className="text-muted text-lg" aria-hidden="true">
            {COMPAT_RELATIONS[relation].symbol}
          </span>
        </div>

        <PersonInputFields
          label="👤 상대방 정보"
          profileChips={renderProfileChips(setFormB)}
          value={formB}
          onChange={setFormB}
          showOptionalHints
          namePlaceholder="이름을 입력하세요"
        />

        {error && (
          <p role="alert" className="text-sm text-hwa text-center">
            {error}
          </p>
        )}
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

'use client';

import { useState } from 'react';
import type { Profile } from '@/lib/profiles';
import { calculateSaju } from '@/lib/saju-calculator';
import { profileToBirthForm, validateBirthForm, type BirthDraft } from '@/lib/birth-form';
import PersonInputFields from './PersonInputFields';

interface ProfileEditFormProps {
  profile: Profile;
  onSave: (id: string, patch: Partial<Omit<Profile, 'id' | 'createdAt'>>) => void;
  onCancel: () => void;
}

export default function ProfileEditForm({ profile, onSave, onCancel }: ProfileEditFormProps) {
  const [form, setForm] = useState<BirthDraft>(() => profileToBirthForm(profile));
  const [saveError, setSaveError] = useState('');

  function handleSave() {
    const { value, error } = validateBirthForm(form);
    setSaveError(error ?? '');
    if (!value) return;
    try {
      onSave(profile.id, { ...value, ilgan: calculateSaju(value).ilgan });
    } catch {
      setSaveError('입력한 날짜를 확인해주세요.');
    }
  }

  return (
    <div className="border-t border-border px-3 py-3 flex flex-col gap-3">
      <PersonInputFields value={form} onChange={setForm} compact />
      {saveError && <p className="text-xs text-hwa text-center">{saveError}</p>}
      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-2 rounded-xl text-sm text-muted bg-card"
        >
          취소
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="flex-1 py-2 rounded-xl text-sm font-semibold bg-primary-gradient text-white"
        >
          저장
        </button>
      </div>
    </div>
  );
}

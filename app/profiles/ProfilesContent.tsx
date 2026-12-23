'use client';

import { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  loadProfiles,
  deleteProfile,
  updateProfile,
  profileToSessionInput,
  exportProfiles,
  importProfiles,
} from '@/lib/profiles';
import type { Profile, ProfilePatch } from '@/lib/profiles';
import {
  formatProfileSummary,
  searchProfiles,
  SEARCH_MIN_PROFILES,
  sortProfiles,
} from '@/lib/profile-list';
import { calculateSaju } from '@/lib/saju-calculator';
import { saveSession } from '@/lib/session';
import { setPrefillA } from '@/lib/compatibility-prefill';
import BackButton from '@/components/BackButton';
import ProfileEditForm from '@/components/ProfileEditForm';
import ProfileMemo from '@/components/ProfileMemo';

export default function ProfilesContent() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  // 서버는 저장된 프로필을 모르므로, 읽기 전에는 없다고 하지 않는다.
  const [isLoaded, setIsLoaded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [expandedProfileId, setExpandedProfileId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [importMsg, setImportMsg] = useState('');
  const importTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [query, setQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setProfiles(loadProfiles());
    setIsLoaded(true);
  }, []);

  const canSearch = profiles.length >= SEARCH_MIN_PROFILES;
  const visibleProfiles = useMemo(
    () => sortProfiles(canSearch ? searchProfiles(profiles, query) : profiles),
    [profiles, canSearch, query]
  );

  function handleProfileNav(profile: Profile, dest: 'saju' | 'fortune' | 'yearly' | 'compat') {
    if (dest === 'compat') {
      setPrefillA(profile);
      router.push('/compatibility');
      return;
    }
    try {
      const input = profileToSessionInput(profile);
      const result = calculateSaju(input);
      saveSession({ input, result });
      router.push(
        dest === 'saju' ? '/saju/result' : dest === 'fortune' ? '/fortune' : '/fortune/yearly'
      );
    } catch (err) {
      console.error('프로필 사주 계산 실패:', err);
      router.push('/');
    }
  }

  function handleDelete(id: string) {
    deleteProfile(id);
    setProfiles((prev) => prev.filter((p) => p.id !== id));
  }

  function patchProfile(id: string, patch: ProfilePatch): boolean {
    const isSaved = updateProfile(id, patch);
    if (isSaved) setProfiles((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    return isSaved;
  }

  function handleSaveEdit(id: string, patch: ProfilePatch): boolean {
    if (!patchProfile(id, patch)) return false;
    setExpandedProfileId(null);
    setIsEditing(false);
    return true;
  }

  const handleImport = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const { added, updated, skipped } = await importProfiles(file);
      setProfiles(loadProfiles());
      setImportMsg(
        [
          added > 0 && `${added}명 추가했어요`,
          updated > 0 && `${updated}명의 메모·즐겨찾기를 채웠어요`,
          skipped > 0 && `${skipped}명은 이미 있어 그대로 뒀어요`,
        ]
          .filter(Boolean)
          .join(' · ') || '파일에 가져올 수 있는 프로필이 없어요.'
      );
    } catch (err: unknown) {
      setImportMsg(err instanceof Error ? err.message : '가져오기 실패');
    }
    // 먼저 건 타이머가 새 안내를 일찍 지우지 않게 한다.
    clearTimeout(importTimerRef.current);
    importTimerRef.current = setTimeout(() => setImportMsg(''), 5000);
  }, []);

  // 목록이 길면 아래쪽 안내는 보이지 않으므로 가져오기 버튼 가까이에 둔다.
  const importStatus = importMsg && (
    <p role="status" className="text-xs text-primary leading-relaxed my-2 text-center break-keep">
      {importMsg}
    </p>
  );

  return (
    <main className="flex flex-col flex-1">
      <header className="flex items-center gap-3 px-4 min-h-14 border-b border-border">
        <BackButton href="/" label="뒤로" />
        <h1 className="text-sm font-semibold text-primary">저장된 프로필</h1>
      </header>

      <div className="px-4 py-6">
        {isLoaded && profiles.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <p className="text-sm text-muted">저장된 프로필이 없어요.</p>
            <Link
              href="/"
              className="px-6 py-3 rounded-2xl bg-primary-gradient text-white text-sm font-semibold"
            >
              사주 입력하기
            </Link>
          </div>
        )}

        {profiles.length > 0 && (
          <div className="w-full bg-card rounded-2xl px-4 py-3 mb-4">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs text-muted">저장된 프로필</span>
              <div className="flex items-center -mr-2">
                {isEditing && (
                  <>
                    <button
                      onClick={exportProfiles}
                      className="min-h-11 px-2 text-xs text-muted hover:text-primary transition-colors"
                    >
                      내보내기
                    </button>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-11 px-2 text-xs text-muted hover:text-primary transition-colors"
                    >
                      가져오기
                    </button>
                  </>
                )}
                <button
                  onClick={() => {
                    setIsEditing(!isEditing);
                    setExpandedProfileId(null);
                    setPendingDeleteId(null);
                  }}
                  className={`min-h-11 px-2 text-xs transition-colors ${isEditing ? 'text-hwa' : 'text-primary'}`}
                >
                  {isEditing ? '완료' : '편집'}
                </button>
              </div>
            </div>
            {importStatus}
            {canSearch && (
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="프로필 검색"
                placeholder="이름, 메모, 생년으로 찾기"
                className="w-full bg-card-hover rounded-xl px-3 min-h-11 mb-2 text-base text-primary placeholder:text-sm placeholder:text-muted outline-none focus:ring-1 focus:ring-[#667eea]"
              />
            )}
            {visibleProfiles.length === 0 && (
              <p role="status" className="text-sm text-muted text-center py-4">
                찾는 프로필이 없어요.
              </p>
            )}
            <ul aria-label="저장된 프로필" className="flex flex-col gap-2">
              {visibleProfiles.map((profile) => (
                <li key={profile.id} className="bg-card-hover rounded-2xl overflow-hidden">
                  <div className="flex items-center pr-3">
                    <button
                      type="button"
                      onClick={() => patchProfile(profile.id, { favorite: !profile.favorite })}
                      aria-pressed={profile.favorite ?? false}
                      aria-label={`${profile.name || '이름 없음'} 즐겨찾기`}
                      className={`shrink-0 w-11 h-14 text-lg ${profile.favorite ? 'text-to' : 'text-muted'}`}
                    >
                      {profile.favorite ? '★' : '☆'}
                    </button>
                    <button
                      onClick={() => {
                        setExpandedProfileId(expandedProfileId === profile.id ? null : profile.id);
                        setPendingDeleteId(null);
                      }}
                      aria-expanded={expandedProfileId === profile.id}
                      className="flex-1 min-w-0 min-h-14 py-2 text-left"
                    >
                      <span className="block truncate text-sm text-primary">
                        {profile.name || '이름 없음'}
                      </span>{' '}
                      <span className="block truncate text-xs text-muted mt-0.5">
                        {formatProfileSummary(profile)}
                      </span>
                      {profile.memo && expandedProfileId !== profile.id && (
                        <span className="block truncate text-xs text-muted mt-0.5">
                          📝 <span>{profile.memo}</span>
                        </span>
                      )}
                    </button>
                    {isEditing && expandedProfileId !== profile.id ? (
                      pendingDeleteId === profile.id ? (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => setPendingDeleteId(null)}
                            className="min-h-11 px-3 text-xs text-muted rounded-md hover:text-primary transition-colors"
                            aria-label="삭제 취소"
                          >
                            취소
                          </button>
                          <button
                            onClick={() => {
                              handleDelete(profile.id);
                              setPendingDeleteId(null);
                            }}
                            className="min-h-9 px-3 text-xs text-hwa rounded-md bg-hwa/10 hover:bg-hwa/20 transition-colors"
                            aria-label="삭제 확인"
                          >
                            삭제
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setPendingDeleteId(profile.id)}
                          className="w-11 h-11 -mr-3 flex items-center justify-center shrink-0"
                          aria-label={`${profile.name || '이름 없음'} 삭제`}
                        >
                          <span className="w-5 h-5 bg-hwa rounded-full text-white text-xs flex items-center justify-center leading-none">
                            ×
                          </span>
                        </button>
                      )
                    ) : (
                      <span className="text-muted text-xs shrink-0">
                        {expandedProfileId === profile.id ? '∧' : '∨'}
                      </span>
                    )}
                  </div>
                  {expandedProfileId === profile.id &&
                    (isEditing ? (
                      <ProfileEditForm
                        profile={profile}
                        onSave={handleSaveEdit}
                        onCancel={() => {
                          setExpandedProfileId(null);
                          setIsEditing(false);
                        }}
                      />
                    ) : (
                      <>
                        <div className="flex border-t border-border">
                          {(
                            [
                              { icon: '🔮', label: '사주', dest: 'saju' },
                              { icon: '💫', label: '운세', dest: 'fortune' },
                              { icon: '✨', label: '신년', dest: 'yearly' },
                              { icon: '💑', label: '궁합', dest: 'compat' },
                            ] as const
                          ).map(({ icon, label, dest }) => (
                            <button
                              key={label}
                              onClick={() => handleProfileNav(profile, dest)}
                              className="flex-1 py-2 flex flex-col items-center gap-0.5 hover:bg-card transition-colors"
                            >
                              <span className="text-sm">{icon}</span>
                              <span className="text-xs text-muted">{label}</span>
                            </button>
                          ))}
                        </div>
                        <ProfileMemo
                          name={profile.name || '이름 없음'}
                          memo={profile.memo ?? ''}
                          onSave={(memo) => patchProfile(profile.id, { memo })}
                        />
                      </>
                    ))}
                </li>
              ))}
            </ul>
            {!isEditing && (
              <Link
                href="/"
                className="block mt-2 bg-primary-gradient rounded-2xl px-3 py-3 text-sm text-white text-center"
              >
                + 새 프로필 추가
              </Link>
            )}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          className="hidden"
          aria-label="프로필 파일"
          onChange={handleImport}
        />
      </div>
    </main>
  );
}

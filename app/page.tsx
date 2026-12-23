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
import type { Profile } from '@/lib/profiles';
import { calculateSaju } from '@/lib/saju-calculator';
import { loadSession, saveSession } from '@/lib/session';
import { getFortuneYear } from '@/lib/constants';
import { setPrefillA } from '@/lib/compatibility-prefill';
import { getKstDate } from '@/lib/kst';
import { formatIlgan } from '@/lib/ganji-label';
import { getPeriodFortune } from '@/lib/period-fortune';
import { getDailyGuide } from '@/lib/daily-guide';
import DailyGuideList from '@/components/DailyGuideList';
import ProfileEditForm from '@/components/ProfileEditForm';

const fortuneYear = getFortuneYear();

const CARDS = [
  {
    emoji: '✨',
    title: `${fortuneYear} 신년운세`,
    subtitle: `${fortuneYear}년 총운·직업·재물·건강·연애`,
    href: '/fortune/yearly',
  },
  {
    emoji: '💫',
    title: '오늘 운세',
    subtitle: '내 사주로 보는 오늘의 흐름',
    href: '/fortune',
  },
];

export default function Home() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [expandedProfileId, setExpandedProfileId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [importMsg, setImportMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setProfiles(loadProfiles());
  }, []);

  // 첫 번째 프로필(보통 본인)의 오늘 운세를 홈에서 바로 보여준다.
  const todayFortune = useMemo(() => {
    if (profiles.length === 0) return null;
    const [profile] = profiles;
    try {
      const saju = calculateSaju(profileToSessionInput(profile));
      const today = getKstDate();
      return {
        profile,
        summary: getPeriodFortune(saju, '오늘', today).summary,
        guide: getDailyGuide(saju, today),
      };
    } catch {
      return null;
    }
  }, [profiles]);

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
      router.push('/saju');
    }
  }

  function handleDelete(id: string) {
    deleteProfile(id);
    setProfiles((prev) => prev.filter((p) => p.id !== id));
  }

  function handleSaveEdit(id: string, patch: Partial<Omit<Profile, 'id' | 'createdAt'>>) {
    updateProfile(id, patch);
    setProfiles((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    setExpandedProfileId(null);
    setIsEditing(false);
  }

  const handleImport = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const result = await importProfiles(file);
      setProfiles(loadProfiles());
      setImportMsg(
        result.added + result.skipped === 0
          ? '파일에 가져올 수 있는 프로필이 없어요.'
          : result.skipped > 0
            ? `${result.added}개 가져왔어요 · ${result.skipped}개 중복 건너뜀`
            : `${result.added}개 가져왔어요`
      );
    } catch (err: unknown) {
      setImportMsg(err instanceof Error ? err.message : '가져오기 실패');
    }
    setTimeout(() => setImportMsg(''), 3000);
  }, []);

  return (
    <main className="flex flex-col items-center justify-center min-h-screen px-6">
      <div className="flex flex-col items-center mb-8">
        <span className="text-4xl mb-3">🔮</span>
        <h1 className="text-2xl font-bold text-primary">사주팔자</h1>
        <p className="text-sm text-muted mt-1">나의 운명을 살펴보세요</p>
      </div>

      {todayFortune && (
        <button
          onClick={() => handleProfileNav(todayFortune.profile, 'fortune')}
          className="w-full text-left bg-card rounded-2xl p-4 mb-4 hover:bg-card-hover transition-colors"
        >
          <span className="flex items-center justify-between gap-3 mb-1.5">
            <span className="text-xs text-muted">
              💫 {todayFortune.profile.name ? `${todayFortune.profile.name}님의 ` : ''}오늘
            </span>
            <span className="text-lg font-bold text-primary shrink-0">
              {todayFortune.guide.score}점
            </span>
          </span>
          <span className="block text-sm text-primary leading-relaxed">{todayFortune.summary}</span>
          <DailyGuideList guide={todayFortune.guide} />
        </button>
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
          <div className="flex flex-col gap-2">
            {profiles.map((profile) => (
              <div key={profile.id} className="bg-card-hover rounded-2xl overflow-hidden">
                <div className="flex items-center px-3 gap-2">
                  <button
                    onClick={() => {
                      setExpandedProfileId(expandedProfileId === profile.id ? null : profile.id);
                      setPendingDeleteId(null);
                    }}
                    className="flex-1 min-h-11 text-left text-sm text-primary"
                  >
                    🔮 {profile.name || '이름 없음'} · {formatIlgan(profile.ilgan)}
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
                  ))}
              </div>
            ))}
            {!isEditing && (
              <Link
                href="/saju"
                className="bg-primary-gradient rounded-2xl px-3 py-3 text-sm text-white text-center"
              >
                + 새 프로필 추가
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 w-full">
        {CARDS.map((card) => (
          <button
            key={card.title}
            onClick={() => {
              const dest = card.href === '/fortune' ? 'fortune' : 'yearly';
              if (profiles.length === 0) {
                router.push(loadSession() ? card.href : `/saju?next=${card.href}`);
              } else if (profiles.length === 1) {
                handleProfileNav(profiles[0], dest);
              } else {
                router.push(card.href);
              }
            }}
            className="bg-card rounded-2xl p-4 flex items-center gap-4 hover:bg-card-hover transition-colors text-left w-full"
          >
            <span className="text-2xl">{card.emoji}</span>
            <div className="flex-1">
              <p className="text-sm font-semibold text-primary">{card.title}</p>
              <p className="text-xs text-muted mt-0.5">{card.subtitle}</p>
            </div>
            <span className="text-muted">→</span>
          </button>
        ))}
      </div>

      {/* 새 기기에는 저장된 프로필이 없으므로 가져오기는 프로필 목록 밖에서도 할 수 있어야 한다. */}
      {profiles.length === 0 && (
        <button
          onClick={() => fileInputRef.current?.click()}
          className="mt-2 min-h-11 px-3 text-xs text-muted underline hover:text-primary transition-colors"
        >
          내보낸 프로필 파일 가져오기
        </button>
      )}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        className="hidden"
        aria-label="프로필 파일"
        onChange={handleImport}
      />
      {importMsg && (
        <p role="status" className="text-xs text-muted mt-2 text-center">
          {importMsg}
        </p>
      )}
    </main>
  );
}

'use client';

import { useEffect, useState } from 'react';
import {
  applyTheme,
  loadTheme,
  saveTheme,
  THEME_COLOR,
  watchSystemTheme,
  type Theme,
} from '@/lib/theme';

const OPTIONS: { theme: Theme; label: string }[] = [
  { theme: 'dark', label: '어둡게' },
  { theme: 'light', label: '밝게' },
  { theme: 'system', label: '기기 설정' },
];

export default function ThemePicker() {
  // 서버는 고른 값을 모르므로 화면이 뜬 뒤에 읽는다.
  const [theme, setTheme] = useState<Theme | null>(null);
  const [isLight, setIsLight] = useState(false);

  useEffect(() => setTheme(loadTheme()), []);

  useEffect(() => {
    if (theme === null) return;
    setIsLight(applyTheme(theme));
    if (theme === 'system') return watchSystemTheme(() => setIsLight(applyTheme(theme)));
  }, [theme]);

  return (
    <div
      role="group"
      aria-label="화면 밝기"
      className="inline-flex gap-1 rounded-full bg-card border border-border p-1 mb-4"
    >
      {/* viewport.themeColor는 화면을 옮길 때마다 기본색으로 돌아가므로 여기서 관리한다. */}
      <meta name="theme-color" content={THEME_COLOR[isLight ? 'light' : 'dark']} />
      {OPTIONS.map((option) => (
        <button
          key={option.theme}
          type="button"
          aria-pressed={theme === option.theme}
          onClick={() => {
            saveTheme(option.theme);
            setTheme(option.theme);
          }}
          className={`min-h-9 px-4 rounded-full transition-colors ${
            theme === option.theme
              ? 'bg-primary-gradient text-white'
              : 'text-muted hover:text-primary'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

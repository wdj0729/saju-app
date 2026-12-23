export type Theme = 'dark' | 'light' | 'system';

const KEY = 'saju-theme';
const LIGHT_QUERY = '(prefers-color-scheme: light)';

/** 브라우저 주소창 색. globals.css의 --color-base와 같아야 한다. */
export const THEME_COLOR = { dark: '#1e1e2e', light: '#f4f4fa' } as const;

/**
 * 첫 화면이 그려지기 전에 밝은 화면을 적용해 번쩍임을 막는다.
 * 고른 적이 없으면 어두운 화면이다. 바꾸면 applyTheme도 함께 맞춘다.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('${KEY}');if(t==='light'||(t==='system'&&matchMedia('${LIGHT_QUERY}').matches))document.documentElement.dataset.theme='light'}catch(e){}})()`;

export function loadTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === 'light' || saved === 'system' ? saved : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // 저장할 수 없으면 이번 방문에만 적용한다.
  }
}

/** 화면에 적용하고, 밝은 화면인지 돌려준다. */
export function applyTheme(theme: Theme): boolean {
  const isLight = theme === 'light' || (theme === 'system' && matchMedia(LIGHT_QUERY).matches);
  const root = document.documentElement;
  if (isLight) root.dataset.theme = 'light';
  else delete root.dataset.theme;
  return isLight;
}

/** 기기의 밝기 설정이 바뀔 때 알려준다. 반환값을 부르면 멈춘다. */
export function watchSystemTheme(listener: () => void): () => void {
  const query = matchMedia(LIGHT_QUERY);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

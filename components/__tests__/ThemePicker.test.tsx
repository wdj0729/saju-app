/**
 * @jest-environment jsdom
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import ThemePicker from '@/components/ThemePicker';
import { THEME_SCRIPT } from '@/lib/theme';

const root = document.documentElement;
let prefersLight = false;
let onSystemChange: (() => void) | undefined;

beforeEach(() => {
  localStorage.clear();
  delete root.dataset.theme;
  prefersLight = false;
  window.matchMedia = ((query: string) => ({
    get matches() {
      return query.includes('light') && prefersLight;
    },
    addEventListener: (_: string, listener: () => void) => (onSystemChange = listener),
    removeEventListener: () => (onSystemChange = undefined),
  })) as unknown as typeof window.matchMedia;
});

const themeColor = () =>
  document.querySelector('meta[name="theme-color"]')?.getAttribute('content');
const pick = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

it('처음에는 기기 설정과 상관없이 어두운 화면이다', () => {
  prefersLight = true;
  render(<ThemePicker />);
  expect(screen.getByRole('button', { pressed: true })).toHaveTextContent('어둡게');
  expect(root.dataset.theme).toBeUndefined();
});

it('밝게를 고르면 바로 바뀌고, 다시 열어도 그대로다', () => {
  const { unmount } = render(<ThemePicker />);
  pick('밝게');
  expect(root.dataset.theme).toBe('light');
  expect(themeColor()).toBe('#f4f4fa');
  unmount();

  render(<ThemePicker />);
  expect(screen.getByRole('button', { pressed: true })).toHaveTextContent('밝게');
  pick('어둡게');
  expect(root.dataset.theme).toBeUndefined();
  expect(themeColor()).toBe('#1e1e2e');
});

it('기기 설정대로를 고르면 기기가 바뀔 때 함께 바뀐다', () => {
  render(<ThemePicker />);
  pick('기기 설정');
  expect(root.dataset.theme).toBeUndefined();
  prefersLight = true;
  act(() => onSystemChange?.());
  expect(root.dataset.theme).toBe('light');
  expect(themeColor()).toBe('#f4f4fa');
});

it('저장할 수 없는 브라우저에서도 이번 화면은 바뀐다', () => {
  const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('SecurityError');
  });
  render(<ThemePicker />);
  pick('밝게');
  setItem.mockRestore();
  expect(root.dataset.theme).toBe('light');
});

describe('첫 화면이 그려지기 전에 실행하는 스크립트', () => {
  const run = () => new Function(THEME_SCRIPT)();
  it.each([
    [null, true, undefined],
    ['light', false, 'light'],
    ['dark', true, undefined],
    ['system', true, 'light'],
    ['system', false, undefined],
    ['이상한 값', true, undefined],
  ])('저장값 %s, 기기 밝게 %s → %s', (saved, light, expected) => {
    if (saved) localStorage.setItem('saju-theme', saved);
    prefersLight = light;
    run();
    expect(root.dataset.theme).toBe(expected);
  });
});

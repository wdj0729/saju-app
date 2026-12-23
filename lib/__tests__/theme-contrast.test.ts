import { readFileSync } from 'fs';
import { join } from 'path';

const css = readFileSync(join(__dirname, '../../app/globals.css'), 'utf8');

function readColors(selector: string): Record<string, string> {
  const start = css.indexOf(selector);
  if (start === -1) throw new Error(`${selector} 없음`);
  const block = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries(
    [...block.matchAll(/--color-([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]])
  );
}

type Rgb = number[];
const toRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (top: Rgb, bottom: Rgb, alpha: number): Rgb =>
  top.map((c, i) => c * alpha + bottom[i] * (1 - alpha));
function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: Rgb, b: Rgb): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const OHAENG = ['mok', 'hwa', 'to', 'geum', 'su'];
const dark = readColors('@theme');

it.each([
  ['어두운', () => dark],
  ['밝은', () => readColors("[data-theme='light']")],
])('%s 화면의 글자는 모든 바탕에서 잘 읽힌다', (_, getColors) => {
  const colors = getColors();
  expect(Object.keys(colors).sort()).toEqual(Object.keys(dark).sort());
  const rgb = (name: string) => toRgb(colors[name]);
  const plain = ['base', 'card', 'card-hover'].map((name) => ({ name, value: rgb(name) }));
  const tint = (name: string, bottom: string, alpha: number) => ({
    name: `${name}/${alpha}`,
    value: mix(rgb(name), rgb(bottom), alpha),
  });
  const low = [
    ...['primary', 'muted', 'accent', ...OHAENG].flatMap((text) =>
      plain.map((background) => ({ text, background }))
    ),
    // 만세력 표: 지지의 오행이 바탕이고, 천간은 어느 오행이든 올 수 있다.
    ...['primary', 'muted', ...OHAENG].flatMap((text) =>
      OHAENG.map((name) => ({ text, background: tint(name, 'base', 0.1) }))
    ),
    // 운세 캘린더의 좋은 날
    ...['primary', 'muted', 'mok'].map((text) => ({
      text,
      background: tint('mok', 'card', 0.15),
    })),
  ]
    .map(({ text, background }) => ({
      pair: `${text} on ${background.name}`,
      ratio: Number(contrast(rgb(text), background.value).toFixed(2)),
    }))
    .filter(({ ratio }) => ratio < 4.5);
  expect(low).toEqual([]);
});

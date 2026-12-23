/**
 * @jest-environment jsdom
 */
import { render, screen } from '@testing-library/react';
import DaewoonChart from '@/components/DaewoonChart';
import { calculateDaewoon } from '@/lib/daewoon';
import { calculateSaju } from '@/lib/saju-calculator';

// jsdom은 배치를 계산하지 않으므로 카드 너비 60, 간격 8, 보이는 너비 300인 화면을 흉내 낸다.
function mockLayout() {
  const define = (name: string, get: (this: HTMLElement) => number) =>
    jest.spyOn(HTMLElement.prototype, name as 'offsetLeft', 'get').mockImplementation(get);
  define('offsetLeft', function () {
    return this.tagName === 'BUTTON' ? [...this.parentElement!.children].indexOf(this) * 68 : 0;
  });
  define('offsetWidth', () => 60);
  jest.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(300);
}
afterEach(() => jest.restoreAllMocks());

const input = { year: 1945, month: 3, day: 10, hour: 9, isLunar: false };
const saju = calculateSaju(input);

function renderAt(age: number) {
  render(
    <DaewoonChart
      result={calculateDaewoon(input, 'M', saju.year, saju.month, age)}
      currentAge={age}
      ilganElement="목"
      birthYear={1945}
    />
  );
  return screen.getByRole('button', { pressed: true });
}

it('현재 대운이 뒤쪽에 있으면 목록 가운데로 옮겨 보여준다', () => {
  mockLayout();
  const current = renderAt(81);
  expect(current).toHaveAccessibleName(/^81~90세 대운/);
  // 9번째 카드: 왼쪽 544, 가운데로 오려면 544 - (300 - 60) / 2
  expect(current.parentElement!.scrollLeft).toBe(424);
});

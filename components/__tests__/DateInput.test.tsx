/**
 * @jest-environment jsdom
 */
import { render, screen, fireEvent } from '@testing-library/react';
import DateInput, { clampYear, clampMonth, clampDay } from '@/components/DateInput';

describe('clampYear / clampMonth / clampDay', () => {
  it('범위를 벗어난 값을 경계값으로 보정한다', () => {
    expect(clampYear(1800)).toBe(1900);
    expect(clampMonth(13)).toBe(12);
    expect(clampMonth(0)).toBe(1);
    expect(clampDay(31, 30)).toBe(30);
    expect(clampDay(0, 30)).toBe(1);
    const thisYear = new Date().getFullYear();
    expect(clampYear(thisYear + 5)).toBe(thisYear);
  });

  it('범위 안의 값은 그대로 둔다', () => {
    expect([clampYear(1990), clampMonth(6), clampDay(15, 31)]).toEqual([1990, 6, 15]);
  });
});

describe('DateInput 입력', () => {
  const noop = jest.fn();
  const renderInput = (year: number | null, month: number | null, day: number | null) =>
    render(
      <DateInput
        year={year}
        month={month}
        day={day}
        maxDay={31}
        onYearChange={noop}
        onMonthChange={noop}
        onDayChange={noop}
      />
    );

  it('채워진 년도를 누르면 전체 선택되어 바로 덮어쓸 수 있다', () => {
    renderInput(1996, 1, 1);
    const input = screen.getByLabelText<HTMLInputElement>('년도');
    fireEvent.focus(input);
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 4]);
  });

  it('입력 전에는 비어 있고, 비운 채 벗어나도 1월 1일로 채우지 않는다', () => {
    noop.mockClear();
    renderInput(null, null, null);
    for (const label of ['년도', '월', '일']) {
      fireEvent.blur(screen.getByLabelText(label));
      expect(screen.getByLabelText(label)).toHaveValue('');
    }
    expect(noop).not.toHaveBeenCalled();
  });
});

describe('DateInput 보정 안내', () => {
  const noop = jest.fn();

  function setup() {
    render(
      <DateInput
        year={1993}
        month={6}
        day={15}
        maxDay={30}
        onYearChange={noop}
        onMonthChange={noop}
        onDayChange={noop}
      />
    );
  }

  it('범위를 벗어난 월을 입력하고 블러하면 보정 안내 문구가 뜬다', () => {
    setup();
    const monthInput = screen.getByLabelText('월');
    fireEvent.change(monthInput, { target: { value: '13' } });
    fireEvent.blur(monthInput);
    expect(screen.getByRole('status')).toHaveTextContent('월은 1~12 사이여야 해요');
    expect(monthInput).toHaveValue('12');
  });

  it('정상 범위 값은 보정 안내가 뜨지 않는다', () => {
    setup();
    const dayInput = screen.getByLabelText('일');
    fireEvent.change(dayInput, { target: { value: '20' } });
    fireEvent.blur(dayInput);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

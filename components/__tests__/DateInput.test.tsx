/**
 * @jest-environment jsdom
 */
import { useState } from 'react';
import { act, render, screen, fireEvent } from '@testing-library/react';
import DateInput from '@/components/DateInput';

type Value = number | null;
const onChange = jest.fn();
beforeEach(() => onChange.mockClear());

/** 실제 화면처럼 바뀐 값을 다시 내려준다. */
function Form({ initial, maxDay }: { initial: [Value, Value, Value]; maxDay: number }) {
  const [[year, month, day], setDate] = useState(initial);
  const update = (index: number) => (value: number) => {
    onChange(['year', 'month', 'day'][index], value);
    setDate((prev) => prev.with(index, value) as typeof prev);
  };
  return (
    <>
      <DateInput
        year={year}
        month={month}
        day={day}
        maxDay={maxDay}
        onYearChange={update(0)}
        onMonthChange={update(1)}
        onDayChange={update(2)}
      />
      <button onClick={() => setDate([2001, 2, 3])}>채우기</button>
    </>
  );
}

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const enter = (label: string) => act(() => field(label).focus());
const leave = (label: string) => act(() => field(label).blur());
const type = (label: string, value: string) => {
  enter(label);
  fireEvent.change(field(label), { target: { value } });
};
const values = () => ['년도', '월', '일'].map((label) => field(label).value);
const open = (initial: [Value, Value, Value] = [null, null, null], maxDay = 31) =>
  render(<Form initial={initial} maxDay={maxDay} />);

describe('DateInput', () => {
  it('년도와 월을 다 채우면 다음 칸으로 넘어간다', () => {
    open();
    type('년도', '1990');
    expect(field('월')).toHaveFocus();
    type('월', '03');
    expect(field('일')).toHaveFocus();
    type('일', '10');
    expect(field('일')).toHaveFocus();
    expect(values()).toEqual(['1990', '03', '10']);
    expect(onChange.mock.calls).toEqual(
      expect.arrayContaining([
        ['year', 1990],
        ['month', 3],
        ['day', 10],
      ])
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('숫자가 아닌 글자는 지운다', () => {
    open();
    type('년도', '19a');
    expect(field('년도')).toHaveValue('19');
  });

  it('채워진 칸을 누르면 전체 선택되어 바로 덮어쓸 수 있다', () => {
    open([1996, 1, 1]);
    for (const [label, length] of [
      ['년도', 4],
      ['월', 2],
      ['일', 2],
    ] as const) {
      enter(label);
      expect([field(label).selectionStart, field(label).selectionEnd]).toEqual([0, length]);
    }
  });

  it('한 자리만 쓴 월과 일은 벗어날 때 두 자리로 맞춘다', () => {
    open([1990, null, null]);
    type('월', '3');
    expect(onChange).not.toHaveBeenCalled();
    leave('월');
    type('일', '7');
    leave('일');
    expect(values()).toEqual(['1990', '03', '07']);
    expect(onChange.mock.calls).toEqual([
      ['month', 3],
      ['day', 7],
    ]);
  });

  it('비운 채 벗어나면 1월 1일로 채우지 않고 이전 값을 되돌린다', () => {
    const { unmount } = open();
    for (const label of ['년도', '월', '일']) {
      enter(label);
      leave(label);
    }
    expect(values()).toEqual(['', '', '']);
    unmount();

    open([1993, 6, 15]);
    for (const label of ['년도', '월', '일']) {
      type(label, '');
      leave(label);
    }
    expect(values()).toEqual(['1993', '06', '15']);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('년도를 쓰다 말면 이전 값을 되돌리고 알려준다', () => {
    open([1993, 6, 15]);
    type('년도', '199');
    leave('년도');
    expect(field('년도')).toHaveValue('1993');
    expect(screen.getByRole('status')).toHaveTextContent('년도 4자리를 입력해주세요');
    expect(onChange).not.toHaveBeenCalled();
  });

  const thisYear = new Date().getFullYear();
  it.each([
    ['년도', '1800', '1900', `년도는 1900~${thisYear} 사이여야 해요`],
    ['년도', String(thisYear + 5), String(thisYear), `년도는 1900~${thisYear} 사이여야 해요`],
    ['월', '13', '12', '월은 1~12 사이여야 해요'],
    ['월', '0', '01', '월은 1~12 사이여야 해요'],
    ['일', '31', '30', '일은 1~30 사이여야 해요'],
    ['일', '0', '01', '일은 1~30 사이여야 해요'],
  ])('범위를 벗어난 %s %s은(는) %s(으)로 고치고 알려준다', (label, typed, fixed, notice) => {
    open([1993, 6, 15], 30);
    type(label, typed);
    leave(label);
    expect(field(label)).toHaveValue(fixed);
    expect(screen.getByRole('status')).toHaveTextContent(notice);
    expect(onChange).toHaveBeenLastCalledWith(expect.any(String), Number(fixed));
  });

  it('밖에서 값을 바꾸면 칸에도 반영한다', () => {
    open([1993, 6, 15]);
    fireEvent.click(screen.getByText('채우기'));
    expect(values()).toEqual(['2001', '02', '03']);
  });
});

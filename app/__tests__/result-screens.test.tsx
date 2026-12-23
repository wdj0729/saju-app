/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { calculateSaju } from '@/lib/saju-calculator';
import { saveSession, type SajuSessionInput } from '@/lib/session';
import FortuneContent from '../fortune/FortuneContent';
import SajuResultContent from '../saju/result/SajuResultContent';

const push = jest.fn();
const router = { push, replace: jest.fn() };
jest.mock('next/navigation', () => ({ useRouter: () => router }));

// 甲戌 일주, 신약, 용신 목, 도화살 등 신살이 있는 사주
const input: SajuSessionInput = {
  name: '홍길동',
  gender: 'F',
  year: 1990,
  month: 3,
  day: 10,
  hour: 9,
  isLunar: false,
};
const open = (patch: Partial<SajuSessionInput> = {}) => {
  const value = { ...input, ...patch };
  saveSession({ input: value, result: calculateSaju(value) });
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  push.mockClear();
  jest.useFakeTimers({ now: new Date('2026-12-23T03:00:00Z'), doNotFake: ['queueMicrotask'] });
});
afterEach(() => jest.useRealTimers());

describe('사주 결과', () => {
  it('오행 분포와 도움이 되는 기운을 한 카드에서 보여주고, 생활 조언은 펼쳐야 보인다', () => {
    open();
    render(<SajuResultContent />);
    const card = screen.getByRole('region', { name: '내 기운의 균형' });
    expect(within(card).getByRole('img', { name: /오행 분포/ })).toBeInTheDocument();
    expect(within(card).getByText(/도움이 되는 기운/)).toHaveTextContent('나무(목)');
    expect(within(card).queryByText(/초록·청록/)).not.toBeInTheDocument();

    fireEvent.click(within(card).getByRole('button', { name: /생활에서 채우는 방법/ }));
    expect(within(card).getByText(/초록·청록/)).toBeInTheDocument();
  });

  it('신살은 이름만 보이고 펼치면 설명이 나온다', () => {
    open();
    render(<SajuResultContent />);
    const toggle = screen.getByRole('button', { name: /신살.*도화살/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText(/매력과 인기운이 강해요/)).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/매력과 인기운이 강해요/)).toBeInTheDocument();
  });

  it('여든이 넘어도 지금 대운이 선택돼 있다', () => {
    open({ year: 1945, gender: 'M' });
    render(<SajuResultContent />);
    expect(screen.getByRole('button', { name: /^81~90세 대운/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });
});

describe('운세', () => {
  it('오늘과 이달만 보여주고, 한 해 운세는 신년운세로 보낸다', () => {
    open();
    render(<FortuneContent />);
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['오늘', '이달']);

    fireEvent.click(screen.getByRole('button', { name: /2027 신년운세/ }));
    expect(push).toHaveBeenCalledWith('/fortune/yearly');
  });
});

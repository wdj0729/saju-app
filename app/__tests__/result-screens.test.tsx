/**
 * @jest-environment jsdom
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { calculateSaju } from '@/lib/saju-calculator';
import { saveSession, type SajuSessionInput } from '@/lib/session';
import { calcCompatibility, saveCompatSession, type CompatRelation } from '@/lib/compatibility';
import CompatibilityResultContent from '../compatibility/result/CompatibilityResultContent';
import FortuneCalendarContent from '../fortune/calendar/FortuneCalendarContent';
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
  it('맨 위에 세 줄 요약을 보여준다', () => {
    open();
    render(<SajuResultContent />);
    const card = screen.getByRole('region', { name: '세 줄 요약' });
    expect(within(card).getByText(/큰 나무/)).toBeInTheDocument();
    expect(within(card).getByText(/2021~2030년은 경쟁·독립의 10년/)).toBeInTheDocument();
    expect(within(card).getByText(/나무의 기운/)).toBeInTheDocument();
  });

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

  it('30일 운세 캘린더로 갈 수 있다', () => {
    open();
    render(<FortuneContent />);
    fireEvent.click(screen.getByRole('button', { name: /30일 캘린더/ }));
    expect(push).toHaveBeenCalledWith('/fortune/calendar');
  });
});

describe('30일 운세 캘린더', () => {
  it('오늘을 먼저 보여주고, 날짜를 누르면 그날의 할 일로 바뀐다', () => {
    open();
    render(<FortuneCalendarContent />);
    expect(screen.getAllByRole('button', { name: /월 \d+일 .요일/ })).toHaveLength(30);
    const detail = screen.getByRole('region', { name: '고른 날의 운세' });
    expect(detail).toHaveTextContent('12월 23일 수요일');
    expect(detail).toHaveTextContent('65점');
    expect(detail).toHaveTextContent('약속 시간 지키기');

    const newYear = screen.getByRole('button', { name: /^1월 1일 금요일/ });
    fireEvent.click(newYear);
    expect(newYear).toHaveAttribute('aria-pressed', 'true');
    expect(detail).toHaveTextContent('1월 1일 금요일');
    expect(detail).not.toHaveTextContent('12월 23일');
  });
});

describe('궁합 결과', () => {
  const openCompat = (relation?: CompatRelation) => {
    const [a, b] = [input, { ...input, name: '김철수', gender: 'M' as const, year: 1988 }].map(
      (person) => ({
        name: person.name,
        gender: person.gender,
        input: person,
        result: calculateSaju(person),
      })
    );
    saveCompatSession({
      personA: a,
      personB: b,
      relation,
      compatibility: calcCompatibility(a.result, b.result, relation),
    });
    render(<CompatibilityResultContent />);
  };
  const requestAi = () => {
    const fetchMock = jest.fn().mockReturnValue(new Promise(() => {}));
    globalThis.fetch = fetchMock;
    fireEvent.click(screen.getByRole('button', { name: 'AI 궁합 분석 요청하기' }));
    return JSON.parse(fetchMock.mock.calls[0][1].body);
  };

  it('친구 궁합은 하트 없이 보여주고 관계를 AI에 보낸다', () => {
    openCompat('friend');
    expect(screen.getByText('친구 궁합')).toBeInTheDocument();
    expect(screen.queryByText(/♡/)).not.toBeInTheDocument();
    expect(requestAi().relation).toBe('friend');
  });

  it('관계가 없는 예전 결과는 연인으로 본다', () => {
    openCompat();
    expect(screen.getByText(/홍길동 ♡ 김철수/)).toBeInTheDocument();
    expect(requestAi().relation).toBe('lover');
  });

  it('저장된 AI 풀이는 연인이면 그대로 쓰고, 친구에게는 보여주지 않는다', () => {
    const key = 'saju-ai-cache:v3:compat:1990-3-10-9-S-F:1988-3-10-9-S-M';
    localStorage.setItem(
      key,
      JSON.stringify({ v: 3, savedAt: Date.now(), sections: { ai: '연인 풀이' } })
    );
    openCompat('friend');
    expect(screen.queryByText('연인 풀이')).not.toBeInTheDocument();
    cleanup();
    openCompat('lover');
    expect(screen.getByText('연인 풀이')).toBeInTheDocument();
  });
});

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
    expect(within(card).getByText(/31~40세는 경쟁·독립의 10년/)).toBeInTheDocument();
    expect(within(card).getByText(/나무의 기운/)).toBeInTheDocument();
  });

  it('만세력 자세히 보기는 접혀 있고, 펼치면 전문 정보와 설명이 나온다', () => {
    open();
    render(<SajuResultContent />);
    const chart = within(screen.getByRole('region', { name: '만세력' }));
    const toggle = chart.getByRole('button', { name: /자세히 보기/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(chart.queryByText('지장간')).not.toBeInTheDocument();

    fireEvent.click(toggle);
    for (const title of ['지장간', '12운성', '합·충', '공망'])
      expect(chart.getByRole('heading', { name: title })).toBeInTheDocument();
    // 甲 일간: 午 사, 卯 제왕, 戌 양, 巳 병
    const stages = chart.getByRole('list', { name: '12운성' });
    expect(
      within(stages)
        .getAllByRole('listitem')
        .map((li) => li.textContent)
    ).toEqual(['시병', '일양', '월제왕', '년사']);
    expect(chart.getByText(/월지 묘\(卯\) · 일지 술\(戌\)/)).toBeInTheDocument();
    expect(chart.getByText(/신\(申\)·유\(酉\)/)).toHaveTextContent('내 사주에는 없어요');
    expect(chart.getByText(/기\(己\)를 넣어/)).toBeInTheDocument();
  });

  it('만세력 위에 누구의 사주인지 보여준다', () => {
    open({ name: '' });
    render(<SajuResultContent />);
    const chart = within(screen.getByRole('region', { name: '만세력' }));
    expect(chart.getByText('1990.03.10 양력 · 사시(09~11시) · 여 · 만 36세')).toBeInTheDocument();
  });

  it('여덟 글자를 저마다의 오행 색으로 채운다', () => {
    open();
    render(<SajuResultContent />);
    const chart = within(screen.getByRole('region', { name: '만세력' }));
    // 일주 甲戌: 윗글자는 나무, 아랫글자는 흙
    expect(chart.getByText('甲').parentElement).toHaveClass('bg-mok');
    expect(chart.getByText('戌').parentElement).toHaveClass('bg-to');
    expect(chart.getByText('庚').parentElement).toHaveClass('bg-geum');
  });

  it('자세히 보기를 펼쳐 두면 다음에도 펼쳐져 있고, 접으면 접혀 있다', () => {
    open();
    const { unmount } = render(<SajuResultContent />);
    fireEvent.click(screen.getByRole('button', { name: /자세히 보기/ }));
    unmount();

    const second = render(<SajuResultContent />);
    expect(screen.getByRole('heading', { name: '지장간' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /자세히 보기/ }));
    second.unmount();

    render(<SajuResultContent />);
    expect(screen.queryByRole('heading', { name: '지장간' })).not.toBeInTheDocument();
  });

  it('저장할 수 없는 브라우저에서도 자세히 보기가 펼쳐진다', () => {
    open();
    const blocked = () => {
      throw new Error('SecurityError');
    };
    render(<SajuResultContent />);
    const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    fireEvent.click(screen.getByRole('button', { name: /자세히 보기/ }));
    setItem.mockRestore();
    expect(screen.getByRole('heading', { name: '지장간' })).toBeInTheDocument();
  });

  it('태어난 시를 몰라도 만세력을 자세히 볼 수 있다', () => {
    open({ hour: null });
    render(<SajuResultContent />);
    fireEvent.click(screen.getByRole('button', { name: /자세히 보기/ }));
    const stages = screen.getByRole('list', { name: '12운성' });
    expect(within(stages).getAllByRole('listitem')[0]).toHaveTextContent('시모름');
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

  it('고른 대운의 10년을 연도별로 보여주고 올해를 표시한다', () => {
    open();
    render(<SajuResultContent />);
    const years = within(screen.getByRole('group', { name: '연도별 흐름' }));
    expect(years.getAllByRole('button').map((b) => b.textContent?.slice(0, 4))).toEqual(
      Array.from({ length: 10 }, (_, i) => String(2021 + i))
    );
    expect(years.getByRole('button', { name: /^2026년 병오.*올해/ })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: /달별 흐름/ })).not.toBeInTheDocument();
  });

  it('연도를 누르면 열두 달이 펼쳐지고, 달을 누르면 그달의 설명이 나온다', () => {
    open();
    render(<SajuResultContent />);
    fireEvent.click(screen.getByRole('button', { name: /^2026년/ }));
    expect(screen.getByText(/해예요/)).toBeInTheDocument();
    const months = within(screen.getByRole('group', { name: '2026년 달별 흐름' }));
    expect(months.getAllByRole('button')).toHaveLength(12);
    expect(months.getByRole('button', { pressed: true })).toHaveAccessibleName(
      /^2026년 12월 7일부터 경자.*이번 달/
    );

    fireEvent.click(months.getByRole('button', { name: /^2026년 2월 4일부터 경인/ }));
    expect(months.getByRole('button', { pressed: true })).toHaveAccessibleName(/경인/);
    expect(screen.getByText(/달이에요/)).toBeInTheDocument();
  });

  it('펼친 연도에 그해 나이를 보여준다', () => {
    open();
    render(<SajuResultContent />);
    fireEvent.click(screen.getByRole('button', { name: /^2026년/ }));
    expect(screen.getByText(/2026년 병오\(丙午\)/)).toHaveTextContent('만 36세가 되는 해');
  });

  it('다른 대운을 고르면 펼친 연도가 닫히고 그 대운의 연도로 바뀐다', () => {
    open();
    render(<SajuResultContent />);
    fireEvent.click(screen.getByRole('button', { name: /^2026년/ }));
    fireEvent.click(screen.getByRole('button', { name: /^41~50세 대운/ }));
    expect(screen.queryByRole('group', { name: /달별 흐름/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^2031년/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^2026년/ })).not.toBeInTheDocument();
  });

  // 대운은 만 나이로 바뀌므로 생일과 입춘에 따라 연도 목록의 앞뒤로 한 해가 더 걸친다.
  it.each([
    ['생일이 안 지난 대운 마지막 해', '2026-12-23', { year: 1968, month: 12, day: 31 }, 2016, 2026],
    [
      '생일이 지난 대운 첫해의 입춘 전',
      '2027-01-20',
      { year: 1968, month: 1, day: 10 },
      2026,
      2036,
    ],
  ])('%s에도 올해가 목록에 있다', (_, now, birth, first, last) => {
    jest.setSystemTime(new Date(`${now}T03:00:00Z`));
    open(birth);
    render(<SajuResultContent />);
    const years = within(screen.getByRole('group', { name: '연도별 흐름' })).getAllByRole('button');
    expect(years[0]).toHaveTextContent(String(first));
    expect(years.at(-1)).toHaveTextContent(String(last));
    fireEvent.click(screen.getByRole('button', { name: /^2026년.*올해/ }));
    expect(screen.getByRole('button', { name: /이번 달/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('바로가기를 누르면 그 자리로 옮겨 간다', () => {
    const scrolled: string[] = [];
    Element.prototype.scrollIntoView = function () {
      scrolled.push(this.getAttribute('aria-label') ?? '');
    };
    open();
    render(<SajuResultContent />);
    const nav = within(screen.getByRole('navigation', { name: '결과 바로가기' }));
    fireEvent.click(nav.getByRole('button', { name: '만세력' }));
    fireEvent.click(nav.getByRole('button', { name: 'AI 풀이' }));
    fireEvent.click(nav.getByRole('button', { name: '대운' }));
    expect(scrolled).toEqual(['만세력', 'AI 풀이', '대운']);
    expect(screen.getByRole('region', { name: '대운' })).toHaveFocus();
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
  const openCompat = (relation?: CompatRelation, patchB: Partial<SajuSessionInput> = {}) => {
    const personB = { ...input, name: '김철수', gender: 'M' as const, year: 1988, ...patchB };
    const [a, b] = [input, personB].map((person) => ({
      name: person.name,
      gender: person.gender,
      input: person,
      result: calculateSaju(person),
    }));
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

  it('점수 아래에 두 사람의 사주와 생년월일을 나란히 보여준다', () => {
    openCompat('lover', { hour: null });
    const charts = within(screen.getByRole('region', { name: '두 사람의 사주' }));
    const mine = charts.getByRole('group', { name: '홍길동의 사주' });
    expect(mine).toHaveTextContent('1990.03.10 양력');
    expect(mine).toHaveTextContent('사시(09~11시) · 여 · 만 36세');
    // 시·일·월·년: 己巳 甲戌 己卯 庚午
    expect(
      within(mine)
        .getAllByText(/^[\u4e00-\u9fff]$/)
        .map((e) => e.textContent)
        .join('')
    ).toBe('己甲己庚巳戌卯午');
    expect(within(mine).getByText('甲').parentElement).toHaveClass('bg-mok');

    const other = charts.getByRole('group', { name: '김철수의 사주' });
    expect(other).toHaveTextContent('1988.03.10 양력');
    expect(other).toHaveTextContent('시간 모름 · 남 · 만 38세');
    expect(within(other).getAllByText(/^[\u4e00-\u9fff]$/)).toHaveLength(6);
    expect(within(other).getByText('모름')).toBeInTheDocument();
  });

  it('생년월일이 없는 예전 궁합 결과도 여덟 글자는 보여준다', () => {
    const result = calculateSaju(input);
    const person = { name: '', gender: 'F' as const, result };
    saveCompatSession({
      personA: person,
      personB: person,
      compatibility: calcCompatibility(result, result),
    });
    render(<CompatibilityResultContent />);
    const mine = screen.getByRole('group', { name: '나의 사주' });
    expect(within(mine).getByText('甲')).toBeInTheDocument();
    expect(mine).not.toHaveTextContent('양력');
    expect(screen.getByRole('group', { name: '상대의 사주' })).toBeInTheDocument();
  });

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

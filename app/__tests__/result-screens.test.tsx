/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { calculateSaju } from '@/lib/saju-calculator';
import { saveSession, type SajuSessionInput } from '@/lib/session';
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
  it('맨 위에 시·일·월·년을 보여주고, 바로가기 메뉴는 없다', () => {
    open();
    const { container } = render(<SajuResultContent />);
    const body = container.querySelector('header')!.nextElementSibling!;
    expect(body.textContent).toMatch(/^시정재己/);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    const chart = screen.getByRole('region', { name: '만세력' });
    const summary = screen.getByRole('region', { name: '세 줄 요약' });
    expect(chart.compareDocumentPosition(summary)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('만세력 다음에 세 줄 요약을 보여준다', () => {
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

  it('만세력 아래에 누구의 사주인지 보여준다', () => {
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

  it('AI 분석이 없다', () => {
    open();
    const { container } = render(<SajuResultContent />);
    expect(container).not.toHaveTextContent(/AI|심층 분석/);
    expect(screen.queryByRole('button', { name: /분석/ })).not.toBeInTheDocument();
  });

  const expectInOrder = (text: string | null, words: string[]) => {
    const found = words.map((word) => text!.indexOf(word));
    expect(found).not.toContain(-1);
    expect(found).toEqual([...found].sort((a, b) => a - b));
  };

  it('만세력, 요약, 타고난 성격, 기운의 균형, 시간의 흐름 순서로 읽는다', () => {
    open();
    const { container } = render(<SajuResultContent />);
    expectInOrder(container.textContent, [
      '1990.03.10',
      '타고난 나',
      '타고난 기질',
      '타고난 특징',
      '내 기운의 균형',
      '10년마다 바뀌는 큰 흐름',
      '연도를 누르면',
    ]);
  });

  it('요약의 세 줄도 아래 내용과 같은 순서다', () => {
    open();
    render(<SajuResultContent />);
    const card = screen.getByRole('region', { name: '세 줄 요약' });
    expectInOrder(card.textContent, ['타고난 나', '도움이 되는 것', '지금은']);
  });

  it('누구의 사주인지와 보정 안내는 자세히 보기를 펼쳐도 글자 바로 아래에 있다', () => {
    open({ minute: 20, place: '서울' });
    render(<SajuResultContent />);
    fireEvent.click(screen.getByRole('button', { name: /자세히 보기/ }));
    const chart = screen.getByRole('region', { name: '만세력' });
    expectInOrder(chart.textContent, [
      '1990.03.10',
      '기준으로 계산했어요',
      '글자 뜻 보기',
      '지장간',
    ]);
  });

  it('저장, 질문, 궁합, 공유 기능이 없다', () => {
    open();
    render(<SajuResultContent />);
    expect(
      screen.queryByRole('button', { name: /저장|궁합|링크|이미지|공유|질문|보내기/ })
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/저장해 두면|물어보기/)).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});

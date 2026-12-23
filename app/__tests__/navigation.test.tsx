/**
 * @jest-environment jsdom
 */
import { StrictMode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import SessionExpiredPage from '@/components/SessionExpiredPage';
import SiteFooter from '@/components/SiteFooter';
import { useSessionOrRedirect } from '@/hooks/useSessionOrRedirect';
import { setPrefillA } from '@/lib/compatibility-prefill';
import { calculateSaju } from '@/lib/saju-calculator';
import { loadCompatSession } from '@/lib/compatibility';
import { loadSession, saveSession, type SajuSessionInput } from '@/lib/session';
import nextConfig from '../../next.config';
import HomePage from '../page';
import SajuLoader from '../saju/SajuLoader';
import CompatibilityLoader from '../compatibility/CompatibilityLoader';

const push = jest.fn();
const router = { push, replace: jest.fn() };
jest.mock('next/navigation', () => ({
  useRouter: () => router,
}));

const input: SajuSessionInput = {
  name: '홍길동',
  gender: 'F',
  year: 1991,
  month: 3,
  day: 14,
  hour: null,
  isLunar: false,
};
const saveInput = () => saveSession({ input, result: calculateSaju(input) });

function fillForm() {
  fireEvent.click(screen.getByRole('button', { name: '여성' }));
  fireEvent.change(screen.getByLabelText('년도'), { target: { value: '1991' } });
  fireEvent.change(screen.getByLabelText('월'), { target: { value: '03' } });
  fireEvent.change(screen.getByLabelText('일'), { target: { value: '14' } });
}
const submit = () => fireEvent.click(screen.getByRole('button', { name: '사주 분석하기' }));

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  push.mockClear();
  window.history.replaceState(null, '', '/');
});

describe('첫 화면', () => {
  it('사주 입력을 바로 보여주고, 돌아갈 곳이 없으니 뒤로 버튼은 없다', () => {
    render(<HomePage />);
    expect(screen.getByRole('button', { name: '사주 분석하기' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /뒤로/ })).not.toBeInTheDocument();
  });

  it('저장된 프로필이 있을 때만 관리 화면으로 이어진다', () => {
    const { unmount } = render(<HomePage />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    unmount();

    localStorage.setItem(
      'saju-profiles',
      JSON.stringify([{ ...input, id: 'p1', ilgan: '癸', createdAt: 0 }])
    );
    render(<HomePage />);
    expect(screen.getByRole('link', { name: '프로필 관리' })).toHaveAttribute('href', '/profiles');
  });

  it('예전 사주 입력 주소는 첫 화면으로 보낸다', async () => {
    expect(await nextConfig.redirects?.()).toEqual([
      { source: '/saju', destination: '/', permanent: false },
    ]);
  });

  it('다시 입력하기에서 다른 사람을 새로 입력할 수 있다', () => {
    saveInput();
    window.history.replaceState(null, '', '/?edit=1');
    render(<HomePage />);
    expect(screen.getByLabelText('년도')).toHaveValue('1991');
    fireEvent.click(screen.getByRole('button', { name: '새로 입력' }));
    expect(screen.getByLabelText('년도')).toHaveValue('');
    expect(window.location.search).toBe('');
    expect(screen.getByRole('link', { name: /이어서 보기/ })).toBeInTheDocument();
  });
});

describe('사주 입력', () => {
  it('아무것도 고르지 않으면 분석하지 않고 빠진 것을 알려준다', () => {
    render(<SajuLoader />);
    submit();
    expect(screen.getByRole('alert')).toHaveTextContent('성별을 선택해주세요');
    expect(push).not.toHaveBeenCalled();
  });

  it('지역에 따라 시주가 바뀌는 시각이면 알려주고, 지역을 고르면 사라진다', () => {
    render(<SajuLoader />);
    fillForm();
    fireEvent.click(screen.getByRole('button', { name: '정확한 시각' }));
    fireEvent.change(screen.getByLabelText('태어난 시각'), { target: { value: '11:11' } });
    expect(screen.getByText(/시주가 달라져요/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('태어난 지역'), { target: { value: '서울' } });
    expect(screen.queryByText(/시주가 달라져요/)).not.toBeInTheDocument();
  });

  it('정확한 시각을 고르고 비워두면 모름으로 계산하지 않는다', () => {
    render(<SajuLoader />);
    fillForm();
    fireEvent.click(screen.getByRole('button', { name: '정확한 시각' }));
    submit();
    expect(screen.getByRole('alert')).toHaveTextContent('태어난 시각을 입력해주세요');
    expect(loadSession()).toBeNull();
  });

  it.each([
    ['/', '/saju/result'],
    ['/?next=/fortune', '/fortune'],
    ['/?next=/fortune/calendar', '/fortune/calendar'],
    ['/?next=https://evil.example', '/saju/result'],
  ])('%s에서 입력을 마치면 %s로 간다', (from, to) => {
    window.history.replaceState(null, '', from);
    render(<SajuLoader />);
    fillForm();
    submit();
    expect(push).toHaveBeenCalledWith(to);
    expect(loadSession()?.input).toMatchObject({ gender: 'F', year: 1991, month: 3, day: 14 });
  });

  it('다시 입력하기로 오면 지난 입력을 채우고, 그냥 오면 비워 둔 채 결과로 돌아갈 길을 준다', () => {
    saveInput();
    const { unmount } = render(<SajuLoader />);
    expect(screen.getByLabelText('년도')).toHaveValue('');
    expect(screen.getByRole('link', { name: /홍길동의 사주 이어서 보기/ })).toHaveAttribute(
      'href',
      '/saju/result'
    );
    unmount();

    window.history.replaceState(null, '', '/?edit=1');
    render(<SajuLoader />);
    expect(screen.getByLabelText('년도')).toHaveValue('1991');
  });
});

it('화면 아래에는 안내 문구만 있다', () => {
  render(<SiteFooter />);
  expect(screen.getByText(/재미와 참고/)).toBeInTheDocument();
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

it('궁합은 방금 본 사주를 내 정보에만 채운다', () => {
  saveInput();
  render(<CompatibilityLoader />);
  const [mine, partner] = screen.getAllByLabelText('년도');
  expect(mine).toHaveValue('1991');
  expect(partner).toHaveValue('');
  fireEvent.click(screen.getByRole('button', { name: '궁합 분석하기' }));
  expect(screen.getByRole('alert')).toHaveTextContent('상대방 정보: 성별을 선택해주세요');
});

it('궁합은 고른 관계를 저장하고, 다시 입력하기로 오면 되살린다', () => {
  saveInput();
  const { unmount } = render(<CompatibilityLoader />);
  expect(screen.getByRole('button', { name: /연인/ })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByRole('button', { name: /동료/ }));
  fireEvent.click(screen.getAllByRole('button', { name: '남성' })[1]);
  const partner = (label: string) => screen.getAllByLabelText(label)[1];
  fireEvent.change(partner('년도'), { target: { value: '1988' } });
  fireEvent.change(partner('월'), { target: { value: '07' } });
  fireEvent.change(partner('일'), { target: { value: '20' } });
  fireEvent.click(screen.getByRole('button', { name: '궁합 분석하기' }));
  expect(push).toHaveBeenCalledWith('/compatibility/result');
  expect(loadCompatSession()?.relation).toBe('coworker');
  unmount();

  window.history.replaceState(null, '', '/compatibility?edit=1');
  render(<CompatibilityLoader />);
  expect(screen.getByRole('button', { name: /동료/ })).toHaveAttribute('aria-pressed', 'true');
});

it('궁합은 고른 프로필을 방금 본 사주보다 먼저 쓴다', () => {
  saveInput();
  setPrefillA({ ...input, id: 'p2', year: 1985, ilgan: '癸', createdAt: 0 });
  render(
    <StrictMode>
      <CompatibilityLoader />
    </StrictMode>
  );
  expect(screen.getAllByLabelText('년도')[0]).toHaveValue('1985');
});

describe('결과가 없는 화면', () => {
  function Page() {
    const session = useSessionOrRedirect(loadSession, null);
    if (session === 'not-found') return <SessionExpiredPage redirectPath="/?next=/fortune" />;
    return <p>{session?.input.name} 결과</p>;
  }

  it('처음 온 사람에게 만료됐다고 하지 않는다', () => {
    render(<Page />);
    expect(screen.queryByText(/만료/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: '생년월일 입력하기' })).toHaveAttribute(
      'href',
      '/?next=/fortune'
    );
  });

  it('저장된 프로필을 고르면 바로 결과로 바뀐다', async () => {
    localStorage.setItem(
      'saju-profiles',
      JSON.stringify([{ ...input, id: 'p1', ilgan: '癸', createdAt: 0 }])
    );
    render(<Page />);
    fireEvent.click(screen.getByRole('button', { name: '홍길동 프로필 선택' }));
    expect(await screen.findByText('홍길동 결과')).toBeInTheDocument();
  });
});

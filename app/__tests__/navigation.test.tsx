/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen } from '@testing-library/react';
import SiteFooter from '@/components/SiteFooter';
import { calculateSaju } from '@/lib/saju-calculator';
import { loadSession, saveSession, type SajuSessionInput } from '@/lib/session';
import nextConfig from '../../next.config';
import HomePage from '../page';
import SajuLoader from '../saju/SajuLoader';
import SajuResultContent from '../saju/result/SajuResultContent';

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

  it('예전에 저장한 프로필이 있어도 목록을 보여주지 않고, 지우지도 않는다', () => {
    const saved = JSON.stringify([{ ...input, id: 'p1', ilgan: '癸', createdAt: 0 }]);
    localStorage.setItem('saju-profiles', saved);
    render(<HomePage />);
    expect(screen.queryByText(/프로필/)).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(localStorage.getItem('saju-profiles')).toBe(saved);
  });

  it('예전 사주 입력 주소와 없앤 화면의 주소는 첫 화면으로 보낸다', async () => {
    expect(await nextConfig.redirects?.()).toEqual([
      { source: '/saju', destination: '/', permanent: false },
      { source: '/fortune/:path*', destination: '/', permanent: false },
      { source: '/compatibility/:path*', destination: '/', permanent: false },
      { source: '/profiles', destination: '/', permanent: false },
      { source: '/saju/share', destination: '/', permanent: false },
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

  it('입력을 마치면 사주 결과로 간다', () => {
    render(<SajuLoader />);
    fillForm();
    submit();
    expect(push).toHaveBeenCalledWith('/saju/result');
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

it('결과가 없으면 만료됐다고 하지 않고 입력 화면으로 안내한다', () => {
  render(<SajuResultContent />);
  expect(screen.queryByText(/만료/)).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: '생년월일 입력하기' })).toHaveAttribute('href', '/');
});

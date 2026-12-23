/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen } from '@testing-library/react';
import Home from '../page';

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));

const profile = {
  id: 'p1',
  name: '홍길동',
  year: 1990,
  month: 6,
  day: 15,
  hour: null,
  isLunar: false,
  gender: 'M',
  ilgan: '甲',
  createdAt: 0,
};

function importFile(profiles: unknown[]) {
  const text = JSON.stringify({ version: 1, profiles });
  // jsdom의 File에는 text()가 없어 필요한 부분만 흉내 낸다.
  const file = { name: 'saju-profiles.json', text: async () => text };
  fireEvent.change(screen.getByLabelText('프로필 파일'), { target: { files: [file] } });
}

beforeEach(() => localStorage.clear());

it('첫 프로필의 오늘 점수와 할 일, 피할 일을 보여준다', () => {
  jest.useFakeTimers({ now: new Date('2026-12-23T03:00:00Z') });
  localStorage.setItem(
    'saju-profiles',
    JSON.stringify([{ ...profile, month: 3, day: 10, hour: 9 }])
  );
  render(<Home />);
  const card = screen.getByRole('button', { name: /홍길동님의 오늘/ });
  expect(card).toHaveTextContent('65점');
  expect(card).toHaveTextContent('약속 시간 지키기');
  expect(card).toHaveTextContent('절차 건너뛰기');
  jest.useRealTimers();
});

it('프로필 내보내기·가져오기는 편집할 때만 보인다', () => {
  localStorage.setItem('saju-profiles', JSON.stringify([profile]));
  render(<Home />);
  expect(screen.queryByRole('button', { name: '내보내기' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: '가져오기' })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: '편집' }));
  expect(screen.getByRole('button', { name: '내보내기' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '가져오기' })).toBeInTheDocument();
});

describe('홈 프로필 가져오기', () => {
  it('저장된 프로필이 없어도 가져올 수 있고, 결과를 알려준다', async () => {
    render(<Home />);
    expect(screen.getByRole('button', { name: '내보낸 프로필 파일 가져오기' })).toBeInTheDocument();

    importFile([profile]);

    expect(await screen.findByText('1개 가져왔어요')).toBeInTheDocument();
    expect(screen.getByText(/홍길동 ·/)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '내보낸 프로필 파일 가져오기' })
    ).not.toBeInTheDocument();
  });

  it('이름이 글자가 아닌 프로필은 걸러서 화면이 깨지지 않는다', async () => {
    render(<Home />);
    importFile([{ ...profile, name: { first: '길동' } }]);
    expect(await screen.findByText('파일에 가져올 수 있는 프로필이 없어요.')).toBeInTheDocument();
  });
});

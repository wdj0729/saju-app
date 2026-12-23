/**
 * @jest-environment jsdom
 */
import { render, screen } from '@testing-library/react';
import SessionExpiredPage from '@/components/SessionExpiredPage';
import CompatibilityLoader from '../compatibility/CompatibilityLoader';
import SajuLoader from '../saju/SajuLoader';

const router = { push: jest.fn(), replace: jest.fn() };
jest.mock('next/navigation', () => ({ useRouter: () => router }));

const base = { year: 1990, month: 3, day: 10, hour: null, isLunar: false, gender: 'M' };
beforeEach(() => {
  sessionStorage.clear();
  localStorage.setItem(
    'saju-profiles',
    JSON.stringify([
      { ...base, id: 'a', name: '먼저저장', ilgan: '甲', createdAt: 0 },
      { ...base, id: 'b', name: '즐겨찾기', ilgan: '甲', createdAt: 1, favorite: true },
    ])
  );
});

it.each([
  ['사주 입력', <SajuLoader key="s" />],
  ['궁합 입력', <CompatibilityLoader key="c" />],
  ['운세 볼 사람 고르기', <SessionExpiredPage key="e" redirectPath="/saju" />],
])('%s 화면도 즐겨찾기한 사람을 먼저 보여준다', (_, page) => {
  render(page);
  const [favorite] = screen.getAllByText(/즐겨찾기/);
  const [other] = screen.getAllByText(/먼저저장/);
  expect(favorite.compareDocumentPosition(other)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});

/**
 * @jest-environment jsdom
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import ProfilesContent from '../profiles/ProfilesContent';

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

it('저장된 프로필이 없으면 입력 화면으로 가는 길을 보여준다', () => {
  render(<ProfilesContent />);
  expect(screen.getByText('저장된 프로필이 없어요.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '사주 입력하기' })).toHaveAttribute('href', '/');
});

it('프로필 내보내기·가져오기는 편집할 때만 보인다', () => {
  localStorage.setItem('saju-profiles', JSON.stringify([profile]));
  render(<ProfilesContent />);
  expect(screen.queryByRole('button', { name: '내보내기' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: '가져오기' })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: '편집' }));
  expect(screen.getByRole('button', { name: '내보내기' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '가져오기' })).toBeInTheDocument();
});

describe('프로필 가져오기', () => {
  it('가져온 사람이 목록에 보이고 결과를 알려준다', async () => {
    localStorage.setItem('saju-profiles', JSON.stringify([{ ...profile, id: 'p0', name: '가' }]));
    render(<ProfilesContent />);
    importFile([profile]);
    expect(await screen.findByText('1명 추가했어요')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^홍길동 1990/ })).toBeInTheDocument();
  });

  it('추가한 사람, 메모·즐겨찾기를 채운 사람, 그대로 둔 사람을 나눠 알려준다', async () => {
    const [a, b, c] = ['가', '나', '다'].map((name) => ({ ...profile, id: name, name }));
    localStorage.setItem('saju-profiles', JSON.stringify([a, b]));
    render(<ProfilesContent />);
    importFile([a, { ...b, memo: '3월에 이직' }, c]);
    expect(
      await screen.findByText(
        '1명 추가했어요 · 1명의 메모·즐겨찾기를 채웠어요 · 1명은 이미 있어 그대로 뒀어요'
      )
    ).toBeInTheDocument();
    expect(screen.getByText(/3월에 이직/)).toBeInTheDocument();
    // 목록이 길어도 보이게 가져오기 버튼이 있는 목록 위쪽에 알려준다.
    const list = screen.getByRole('list', { name: '저장된 프로필' });
    expect(
      screen.getByRole('status').compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('이어서 다시 가져와도 새 안내를 5초 동안 보여준다', async () => {
    jest.useFakeTimers();
    render(<ProfilesContent />);
    importFile([profile]);
    await act(() => jest.advanceTimersByTimeAsync(4000));
    importFile([profile]);
    await act(() => jest.advanceTimersByTimeAsync(4000));
    expect(screen.getByRole('status')).toHaveTextContent('1명은 이미 있어 그대로 뒀어요');
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    jest.useRealTimers();
  });

  it('이름이 글자가 아닌 프로필은 걸러서 화면이 깨지지 않는다', async () => {
    localStorage.setItem('saju-profiles', JSON.stringify([{ ...profile, id: 'p0', name: '가' }]));
    render(<ProfilesContent />);
    importFile([{ ...profile, name: { first: '길동' } }]);
    expect(await screen.findByText('파일에 가져올 수 있는 프로필이 없어요.')).toBeInTheDocument();
  });
});

describe('저장 목록', () => {
  const save = (...patches: object[]) =>
    localStorage.setItem(
      'saju-profiles',
      JSON.stringify(patches.map((patch, i) => ({ ...profile, id: `p${i}`, ...patch })))
    );
  const stored = () => JSON.parse(localStorage.getItem('saju-profiles')!);
  const rows = () =>
    within(screen.getByRole('list', { name: '저장된 프로필' }))
      .getAllByRole('listitem')
      .map((row) => row.textContent!.match(/[가-힣]+/)![0]);

  it('즐겨찾기를 누르면 맨 위로 올라가고 저장된다', () => {
    save({ name: '가' }, { name: '나' });
    render(<ProfilesContent />);
    expect(rows()).toEqual(['가', '나']);

    const star = screen.getByRole('button', { name: '나 즐겨찾기' });
    fireEvent.click(star);
    expect(rows()).toEqual(['나', '가']);
    expect(screen.getByRole('button', { name: '나 즐겨찾기' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(stored()[1].favorite).toBe(true);
  });

  it('프로필을 펼치면 사주와 궁합으로 갈 수 있다', () => {
    save({ name: '가' });
    render(<ProfilesContent />);
    const row = within(screen.getByRole('list', { name: '저장된 프로필' }));
    fireEvent.click(row.getByRole('button', { name: /^가 1990/ }));
    expect(row.getByRole('button', { name: /사주/ })).toBeInTheDocument();
    expect(row.getByRole('button', { name: /궁합/ })).toBeInTheDocument();
    expect(row.queryByRole('button', { name: /운세|신년/ })).not.toBeInTheDocument();
  });

  it('프로필이 다섯 개부터 검색할 수 있다', () => {
    save({ name: '가' }, { name: '나' }, { name: '다' }, { name: '라' });
    const { unmount } = render(<ProfilesContent />);
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    unmount();

    save({ name: '가' }, { name: '나' }, { name: '다' }, { name: '라' }, { name: '마' });
    render(<ProfilesContent />);
    const box = screen.getByRole('searchbox', { name: '프로필 검색' });
    fireEvent.change(box, { target: { value: '다' } });
    expect(rows()).toEqual(['다']);
    fireEvent.change(box, { target: { value: '하' } });
    expect(screen.getByText('찾는 프로필이 없어요.')).toBeInTheDocument();
  });

  it('메모를 쓰면 저장되고 목록에 보인다', () => {
    save({ name: '가' });
    render(<ProfilesContent />);
    fireEvent.click(screen.getByRole('button', { name: /^가 1990/ }));
    fireEvent.click(screen.getByRole('button', { name: '메모 쓰기' }));
    fireEvent.change(screen.getByRole('textbox', { name: '가 메모' }), {
      target: { value: '  3월에 이직  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: '메모 저장' }));
    expect(stored()[0].memo).toBe('3월에 이직');
    expect(screen.getByRole('button', { name: '메모 고치기' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^가 1990/ }));
    expect(screen.getByText('3월에 이직')).toBeInTheDocument();
  });

  it('저장 공간이 없으면 메모를 지우지 않고 알려준다', () => {
    save({ name: '가' });
    render(<ProfilesContent />);
    fireEvent.click(screen.getByRole('button', { name: /^가 1990/ }));
    fireEvent.click(screen.getByRole('button', { name: '메모 쓰기' }));
    const box = screen.getByRole('textbox', { name: '가 메모' });
    fireEvent.change(box, { target: { value: '긴 메모' } });
    const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    fireEvent.click(screen.getByRole('button', { name: '메모 저장' }));
    setItem.mockRestore();
    expect(screen.getByRole('alert')).toHaveTextContent('저장하지 못했어요');
    expect(box).toHaveValue('긴 메모');
  });

  it('저장 공간이 없으면 프로필 편집 화면을 닫지 않고 알려준다', () => {
    save({ name: '가' });
    render(<ProfilesContent />);
    fireEvent.click(screen.getByRole('button', { name: '편집' }));
    fireEvent.click(screen.getByRole('button', { name: /^가 1990/ }));
    const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    fireEvent.click(screen.getByRole('button', { name: '저장' }));
    setItem.mockRestore();
    expect(screen.getByText(/저장하지 못했어요/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '저장' })).toBeInTheDocument();
  });

  it('가져온 파일의 메모가 글자가 아니면 메모만 버린다', async () => {
    render(<ProfilesContent />);
    importFile([{ ...profile, memo: { a: 1 }, favorite: 'yes' }]);
    expect(await screen.findByText('1명 추가했어요')).toBeInTheDocument();
    expect(stored()[0]).not.toHaveProperty('memo');
    expect(stored()[0]).not.toHaveProperty('favorite');
  });
});

import { formatProfileSummary, searchProfiles, sortProfiles } from '../profile-list';
import type { Profile } from '../profiles';

const make = (id: string, patch: Partial<Profile> = {}): Profile => ({
  id,
  name: id,
  year: 1990,
  month: 3,
  day: 10,
  hour: null,
  isLunar: false,
  gender: 'M',
  ilgan: '甲',
  createdAt: 0,
  ...patch,
});
const ids = (profiles: Profile[]) => profiles.map((p) => p.id).join('');

beforeEach(() => jest.useFakeTimers({ now: new Date('2026-12-23T03:00:00Z') }));
afterEach(() => jest.useRealTimers());

describe('formatProfileSummary', () => {
  it('생년월일, 만 나이, 일간을 보여준다', () => {
    expect(formatProfileSummary(make('a'))).toBe('1990.03.10 양력 · 만 36세 · 갑목(甲)');
  });

  it('음력 생일은 양력으로 바꿔 나이를 센다', () => {
    // 음력 1990년 11월 20일은 양력 1991년 1월 5일
    const lunar = make('a', { month: 11, day: 20, isLunar: true });
    expect(formatProfileSummary(lunar)).toBe('1990.11.20 음력 · 만 35세 · 갑목(甲)');
    expect(formatProfileSummary(make('a', { month: 11, day: 20 }))).toContain('만 36세');
  });

  it('없는 날짜가 저장돼 있으면 나이만 뺀다', () => {
    expect(formatProfileSummary(make('a', { month: 2, day: 31 }))).toBe(
      '1990.02.31 양력 · 갑목(甲)'
    );
  });
});

it('sortProfiles는 즐겨찾기를 앞에 두고 나머지 순서는 지킨다', () => {
  const list = [make('a'), make('b', { favorite: true }), make('c'), make('d', { favorite: true })];
  expect(ids(sortProfiles(list))).toBe('bdac');
  expect(ids(list)).toBe('abcd');
});

describe('searchProfiles', () => {
  const list = [
    make('a', { name: '김민수', memo: '회사 동료, 3월 이직' }),
    make('b', { name: 'Anna', year: 1985, ilgan: '癸' }),
  ];
  it.each([
    ['민수', 'a'],
    [' anna ', 'b'],
    ['이직', 'a'],
    ['1985', 'b'],
    ['계수', 'b'],
    ['', 'ab'],
    ['없는 사람', ''],
  ])('"%s"로 찾는다', (query, expected) => {
    expect(ids(searchProfiles(list, query))).toBe(expected);
  });

  it.each(['양', '세', '만', '정'])(
    '성씨 "%s"가 화면 표시용 글자나 일간에 걸리지 않는다',
    (query) => {
      const people = [
        make('a', { name: `${query}유미` }),
        make('b', { name: '김민수', ilgan: '丁' }),
      ];
      expect(ids(searchProfiles(people, query))).toBe('a');
    }
  );
});

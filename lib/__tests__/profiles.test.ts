import {
  loadProfiles,
  saveProfile,
  deleteProfile,
  isProfileSaved,
  parseImportedProfiles,
  importProfiles,
  updateProfile,
} from '../profiles';
import type { Profile } from '../profiles';
import type { SajuSessionInput } from '../session';
import { setupStorageMock } from './test-utils';

const store = setupStorageMock('localStorage');

const INPUT: SajuSessionInput = {
  name: '홍길동',
  year: 1990,
  month: 6,
  day: 15,
  hour: null,
  isLunar: false,
  gender: 'M',
};

describe('loadProfiles', () => {
  it('비어있으면 [] 반환', () => {
    expect(loadProfiles()).toEqual([]);
  });

  it('손상된 JSON이면 [] 반환', () => {
    store['saju-profiles'] = '{bad json';
    expect(loadProfiles()).toEqual([]);
  });

  it('배열이 아닌 값이면 [] 반환', () => {
    store['saju-profiles'] = '{"key":"value"}';
    expect(loadProfiles()).toEqual([]);
  });
});

describe('saveProfile', () => {
  it('저장 후 loadProfiles에 포함됨', () => {
    saveProfile(INPUT, '甲');
    const profiles = loadProfiles();
    expect(profiles).toHaveLength(1);
    expect(profiles[0].name).toBe('홍길동');
    expect(profiles[0].ilgan).toBe('甲');
    expect(profiles[0].year).toBe(1990);
  });

  it('동일 input 두 번 저장 시 1개만 유지됨 (중복 방지)', () => {
    saveProfile(INPUT, '甲');
    saveProfile(INPUT, '甲');
    expect(loadProfiles()).toHaveLength(1);
  });

  it('이름이 다른 input은 별도 저장됨', () => {
    saveProfile(INPUT, '甲');
    saveProfile({ ...INPUT, name: '김영희' }, '丙');
    expect(loadProfiles()).toHaveLength(2);
  });

  it('이름과 생년월일시가 같아도 성별이 다르면 별도 저장됨', () => {
    saveProfile(INPUT, '甲');
    expect(isProfileSaved({ ...INPUT, gender: 'F' })).toBe(false);
    saveProfile({ ...INPUT, gender: 'F' }, '甲');
    expect(loadProfiles().map((p) => p.gender)).toEqual(['M', 'F']);
  });

  it('저장된 profile에 id와 createdAt이 있음', () => {
    saveProfile(INPUT, '甲');
    const p = loadProfiles()[0];
    expect(typeof p.id).toBe('string');
    expect(p.id.length).toBeGreaterThan(0);
    expect(typeof p.createdAt).toBe('number');
  });

  it('저장된 profile에 gender가 포함됨', () => {
    saveProfile(INPUT, '甲');
    const p = loadProfiles()[0];
    expect(p.gender).toBe('M');
  });

  it('localStorage.setItem이 throw해도 앱이 crash하지 않음', () => {
    const original = localStorage.setItem;
    localStorage.setItem = () => {
      throw new DOMException('QuotaExceededError');
    };
    expect(() => saveProfile(INPUT, '甲')).not.toThrow();
    localStorage.setItem = original;
  });
});

describe('deleteProfile', () => {
  it('id로 프로필 삭제', () => {
    saveProfile(INPUT, '甲');
    const id = loadProfiles()[0].id;
    deleteProfile(id);
    expect(loadProfiles()).toHaveLength(0);
  });

  it('존재하지 않는 id 삭제 시 오류 없음', () => {
    saveProfile(INPUT, '甲');
    deleteProfile('nonexistent-id');
    expect(loadProfiles()).toHaveLength(1);
  });
});

describe('isProfileSaved', () => {
  it('저장된 input → true', () => {
    saveProfile(INPUT, '甲');
    expect(isProfileSaved(INPUT)).toBe(true);
  });

  it('저장 안 된 input → false', () => {
    expect(isProfileSaved(INPUT)).toBe(false);
  });

  it('이름만 다르면 false', () => {
    saveProfile(INPUT, '甲');
    expect(isProfileSaved({ ...INPUT, name: '김영희' })).toBe(false);
  });

  it('연도만 다르면 false', () => {
    saveProfile(INPUT, '甲');
    expect(isProfileSaved({ ...INPUT, year: 1991 })).toBe(false);
  });
});

describe('SSR 환경 (window 없음)', () => {
  let saved: typeof globalThis.window;

  beforeEach(() => {
    saved = globalThis.window;
    // @ts-expect-error: window is read-only in TypeScript but must be deleted to simulate SSR
    delete globalThis.window;
  });

  afterEach(() => {
    globalThis.window = saved;
  });

  it('loadProfiles는 [] 반환', () => {
    expect(loadProfiles()).toEqual([]);
  });

  it('saveProfile은 아무것도 하지 않음', () => {
    expect(() => saveProfile(INPUT, '甲')).not.toThrow();
  });

  it('deleteProfile은 아무것도 하지 않음', () => {
    expect(() => deleteProfile('any-id')).not.toThrow();
  });

  it('isProfileSaved는 false 반환', () => {
    expect(isProfileSaved(INPUT)).toBe(false);
  });
});

describe('parseImportedProfiles', () => {
  it('유효한 데이터에서 프로필 파싱', () => {
    saveProfile(INPUT, '甲');
    const existing = loadProfiles();
    const data = { version: 1, profiles: existing };
    const result = parseImportedProfiles(data);
    expect(result.profiles).toHaveLength(1);
    expect(result.total).toBe(1);
  });

  it('profiles 필드 없으면 에러', () => {
    expect(() => parseImportedProfiles({ version: 1 })).toThrow();
  });

  it('배열이 아닌 profiles → 에러', () => {
    expect(() => parseImportedProfiles({ profiles: 'wrong' })).toThrow();
  });

  it('invalid 프로필은 필터링됨', () => {
    saveProfile(INPUT, '甲');
    const existing = loadProfiles();
    const data = { version: 1, profiles: [{ invalid: true }, ...existing] };
    const result = parseImportedProfiles(data);
    expect(result.total).toBe(2);
    expect(result.profiles).toHaveLength(1);
  });

  it('null 입력 → 에러', () => {
    expect(() => parseImportedProfiles(null)).toThrow();
  });
});

describe('importProfiles', () => {
  it('새 프로필이 기존에 추가됨', async () => {
    saveProfile(INPUT, '甲');
    const existing = loadProfiles();
    const newProfile = { ...existing[0], id: 'new-id-123', name: '새사람' };
    const json = JSON.stringify({ version: 1, profiles: [newProfile] });
    const file = new File([json], 'test.json', { type: 'application/json' });
    const result = await importProfiles(file);
    expect(result.added).toBe(1);
    expect(result.skipped).toBe(0);
    expect(loadProfiles()).toHaveLength(2);
  });

  it('중복 id는 skip됨', async () => {
    saveProfile(INPUT, '甲');
    const existing = loadProfiles();
    const json = JSON.stringify({ version: 1, profiles: existing });
    const file = new File([json], 'test.json', { type: 'application/json' });
    const result = await importProfiles(file);
    expect(result.added).toBe(0);
    expect(result.skipped).toBe(1);
  });

  const importAll = (profiles: Profile[]) =>
    importProfiles(new File([JSON.stringify({ version: 1, profiles })], 'test.json'));
  /** 이 기기에 한 명을 저장하고, 다른 기기에서 내보낸 같은 사람을 돌려준다. */
  const saveAndCopy = (here: Partial<Profile>, there: Partial<Profile>): Profile => {
    saveProfile(INPUT, '甲');
    const [saved] = loadProfiles();
    updateProfile(saved.id, here);
    return { ...saved, ...there };
  };

  it('이미 있는 사람은 비어 있는 메모와 즐겨찾기만 채운다', async () => {
    const copy = saveAndCopy({}, { memo: '3월에 이직', favorite: true, name: '홍길동' });
    expect(await importAll([copy])).toEqual({ added: 0, updated: 1, skipped: 0 });
    expect(loadProfiles()).toEqual([
      expect.objectContaining({ memo: '3월에 이직', favorite: true }),
    ]);
  });

  it('이미 쓴 메모와 켜 둔 즐겨찾기는 그대로 둔다', async () => {
    const copy = saveAndCopy({ memo: '내 메모', favorite: true }, { memo: '다른 메모' });
    expect(await importAll([copy])).toEqual({ added: 0, updated: 0, skipped: 1 });
    expect(loadProfiles()[0]).toMatchObject({ memo: '내 메모', favorite: true });
  });

  it('메모를 지워 빈칸이면 채우고, 가져온 메모가 빈칸이면 바뀐 것으로 세지 않는다', async () => {
    const copy = saveAndCopy({ memo: '' }, { memo: '새 메모' });
    expect((await importAll([copy])).updated).toBe(1);
    expect(loadProfiles()[0].memo).toBe('새 메모');
    expect(await importAll([{ ...copy, memo: '' }])).toEqual({ added: 0, updated: 0, skipped: 1 });
  });

  it('껐던 즐겨찾기나 지운 메모는 채울 것이 없으면 바뀐 것으로 세지 않는다', async () => {
    const copy = saveAndCopy({ memo: '', favorite: false }, {});
    expect(await importAll([copy])).toEqual({ added: 0, updated: 0, skipped: 1 });
  });

  it('두 기기에서 따로 저장한 같은 사람은 하나로 합친다', async () => {
    const copy = saveAndCopy({}, { id: '다른-기기-id', memo: '3월에 이직' });
    expect(await importAll([copy])).toEqual({ added: 0, updated: 1, skipped: 0 });
    expect(loadProfiles()).toHaveLength(1);
    expect(loadProfiles()[0]).toMatchObject({ memo: '3월에 이직' });
    expect(loadProfiles()[0].id).not.toBe('다른-기기-id');
  });

  it('파일 안에 두 번 저장된 사람은 메모를 잃지 않게 둘 다 되살린다', async () => {
    const first: Profile = { ...INPUT, id: 'a', ilgan: '甲', createdAt: 0, memo: '첫 메모' };
    const second = { ...first, id: 'b', memo: '둘째 메모' };
    expect(await importAll([first, second])).toEqual({ added: 2, updated: 0, skipped: 0 });
    expect(loadProfiles().map((p) => p.memo)).toEqual(['첫 메모', '둘째 메모']);
    // 같은 파일을 다시 가져와도 늘지 않는다.
    expect(await importAll([first, second])).toEqual({ added: 0, updated: 0, skipped: 2 });
  });

  describe('파일 안에 두 번 저장된 사람 중 한 명만 이 기기에 있을 때', () => {
    const a: Profile = { ...INPUT, id: 'a', ilgan: '甲', createdAt: 0, memo: '첫 메모' };
    const b: Profile = { ...a, id: 'b', memo: '둘째 메모' };
    const memos = () => Object.fromEntries(loadProfiles().map((p) => [p.id, p.memo]));

    it.each([
      ['a, b', [a, b]],
      ['b, a', [b, a]],
    ])('파일 순서가 %s여도 각자의 메모를 되살린다', async (_, file) => {
      store['saju-profiles'] = JSON.stringify([{ ...a, memo: undefined }]);
      expect(await importAll(file)).toEqual({ added: 1, updated: 1, skipped: 0 });
      expect(memos()).toEqual({ a: '첫 메모', b: '둘째 메모' });
    });

    it('이 기기에서 따로 저장한 사람에게는 한 명만 합치고, 다시 가져와도 늘지 않는다', async () => {
      store['saju-profiles'] = JSON.stringify([{ ...a, id: 'here', memo: undefined }]);
      expect(await importAll([a, b])).toEqual({ added: 1, updated: 1, skipped: 0 });
      expect(memos()).toEqual({ here: '첫 메모', b: '둘째 메모' });
      expect(await importAll([a, b])).toEqual({ added: 0, updated: 0, skipped: 2 });
    });
  });

  it('이 기기에서 이름이나 생일을 고친 사람은 고친 그대로 둔다', async () => {
    const copy = saveAndCopy({ name: '홍길순', day: 16 }, { memo: '메모' });
    await importAll([copy]);
    expect(loadProfiles()).toEqual([
      expect.objectContaining({ name: '홍길순', day: 16, memo: '메모' }),
    ]);
  });

  it('저장하지 못하면 가져왔다고 하지 않는다', async () => {
    const original = localStorage.setItem;
    localStorage.setItem = () => {
      throw new DOMException('QuotaExceededError');
    };
    const profile: Profile = { ...INPUT, id: 'new', ilgan: '甲', createdAt: 0 };
    await expect(importAll([profile])).rejects.toThrow('저장하지 못했어요');
    localStorage.setItem = original;
  });

  it('잘못된 JSON → reject', async () => {
    const file = new File(['{bad json'], 'test.json', { type: 'application/json' });
    await expect(importProfiles(file)).rejects.toThrow();
  });
});

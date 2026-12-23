import {
  emptyBirthForm,
  getMaxDay,
  normalizeBirthForm,
  validateBirthForm,
  type BirthDraft,
} from '../birth-form';

const filled: BirthDraft = { ...emptyBirthForm(), gender: 'F', year: 1991, month: 3, day: 14 };

describe('validateBirthForm', () => {
  it.each<[string, Partial<BirthDraft>, RegExp]>([
    ['성별', { gender: null }, /성별/],
    ['년도', { year: null }, /생년월일/],
    ['월', { month: null }, /생년월일/],
    ['일', { day: null }, /생년월일/],
    ['정확한 시각', { timeMode: 'exact' }, /태어난 시각/],
    ['시간대', { timeMode: 'sijin' }, /시간대/],
  ])('%s을(를) 빠뜨리면 알려준다', (_, patch, message) => {
    const { value, error } = validateBirthForm({ ...filled, ...patch });
    expect(value).toBeUndefined();
    expect(error).toMatch(message);
  });

  it('시간을 모른다고 하면 통과하고, 입력 방식은 저장할 값에 남기지 않는다', () => {
    const { value } = validateBirthForm({ ...filled, timeMode: 'unknown' });
    expect(value).toMatchObject({ gender: 'F', year: 1991, month: 3, day: 14, hour: null });
    expect(value).not.toHaveProperty('timeMode');
  });

  it('0시 0분도 입력한 시각으로 본다', () => {
    expect(
      validateBirthForm({ ...filled, timeMode: 'exact', hour: 0, minute: 0 }).value
    ).toMatchObject({ hour: 0, minute: 0 });
  });
});

describe('입력 중인 날짜', () => {
  it('년도를 모르면 2월 29일까지 허용하고, 정해지면 맞춘다', () => {
    const draft = { ...filled, year: null, month: 2, day: 29 };
    expect(getMaxDay(draft)).toBe(29);
    expect(normalizeBirthForm({ ...draft, year: 1991 }).day).toBe(28);
  });

  it('비어 있는 칸은 비어 있는 채로 둔다', () => {
    expect(normalizeBirthForm(emptyBirthForm())).toMatchObject({
      year: null,
      month: null,
      day: null,
    });
  });
});

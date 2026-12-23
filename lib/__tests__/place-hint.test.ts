import { emptyBirthForm, type BirthDraft } from '../birth-form';
import { getPlaceHint } from '../place-hint';

const hint = (patch: Partial<BirthDraft>) =>
  getPlaceHint({
    ...emptyBirthForm(),
    year: 2025,
    month: 8,
    day: 1,
    hour: 11,
    minute: 11,
    ...patch,
  });

it('국내 어디서 태어나도 시주가 바뀌는 시각이면 알려준다', () => {
  expect(hint({})).toBe(
    '국내에서 태어났다면 시주가 달라져요 (병오 → 을사). 태어난 지역을 골라주세요.'
  );
});

it('일부 지역에서만 바뀌면 그 지역을 예로 든다', () => {
  // 서울은 약 32분, 부산은 약 24분을 뺀다.
  expect(hint({ minute: 28 })).toBe(
    '서울 등 일부 지역에서 태어났다면 시주가 달라져요 (병오 → 을사). 태어난 지역을 골라주세요.'
  );
});

it('자정 직후라 날짜까지 바뀌면 일주도 함께 알려준다', () => {
  expect(hint({ hour: 0, minute: 10 })).toMatch(
    /^국내에서 태어났다면 일주가 달라져요 \(임인 → 신축\)/
  );
});

it.each([
  ['지역에 상관없이 같은 시각', { hour: 12, minute: 0 }],
  ['지역을 이미 고름', { place: '서울' as const }],
  ['시간대만 고름', { minute: null }],
  ['시각을 모름', { hour: null, minute: null }],
  ['날짜를 덜 입력함', { day: null }],
  ['없는 날짜', { month: 2, day: 31 }],
])('%s이면 알려주지 않는다', (_, patch) => {
  expect(hint(patch)).toBeNull();
});

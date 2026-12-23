import { getChartRelations, getGongmang, getTwelveStage } from '../chart-details';
import { indexToPillar } from '../saju-calculator';
import { GAN, JI } from '../saju-data';

const pillar = (ganji: string) =>
  Array.from({ length: 60 }, (_, i) => indexToPillar(i)).find((p) => p.gan + p.ji === ganji)!;
const chart = (year: string, month: string, day: string, hour?: string) => ({
  year: pillar(year),
  month: pillar(month),
  day: pillar(day),
  hour: hour ? pillar(hour) : null,
});
const read = (pillars: ReturnType<typeof chart>) =>
  getChartRelations(pillars).map(({ kind, places }) => `${kind} ${places.join('·')}`);

describe('getTwelveStage', () => {
  // 다른 만세력(천을귀인)의 화면에 나온 값과 비교한다.
  it.each([
    ['壬', '巳', '절'],
    ['壬', '寅', '병'],
    ['壬', '未', '양'],
    ['壬', '亥', '건록'],
    ['壬', '子', '제왕'],
    ['甲', '午', '사'],
    ['甲', '辰', '쇠'],
    ['甲', '子', '목욕'],
    ['甲', '申', '절'],
  ])('양간 %s은 %s에서 %s', (gan, ji, stage) => {
    expect(getTwelveStage(gan, ji)).toBe(stage);
  });

  it.each([
    ['乙', '午'],
    ['丁', '酉'],
    ['己', '酉'],
    ['辛', '子'],
    ['癸', '卯'],
  ])('음간 %s은 %s에서 시작해 거꾸로 돈다', (gan, ji) => {
    expect(getTwelveStage(gan, ji)).toBe('장생');
    expect(getTwelveStage(gan, JI[(JI.indexOf(ji as '子') + 11) % 12])).toBe('목욕');
  });

  it('건록은 일간과 오행이 같은 지지다', () => {
    const geonrok = GAN.map((gan) => JI.find((ji) => getTwelveStage(gan, ji) === '건록')).join('');
    expect(geonrok).toBe('寅卯巳午巳午申酉亥子');
  });
});

it.each([
  ['甲子', '戌亥'],
  ['壬寅', '辰巳'],
  ['乙巳', '寅卯'],
  ['癸亥', '子丑'],
])('%s의 공망은 %s', (ganji, expected) => {
  expect(getGongmang(pillar(ganji)).join('')).toBe(expected);
});

describe('getChartRelations', () => {
  it('천간과 지지의 합충을 자리와 함께 모두 찾는다', () => {
    expect(read(chart('庚午', '己卯', '甲戌', '己巳'))).toEqual([
      '천간충 년간·일간',
      '천간합 월간·일간',
      '천간합 일간·시간',
      '반합 년지·일지',
      '육합 월지·일지',
      '원진 일지·시지',
    ]);
  });

  it('세 글자가 모이면 반합 대신 삼합 하나로 보여준다', () => {
    expect(read(chart('庚申', '戊子', '甲辰', '庚午'))).toEqual([
      '천간충 년간·일간',
      '천간충 일간·시간',
      '삼합 년지·월지·일지',
      '충 월지·시지',
    ]);
  });

  it('두 글자 사이에 관계가 여러 개면 모두 보여준다', () => {
    expect(read(chart('甲寅', '己巳', '丙申'))).toEqual([
      '천간합 년간·월간',
      '형 년지·월지',
      '해 년지·월지',
      '충 년지·일지',
      '형 년지·일지',
      '육합 월지·일지',
      '형 월지·일지',
    ]);
  });

  it('같은 글자가 두 번 있는 것만으로는 반합이 아니다', () => {
    expect(read(chart('甲子', '丙子', '甲子'))).toEqual([]);
  });
});

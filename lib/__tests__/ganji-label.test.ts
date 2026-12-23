import { formatGanji, formatIlgan } from '../ganji-label';
import { GAN } from '../saju-data';

it('일간을 한글로 읽는다', () => {
  expect(GAN.map(formatIlgan)).toEqual([
    '갑목(甲)',
    '을목(乙)',
    '병화(丙)',
    '정화(丁)',
    '무토(戊)',
    '기토(己)',
    '경금(庚)',
    '신금(辛)',
    '임수(壬)',
    '계수(癸)',
  ]);
  expect(formatIlgan('?')).toBe('?');
});

it('간지를 한글로 읽는다', () => {
  expect(formatGanji('丁', '未', '년')).toBe('정미년(丁未)');
});

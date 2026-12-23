import { GAN, GAN_OHAENG, JI, type Ohaeng } from './saju-data';

const GAN_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
const JI_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];

/** 오행을 한자나 한자음 대신 뜻으로 읽은 이름 */
export const OHAENG_NAME: Record<Ohaeng, string> = {
  목: '나무',
  화: '불',
  토: '흙',
  금: '쇠',
  수: '물',
};

/** 천간·지지 한 글자의 한글 음. 모르는 글자는 그대로 돌려준다. */
export function readGanjiChar(char: string): string {
  const gan = GAN.indexOf(char as (typeof GAN)[number]);
  if (gan !== -1) return GAN_KO[gan];
  const ji = JI.indexOf(char as (typeof JI)[number]);
  return ji !== -1 ? JI_KO[ji] : char;
}

/** 癸 → 계수(癸) */
export function formatIlgan(gan: string): string {
  const element = GAN_OHAENG[gan];
  return element ? `${readGanjiChar(gan)}${element}(${gan})` : gan;
}

/** 癸, 未, 일 → 계미일(癸未) */
export function formatGanji(gan: string, ji: string, unit = ''): string {
  return `${readGanjiChar(gan)}${readGanjiChar(ji)}${unit}(${gan}${ji})`;
}

export type Ohaeng = '목' | '화' | '토' | '금' | '수';
export const OHAENG_ORDER: readonly Ohaeng[] = ['목', '화', '토', '금', '수'];

export const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export const JI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

/** 천간의 순서(0~9). 천간이 아니면 -1 */
export const ganIndex = (gan: string): number => (GAN as readonly string[]).indexOf(gan);
/** 지지의 순서(0~11). 지지가 아니면 -1 */
export const jiIndex = (ji: string): number => (JI as readonly string[]).indexOf(ji);

export const GAN_OHAENG: Record<string, Ohaeng> = {
  甲: '목',
  乙: '목',
  丙: '화',
  丁: '화',
  戊: '토',
  己: '토',
  庚: '금',
  辛: '금',
  壬: '수',
  癸: '수',
};

export const JI_OHAENG: Record<string, Ohaeng> = {
  子: '수',
  丑: '토',
  寅: '목',
  卯: '목',
  辰: '토',
  巳: '화',
  午: '화',
  未: '토',
  申: '금',
  酉: '금',
  戌: '토',
  亥: '수',
};

// [여기, (중기)?, 정기] — 중기 없는 지지(子卯午酉)는 길이 2
export const JIJANGGAN: Record<string, string[]> = {
  子: ['壬', '癸'],
  丑: ['癸', '辛', '己'],
  寅: ['戊', '丙', '甲'],
  卯: ['甲', '乙'],
  辰: ['乙', '癸', '戊'],
  巳: ['戊', '庚', '丙'],
  // 午: 자평명리(子平命理) 전통 기준 [丙,丁] 2개. 적천수(滴天髓) 계열은 [丙,己,丁] 3개.
  午: ['丙', '丁'],
  未: ['丁', '乙', '己'],
  申: ['戊', '壬', '庚'],
  酉: ['庚', '辛'],
  戌: ['辛', '丁', '戊'],
  亥: ['戊', '甲', '壬'],
};

// 오호둔법: yearGanIndex % 5 → 인월(寅月) 시작 月干 인덱스
// 甲己→丙(2), 乙庚→戊(4), 丙辛→庚(6), 丁壬→壬(8), 戊癸→甲(0)
export const OHODUN = [2, 4, 6, 8, 0];

// 오자둔법: dayGanIndex % 5 → 자시(子時) 시작 時干 인덱스
// 甲己→甲(0), 乙庚→丙(2), 丙辛→戊(4), 丁壬→庚(6), 戊癸→壬(8)
export const OJADUN = [0, 2, 4, 6, 8];

// 12절기(節) 중국어명 → 月支 인덱스 (JI 배열 기준)
export const JEOLGI_JI: Record<string, number> = {
  小寒: 1,
  立春: 2,
  惊蛰: 3,
  清明: 4,
  立夏: 5,
  芒种: 6,
  小暑: 7,
  立秋: 8,
  白露: 9,
  寒露: 10,
  立冬: 11,
  大雪: 0,
};

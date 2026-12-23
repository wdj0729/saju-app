/** 출생지 경도(동경, 도). 지역 평균 태양시 보정에 쓴다. */
export const BIRTH_PLACES = {
  서울: 126.98,
  인천: 126.71,
  경기: 127.01,
  강원영서: 127.73,
  강원영동: 128.9,
  충북: 127.49,
  세종: 127.29,
  대전: 127.38,
  충남: 126.8,
  전북: 127.15,
  광주: 126.85,
  전남: 126.7,
  대구: 128.6,
  경북: 128.73,
  부산: 129.08,
  울산: 129.31,
  경남: 128.68,
  제주: 126.53,
} as const;

export type BirthPlace = keyof typeof BIRTH_PLACES;

export function isBirthPlace(v: unknown): v is BirthPlace {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(BIRTH_PLACES, v);
}

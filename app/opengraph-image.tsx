import { makeOGImage, OG_SIZE, OG_CONTENT_TYPE } from '@/lib/og-image';

export const alt = '사주팔자 — 쉬운 말로 보는 내 사주';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return makeOGImage('🔮', '쉬운 말로 보는 내 사주');
}

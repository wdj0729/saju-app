import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { getSiteUrl } from '../site-url';

const originalEnv = process.env;

beforeEach(() => {
  process.env = { ...originalEnv };
  delete process.env.NEXT_PUBLIC_SITE_URL;
  delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
});

afterAll(() => {
  process.env = originalEnv;
});

describe('getSiteUrl', () => {
  it('설정한 주소를 우선하고 끝의 /는 뗀다', () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://saju.example/';
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'saju.vercel.app';
    expect(getSiteUrl()).toBe('https://saju.example');
  });

  it('설정이 없거나 비어 있으면 Vercel 프로덕션 도메인을 쓴다', () => {
    process.env.NEXT_PUBLIC_SITE_URL = '';
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'saju.vercel.app';
    expect(getSiteUrl()).toBe('https://saju.vercel.app');
  });
});

it('환경변수가 없어도 사이트맵과 robots.txt에 전체 주소가 들어간다', () => {
  for (const { url } of sitemap()) expect(url).toMatch(/^https?:\/\/[^/]+\//);
  expect(robots().sitemap).toMatch(/^https?:\/\/[^/]+\/sitemap\.xml$/);
});

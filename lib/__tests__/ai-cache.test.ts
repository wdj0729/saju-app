import { makeAiCacheKey, saveAiCache, loadAiCache } from '../ai-cache';
import { setupStorageMock } from './test-utils';

setupStorageMock('localStorage');

describe('makeAiCacheKey', () => {
  it('종류와 구성 요소로 키 생성', () => {
    expect(makeAiCacheKey('monthly', '1990-6-15-x-S-M', 2026, 6)).toBe(
      'saju-ai-cache:v3:monthly:1990-6-15-x-S-M:2026:6'
    );
  });

  it('종류가 다르면 다른 키', () => {
    expect(makeAiCacheKey('saju', 'a')).not.toBe(makeAiCacheKey('daily', 'a'));
  });
});

describe('saveAiCache / loadAiCache', () => {
  const key = 'saju-ai-cache:v3:1990-6-15-x-S';
  const sections = { 성격분석: '용감한', 재물운: '좋음', 건강운: '', 연애운: '', 직업운: '' };

  it('저장 후 불러오기', () => {
    saveAiCache(key, sections);
    expect(loadAiCache(key)).toEqual(sections);
  });

  it('없는 키는 null 반환', () => {
    expect(loadAiCache('saju-ai-cache:v3:missing')).toBeNull();
  });

  it('손상된 JSON은 null 반환', () => {
    localStorage.setItem('saju-ai-cache:v3:bad', '{bad json');
    expect(loadAiCache('saju-ai-cache:v3:bad')).toBeNull();
  });

  it('배열은 null 반환', () => {
    localStorage.setItem('saju-ai-cache:v3:arr', '[]');
    expect(loadAiCache('saju-ai-cache:v3:arr')).toBeNull();
  });

  it('버전 불일치 시 null 반환', () => {
    localStorage.setItem('saju-ai-cache:v3:old', JSON.stringify({ v: 0, sections }));
    expect(loadAiCache('saju-ai-cache:v3:old')).toBeNull();
  });

  it('sections가 배열이면 null 반환', () => {
    localStorage.setItem(
      'saju-ai-cache:v3:arr-sections',
      JSON.stringify({ v: 3, savedAt: Date.now(), sections: [] })
    );
    expect(loadAiCache('saju-ai-cache:v3:arr-sections')).toBeNull();
  });
});

describe('캐시 TTL 만료', () => {
  const key = 'saju-ai-cache:ttl-test';
  const sections = { 성격분석: '용감한', 재물운: '좋음', 건강운: '', 연애운: '', 직업운: '' };

  it('30일 이내 캐시는 반환됨', () => {
    const recent = Date.now() - 1000 * 60 * 60 * 24 * 29; // 29일 전
    localStorage.setItem(key, JSON.stringify({ v: 3, savedAt: recent, sections }));
    expect(loadAiCache(key)).toEqual(sections);
  });

  it('30일 초과 캐시는 null 반환', () => {
    const old = Date.now() - 1000 * 60 * 60 * 24 * 31; // 31일 전
    localStorage.setItem(key, JSON.stringify({ v: 3, savedAt: old, sections }));
    expect(loadAiCache(key)).toBeNull();
  });

  it('savedAt 없으면 null 반환', () => {
    localStorage.setItem(key, JSON.stringify({ v: 3, sections }));
    expect(loadAiCache(key)).toBeNull();
  });
});

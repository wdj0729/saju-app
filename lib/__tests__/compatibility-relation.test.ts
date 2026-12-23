import { buildCompatibilityPrompt } from '../ai-prompts';
import { parsePerson } from '../birth';
import { calcCompatibility } from '../compatibility';

const people = Array.from(
  { length: 24 },
  (_, i) =>
    parsePerson({
      birth: { year: 1970 + i, month: (i % 12) + 1, day: i + 3, hour: 9, isLunar: false },
      gender: i % 2 ? 'M' : 'F',
    })!
);
const pairs = people.flatMap((a) => people.map((b) => [a, b] as const));
const ROMANCE = /끌리|끌어당|끌림|천생연분|짝이|연애|결혼|배우자/;

describe('궁합 관계 선택', () => {
  it('관계를 바꿔도 점수는 같다', () => {
    for (const [a, b] of pairs) {
      const { score } = calcCompatibility(a.saju, b.saju);
      expect(calcCompatibility(a.saju, b.saju, 'friend').score).toBe(score);
      expect(calcCompatibility(a.saju, b.saju, 'coworker').score).toBe(score);
    }
  });

  it.each(['friend', 'coworker'] as const)('%s 풀이에는 연애 표현이 나오지 않는다', (relation) => {
    const grades = new Set<string>();
    for (const [a, b] of pairs) {
      const { grade, gradeLabel, summary, factors } = calcCompatibility(a.saju, b.saju, relation);
      grades.add(grade);
      const text = [gradeLabel, summary, ...factors!.flatMap((f) => [f.label, f.detail])].join(' ');
      expect(text).not.toMatch(ROMANCE);
    }
    expect(grades.size).toBe(4); // 모든 등급을 확인했는지
  });

  it('AI에게 관계를 알리고, 친구와 동료에게는 연애·결혼 항목을 시키지 않는다', () => {
    const [a, b] = people;
    const prompt = (...relation: ['friend' | 'coworker' | 'lover'] | []) =>
      buildCompatibilityPrompt(a, b, ...relation).messages[0].content as string;
    expect(prompt('lover')).toBe(prompt());
    expect(prompt()).toContain('연애·감정, 결혼·생활');
    expect(prompt('friend')).toContain('친구 사이');
    expect(prompt('coworker')).toContain('함께 일하는 동료');
    for (const relation of ['friend', 'coworker'] as const) {
      expect(prompt(relation)).not.toMatch(/연애·감정|결혼·생활/);
    }
  });
});

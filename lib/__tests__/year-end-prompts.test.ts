import { buildChatPrompt, buildDailyPrompt, buildSajuPrompt } from '../ai-prompts';
import { parsePerson } from '../birth';

const person = parsePerson({
  birth: { year: 1991, month: 3, day: 14, hour: 9, isLunar: false },
  gender: 'F',
})!;
const DECEMBER = { year: 2026, month: 12, day: 23 };
const NOVEMBER = { year: 2026, month: 11, day: 23 };

describe('현재 대운', () => {
  const ask = (year: number) =>
    buildSajuPrompt(
      parsePerson({ birth: { year, month: 3, day: 10, hour: 9, isLunar: false }, gender: 'M' })!,
      DECEMBER
    ).messages[0].content;

  it('여든이 넘은 사람에게도 지금 대운을 알려준다', () => {
    expect(ask(1945)).toMatch(/현재 대운: .+ \(81~90세/);
  });

  it('첫 대운 전인 아이에게만 시작 전이라고 한다', () => {
    expect(ask(2026)).toContain('첫 대운이 시작되기 전');
  });
});

describe('연말 프롬프트', () => {
  it('12월에는 다음 해를 중심으로 풀이한다', () => {
    const prompt = buildSajuPrompt(person, DECEMBER).messages[0].content;
    expect(prompt).toContain('2027년의 연주: 丁未');
    expect(prompt).toContain('2027년을 중심으로');
    expect(prompt).not.toContain('2026년의 연주');
  });

  it('11월까지는 올해를 풀이한다', () => {
    const prompt = buildSajuPrompt(person, NOVEMBER).messages[0].content;
    expect(prompt).toContain('2026년의 연주: 丙午');
    expect(prompt).not.toContain('중심으로 쓰세요');
  });

  it('대화는 내년 간지를 알고, 12월에만 다가오는 해를 중심으로 답한다', () => {
    const ask = (today: typeof DECEMBER) =>
      buildChatPrompt(person, today, [{ role: 'user', content: '이직해도 될까요?' }]).system;
    expect(ask(DECEMBER)).toContain('내년(2027년)의 연주: 丁未');
    expect(ask(DECEMBER)).toContain('다가오는 2027년의 흐름을 중심으로');
    expect(ask(NOVEMBER)).not.toContain('다가오는');
  });

  it('입춘 전에는 지난해 간지와 함께 올해 간지도 알려준다', () => {
    const ask = (month: number, day: number) =>
      buildChatPrompt(person, { year: 2027, month, day }, [
        { role: 'user', content: '이직해도 될까요?' },
      ]).system;
    expect(ask(1, 10)).toContain('입춘부터 시작되는 2027년의 연주: 丁未');
    expect(ask(1, 10)).toContain('내년(2028년)의 연주: 戊申');
    expect(ask(2, 10)).toContain('올해의 연주: 丁未');
    expect(ask(2, 10)).not.toContain('입춘부터 시작되는');

    const daily = buildDailyPrompt(person, { year: 2027, month: 1, day: 10 });
    expect(daily.messages[0].content).toContain('입춘부터 시작되는 2027년의 연주: 丁未');
  });
});

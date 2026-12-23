import { parseChatMessages } from '../chat';

const question = { role: 'user', content: '질문' };

describe('parseChatMessages', () => {
  it('지난 답변이 길면 거절하지 않고 앞부분만 남긴다', () => {
    const answer = { role: 'assistant', content: '가'.repeat(5000) };
    const result = parseChatMessages([question, answer, question]);
    expect(result).toHaveLength(3);
    expect(result![1].content).toBe('가'.repeat(4000));
  });

  it('자르는 위치에 이모지가 걸리면 반쪽 글자를 남기지 않는다', () => {
    const answer = { role: 'assistant', content: '가'.repeat(3999) + '🔮끝' };
    expect(parseChatMessages([question, answer, question])![1].content).toBe('가'.repeat(3999));
  });

  it('질문은 300자를 넘으면 거절한다', () => {
    expect(parseChatMessages([{ role: 'user', content: '가'.repeat(301) }])).toBeNull();
  });
});

import { parseChatMessages, splitFollowUps } from '../chat';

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

describe('splitFollowUps', () => {
  it('답변과 다음 질문을 나누고 번호나 목록 기호를 뗀다', () => {
    expect(
      splitFollowUps('좋은 시기예요.\n\n[다음 질문]\n1. 언제 옮기면 좋아요?\n- 어떤 일이 맞아요?\n')
    ).toEqual({
      answer: '좋은 시기예요.',
      followUps: ['언제 옮기면 좋아요?', '어떤 일이 맞아요?'],
    });
  });

  it('다음 질문이 없는 예전 답변은 그대로 둔다', () => {
    expect(splitFollowUps('좋은 시기예요.')).toEqual({ answer: '좋은 시기예요.', followUps: [] });
  });

  it.each(['[', '[다음', '[다음 질문', '[다음 질문]'])(
    '받는 도중 구분 표시(%s)가 잘려 와도 화면에 드러내지 않는다',
    (partial) => {
      expect(splitFollowUps(`좋은 시기예요.\n\n${partial}`).answer).toBe('좋은 시기예요.');
    }
  );

  it('세 개까지만 쓰고, 보낼 수 없을 만큼 긴 질문은 뺀다', () => {
    const { followUps } = splitFollowUps(
      `답\n[다음 질문]\n${'가'.repeat(301)}\n하나?\n둘?\n셋?\n넷?`
    );
    expect(followUps).toEqual(['하나?', '둘?', '셋?']);
  });
});

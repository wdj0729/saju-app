/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { TextDecoder, TextEncoder } from 'node:util';
import SajuChat from '@/components/SajuChat';
import { makeBirthKey } from '@/lib/birth';
import { saveChat } from '@/lib/chat-storage';

Object.assign(globalThis, { TextDecoder, TextEncoder });

const birth = { year: 1990, month: 3, day: 10, hour: 9, isLunar: false };
const fetchMock = jest.fn();

function answerWith(text: string) {
  const chunks = [new TextEncoder().encode(text)];
  fetchMock.mockResolvedValue({
    ok: true,
    body: {
      getReader: () => ({
        read: async () =>
          chunks.length > 0 ? { done: false, value: chunks.shift() } : { done: true },
        cancel: async () => {},
      }),
    },
  });
}

beforeEach(() => {
  localStorage.clear();
  fetchMock.mockReset();
  globalThis.fetch = fetchMock;
});

it('마지막 답변의 다음 질문만 버튼으로 보여주고, 누르면 그 질문을 보낸다', async () => {
  saveChat(makeBirthKey(birth, 'F'), [
    { role: 'user', content: '이직해도 될까요?' },
    { role: 'assistant', content: '좋은 시기예요.\n\n[다음 질문]\n지난 추천 질문?' },
    { role: 'user', content: '언제가 좋아요?' },
    { role: 'assistant', content: '봄이 좋아요.\n\n[다음 질문]\n어떤 일이 맞아요?' },
  ]);
  answerWith('기획 일이 맞아요.\n\n[다음 질문]\n면접은 어떻게 준비해요?');
  render(<SajuChat birth={birth} gender="F" />);

  expect(screen.getByText('봄이 좋아요.')).toBeInTheDocument();
  expect(screen.queryByText(/다음 질문\]/)).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: '지난 추천 질문?' })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: '어떤 일이 맞아요?' }));
  expect(
    await screen.findByRole('button', { name: '면접은 어떻게 준비해요?' })
  ).toBeInTheDocument();
  expect(screen.getByText('기획 일이 맞아요.')).toBeInTheDocument();
  const body = JSON.parse(fetchMock.mock.calls[0][1].body);
  expect(body.messages.at(-1)).toEqual({ role: 'user', content: '어떤 일이 맞아요?' });
});

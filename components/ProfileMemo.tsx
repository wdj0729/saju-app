'use client';

import { useState } from 'react';

const MAX_LENGTH = 500;

interface ProfileMemoProps {
  name: string;
  memo: string;
  /** 저장하지 못하면 false */
  onSave: (memo: string) => boolean;
}

export default function ProfileMemo({ name, memo, onSave }: ProfileMemoProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);

  function handleSave() {
    const isSaved = onSave((draft ?? '').trim());
    setHasError(!isSaved);
    if (isSaved) setDraft(null);
  }

  if (draft === null) {
    return (
      <div className="border-t border-border px-3 py-1 flex items-start gap-2">
        <p className="flex-1 min-w-0 py-3 text-xs text-muted leading-relaxed whitespace-pre-wrap break-words">
          {memo || '기억할 일을 적어 두세요. 이 기기에만 저장돼요.'}
        </p>
        <button
          type="button"
          onClick={() => setDraft(memo)}
          className="shrink-0 min-h-11 px-2 text-xs text-primary"
        >
          {memo ? '메모 고치기' : '메모 쓰기'}
        </button>
      </div>
    );
  }

  return (
    <div className="border-t border-border px-3 py-3 flex flex-col gap-2">
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        maxLength={MAX_LENGTH}
        rows={3}
        aria-label={`${name} 메모`}
        placeholder="예: 3월에 이직, 5월에 결혼"
        className="w-full bg-card rounded-xl px-3 py-2 text-base text-primary placeholder:text-muted leading-relaxed outline-none focus:ring-1 focus:ring-[#667eea]"
      />
      {hasError && (
        <p role="alert" className="text-xs text-hwa">
          메모를 저장하지 못했어요. 브라우저의 저장 공간을 확인해주세요.
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setDraft(null);
            setHasError(false);
          }}
          className="flex-1 min-h-11 rounded-xl text-sm text-muted bg-card"
        >
          취소
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="flex-1 min-h-11 rounded-xl text-sm font-semibold bg-primary-gradient text-white"
        >
          메모 저장
        </button>
      </div>
    </div>
  );
}

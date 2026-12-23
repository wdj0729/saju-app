'use client';

import type { ReactNode } from 'react';

const SHORTCUTS = [
  { id: 'result-chart', label: '만세력' },
  { id: 'result-ai', label: 'AI 풀이' },
  { id: 'result-luck', label: '대운' },
] as const;

type ShortcutLabel = (typeof SHORTCUTS)[number]['label'];

/** 바로가기로 옮겨 갈 수 있는 구역 */
export function ShortcutSection({
  label,
  children,
}: {
  label: ShortcutLabel;
  children: ReactNode;
}) {
  return (
    <section
      id={SHORTCUTS.find((s) => s.label === label)!.id}
      aria-label={label}
      tabIndex={-1}
      className="scroll-mt-16 outline-none"
    >
      {children}
    </section>
  );
}

/** 긴 결과 화면에서 원하는 구역으로 바로 옮겨 가는 메뉴 */
export default function ResultShortcuts() {
  // 주소에 #을 붙이면 뒤로 가기를 여러 번 눌러야 하므로 버튼으로 옮긴다.
  function jump(id: string) {
    const section = document.getElementById(id);
    section?.focus({ preventScroll: true });
    section?.scrollIntoView();
  }

  return (
    <nav
      aria-label="결과 바로가기"
      className="sticky top-0 z-10 flex gap-2 px-4 py-1.5 bg-base border-b border-border"
    >
      {SHORTCUTS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          onClick={() => jump(id)}
          className="flex-1 min-h-10 rounded-full bg-card text-xs font-medium text-muted hover:bg-card-hover hover:text-primary transition-colors"
        >
          {label}
        </button>
      ))}
    </nav>
  );
}

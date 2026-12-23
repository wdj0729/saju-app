'use client';

import { useState, type ReactNode } from 'react';

interface DisclosureProps {
  label: ReactNode;
  children: ReactNode;
}

/** 제목을 누르면 내용이 펼쳐지는 영역 */
export default function Disclosure({ label, children }: DisclosureProps) {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full min-h-11 flex items-center justify-between gap-3 text-left text-xs text-muted hover:text-primary transition-colors"
      >
        <span>{label}</span>
        <span className="shrink-0" aria-hidden="true">
          {expanded ? '∧' : '∨'}
        </span>
      </button>
      {expanded && <div className="flex flex-col gap-2.5 pt-1 pb-2">{children}</div>}
    </>
  );
}

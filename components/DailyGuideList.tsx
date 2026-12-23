import type { DailyGuide } from '@/lib/daily-guide';

/** 오늘 할 일과 피할 일. 버튼 안에서도 쓰므로 span으로만 만든다. */
export default function DailyGuideList({ guide }: { guide: DailyGuide }) {
  const rows = [
    { icon: '👍', label: '할 일', items: guide.todo, color: 'text-mok' },
    { icon: '✋', label: '피할 일', items: guide.avoid, color: 'text-hwa' },
  ];
  return (
    <span className="flex flex-col gap-1.5 mt-3">
      {rows.map(({ icon, label, items, color }) => (
        <span key={label} className="flex items-start gap-2 text-sm leading-relaxed">
          <span className={`w-20 shrink-0 text-xs font-semibold leading-6 ${color}`}>
            <span aria-hidden="true">{icon}</span> {label}
          </span>
          <span className="text-primary">{items.join(', ')}</span>
        </span>
      ))}
    </span>
  );
}

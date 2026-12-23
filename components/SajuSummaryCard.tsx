import type { SajuSummary } from '@/lib/saju-summary';

// 아래 카드(일주 → 기운의 균형 → 대운)와 같은 순서
const ROWS = [
  { key: 'me', icon: '🌱', label: '타고난 나' },
  { key: 'help', icon: '🍀', label: '도움이 되는 것' },
  { key: 'now', icon: '🌊', label: '지금은' },
] as const;

export default function SajuSummaryCard({ summary }: { summary: SajuSummary }) {
  return (
    <section
      aria-label="세 줄 요약"
      className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3"
    >
      {ROWS.map(({ key, icon, label }) => (
        <div key={key} className="flex items-start gap-3">
          <span className="text-lg leading-6" aria-hidden="true">
            {icon}
          </span>
          <div className="min-w-0">
            <p className="text-xs text-muted mb-0.5">{label}</p>
            <p className="text-sm text-primary leading-relaxed">{summary[key]}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

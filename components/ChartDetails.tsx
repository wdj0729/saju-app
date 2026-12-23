import type { ReactNode } from 'react';
import {
  getChartRelations,
  getGongmang,
  getTwelveStage,
  RELATION_MEANING,
  STAGE_MEANING,
} from '@/lib/chart-details';
import { OHAENG_TEXT } from '@/lib/constants';
import { readGanjiChar } from '@/lib/ganji-label';
import type { Pillar } from '@/lib/saju-calculator';
import { GAN_OHAENG, JIJANGGAN } from '@/lib/saju-data';
import { getGanSipsin } from '@/lib/sipsin';

const withReading = (char: string) => `${readGanjiChar(char)}(${char})`;

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h3 className="text-sm font-semibold text-primary">{title}</h3>
      <p className="text-xs text-muted leading-relaxed mt-0.5 mb-2">{description}</p>
      {children}
    </section>
  );
}

function Meanings({ items }: { items: { term: string; meaning: string }[] }) {
  return (
    <dl className="mt-2 flex flex-col gap-1 text-xs leading-relaxed">
      {items.map(({ term, meaning }) => (
        <div key={term}>
          <dt className="inline font-semibold text-primary">{term}</dt>{' '}
          <dd className="inline text-muted">{meaning}</dd>
        </div>
      ))}
    </dl>
  );
}

interface ChartDetailsProps {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  hour: Pillar | null;
}

/** 명리학을 아는 사람이 찾는 정보. 처음 보는 사람도 읽을 수 있게 뜻을 함께 적는다. */
export default function ChartDetails({ year, month, day, hour }: ChartDetailsProps) {
  // 위의 만세력 표와 같은 순서로 놓아 세로로 이어 읽을 수 있게 한다.
  const columns = [
    { label: '시', pillar: hour },
    { label: '일', pillar: day },
    { label: '월', pillar: month },
    { label: '년', pillar: year },
  ];
  const known = columns.flatMap(({ label, pillar }) => (pillar ? [{ label, pillar }] : []));
  const stages = [...new Set(known.map(({ pillar }) => getTwelveStage(day.gan, pillar.ji)))];
  const relations = getChartRelations({ year, month, day, hour });
  const relationKinds = [...new Set(relations.map((r) => r.kind))];
  const gongmang = getGongmang(day);
  const emptyPlaces = known.filter(({ pillar }) => gongmang.includes(pillar.ji));

  function renderRow(title: string, renderCell: (pillar: Pillar) => ReactNode) {
    return (
      <ul aria-label={title} className="grid grid-cols-4 gap-1.5">
        {columns.map(({ label, pillar }) => (
          <li key={label} className="rounded-lg bg-card-hover px-1 py-2 text-center text-xs">
            <span className="block text-[11px] text-muted mb-1">{label}</span>
            {pillar ? renderCell(pillar) : <span className="text-muted">모름</span>}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="bg-card rounded-2xl px-3 py-4 flex flex-col gap-6">
      <Section
        title="지장간"
        description="아랫글자 속에 숨어 있는 윗글자예요. 속마음과 잠재력을 봐요."
      >
        {renderRow('지장간', (pillar) =>
          JIJANGGAN[pillar.ji].map((gan) => (
            <span key={gan} className="block whitespace-nowrap leading-relaxed text-primary">
              <span className={`font-bold ${OHAENG_TEXT[GAN_OHAENG[gan]]}`}>{gan}</span>
              {readGanjiChar(gan)} <span className="text-muted">{getGanSipsin(day.gan, gan)}</span>
            </span>
          ))
        )}
        {known.some(({ pillar }) => pillar.ji === '午') && (
          <p className="text-xs text-muted leading-relaxed mt-2">
            오(午)의 지장간은 기(己)를 넣어 셋으로 보는 만세력도 있어요.
          </p>
        )}
      </Section>

      <Section
        title="12운성"
        description={`나(${readGanjiChar(day.gan)})의 기운이 그 자리에서 자라는지 쉬는지를 사람의 일생에 빗댄 거예요.`}
      >
        {renderRow('12운성', (pillar) => (
          <span className="text-sm text-primary">{getTwelveStage(day.gan, pillar.ji)}</span>
        ))}
        <Meanings items={stages.map((s) => ({ term: s, meaning: STAGE_MEANING[s] }))} />
      </Section>

      <Section title="합·충" description="내 사주 안의 글자끼리 서로 돕거나 부딪치는 관계예요.">
        {relations.length === 0 ? (
          <p className="text-xs text-primary">서로 돕거나 부딪치는 글자가 없어요.</p>
        ) : (
          <>
            <ul aria-label="합·충" className="flex flex-col gap-1.5">
              {relations.map(({ kind, places, chars }) => (
                <li
                  key={kind + places.join('')}
                  className="flex gap-2 rounded-lg bg-card-hover px-3 py-2 text-xs"
                >
                  <span className="shrink-0 w-11 font-semibold text-primary">{kind}</span>
                  <span className="text-muted">
                    {places.map((place, i) => `${place} ${withReading(chars[i])}`).join(' · ')}
                  </span>
                </li>
              ))}
            </ul>
            <Meanings
              items={relationKinds.map((k) => ({ term: k, meaning: RELATION_MEANING[k] }))}
            />
          </>
        )}
      </Section>

      <Section
        title="공망"
        description="태어난 날을 기준으로 비어 있다고 보는 글자예요. 그 자리의 힘이 약해지거나 늦게 채워진다고 풀이해요."
      >
        <p className="text-xs text-primary leading-relaxed">
          {gongmang.map(withReading).join('·')} ·{' '}
          {emptyPlaces.length === 0
            ? '내 사주에는 없어요.'
            : `내 사주에서는 ${emptyPlaces.map(({ label }) => `${label}지`).join(', ')}에 있어요.`}
        </p>
      </Section>
    </div>
  );
}

'use client';

import { useState, type ReactNode } from 'react';
import type { Pillar } from '@/lib/saju-calculator';
import type { Ohaeng } from '@/lib/saju-data';
import { OHAENG_BAR } from '@/lib/constants';
import { loadDetailsOpen, saveDetailsOpen } from '@/lib/chart-view';
import { OHAENG_NAME, formatIlgan, readGanjiChar } from '@/lib/ganji-label';
import { getGanSipsin, getJiSipsin, SIPSIN_MEANING } from '@/lib/sipsin';
import ChartDetails from './ChartDetails';

interface SajuGridProps {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  hour: Pillar | null;
  /** 글자 바로 아래에 보여줄 설명 */
  caption?: ReactNode;
}

/** 오행 색으로 채운 한 글자. 글자는 화면 바탕색으로 써서 두 화면에서 모두 또렷하다. */
function Character({ char, element }: { char: string; element: Ohaeng }) {
  return (
    <div
      className={`w-full flex flex-col items-center gap-1 rounded-xl py-2.5 text-[color:var(--color-base)] ${OHAENG_BAR[element]}`}
    >
      <span className="font-serif text-4xl font-bold leading-none">{char}</span>
      <span className="text-xs font-medium">
        {readGanjiChar(char)}·{OHAENG_NAME[element]}
      </span>
    </div>
  );
}

/** 태어난 시를 모를 때 글자 자리를 비워 두는 칸. Character와 높이가 같다. */
function EmptyCharacter() {
  return (
    <div
      aria-hidden="true"
      className="w-full flex flex-col items-center gap-1 rounded-xl py-2.5 bg-card text-muted outline-dashed outline-1 -outline-offset-1 outline-border"
    >
      <span className="font-serif text-4xl font-bold leading-none opacity-60">?</span>
      <span className="text-xs">&nbsp;</span>
    </div>
  );
}

export default function SajuGrid({ year, month, day, hour, caption }: SajuGridProps) {
  const [showGlossary, setShowGlossary] = useState(false);
  const [showDetails, setShowDetails] = useState(loadDetailsOpen);
  const data = [
    { label: '시', pillar: hour },
    { label: '일', pillar: day },
    { label: '월', pillar: month },
    { label: '년', pillar: year },
  ] as const;

  const sipsins = [
    ...new Set(
      data.flatMap(({ label, pillar }) =>
        pillar
          ? [
              ...(label === '일' ? [] : [getGanSipsin(day.gan, pillar.gan)]),
              getJiSipsin(day.gan, pillar.ji),
            ]
          : []
      )
    ),
  ];

  return (
    <div className="flex flex-col gap-1">
      <div className="grid grid-cols-4 gap-2 w-full">
        {data.map(({ label, pillar }) => (
          <div key={label} className="flex flex-col items-center gap-1">
            <span className="text-xs text-muted">{label}</span>
            {pillar ? (
              <>
                <span
                  className={`text-xs ${label === '일' ? 'font-bold text-accent' : 'text-primary'}`}
                >
                  {label === '일' ? '나' : getGanSipsin(day.gan, pillar.gan)}
                </span>
                <Character char={pillar.gan} element={pillar.ganElement} />
                <Character char={pillar.ji} element={pillar.jiElement} />
                <span className="text-xs text-primary">{getJiSipsin(day.gan, pillar.ji)}</span>
              </>
            ) : (
              <>
                <span className="text-xs text-muted">모름</span>
                <EmptyCharacter />
                <EmptyCharacter />
                <span className="text-xs">&nbsp;</span>
              </>
            )}
          </div>
        ))}
      </div>

      {caption && <div className="mt-2 flex flex-col gap-1.5">{caption}</div>}

      <div className="flex justify-center gap-2">
        <button
          type="button"
          onClick={() => setShowGlossary((prev) => !prev)}
          aria-expanded={showGlossary}
          className="min-h-11 px-3 text-xs text-muted hover:text-primary transition-colors"
        >
          글자 뜻 보기 <span aria-hidden="true">{showGlossary ? '∧' : '∨'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            saveDetailsOpen(!showDetails);
            setShowDetails(!showDetails);
          }}
          aria-expanded={showDetails}
          className="min-h-11 px-3 text-xs text-muted hover:text-primary transition-colors"
        >
          자세히 보기 <span aria-hidden="true">{showDetails ? '∧' : '∨'}</span>
        </button>
      </div>

      {showGlossary && (
        <dl className="bg-card rounded-2xl p-4 flex flex-col gap-2.5 text-sm leading-relaxed">
          <div>
            <dt className="font-semibold text-primary">나 · {formatIlgan(day.gan)}</dt>
            <dd className="text-muted">
              태어난 날의 윗글자로, 나 자신을 뜻해요. {OHAENG_NAME[day.ganElement]}의 기운을
              타고났고, 나머지 글자는 모두 이 글자와의 관계로 풀이해요.
            </dd>
          </div>
          {sipsins.map((sipsin) => (
            <div key={sipsin}>
              <dt className="font-semibold text-primary">{sipsin}</dt>
              <dd className="text-muted">{SIPSIN_MEANING[sipsin]}</dd>
            </div>
          ))}
        </dl>
      )}

      {showDetails && <ChartDetails year={year} month={month} day={day} hour={hour} />}
    </div>
  );
}

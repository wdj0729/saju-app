'use client';

import { memo, useState } from 'react';
import type { Pillar } from '@/lib/saju-calculator';
import type { Ohaeng } from '@/lib/saju-data';
import { OHAENG_TEXT } from '@/lib/constants';
import { OHAENG_NAME, formatIlgan, readGanjiChar } from '@/lib/ganji-label';
import { getGanSipsin, getJiSipsin, SIPSIN_MEANING } from '@/lib/sipsin';
import ChartDetails from './ChartDetails';

interface SajuGridProps {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  hour: Pillar | null;
}

const OHAENG_BG: Record<Ohaeng, string> = {
  목: 'bg-mok/10',
  화: 'bg-hwa/10',
  토: 'bg-to/10',
  금: 'bg-geum/10',
  수: 'bg-su/10',
};

function Character({ char, element }: { char: string; element: Ohaeng }) {
  return (
    <>
      <span className={`font-serif text-3xl font-bold leading-none ${OHAENG_TEXT[element]}`}>
        {char}
      </span>
      <span className="text-xs text-primary mt-1">
        {readGanjiChar(char)}·{OHAENG_NAME[element]}
      </span>
    </>
  );
}

function SajuGrid({ year, month, day, hour }: SajuGridProps) {
  const [showGlossary, setShowGlossary] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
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
          <div
            key={label}
            className={`flex flex-col items-center rounded-xl px-1 py-3 ${
              pillar ? OHAENG_BG[pillar.jiElement] : 'bg-card'
            }`}
          >
            <span className="text-xs text-muted mb-2">{label}</span>
            {pillar ? (
              <>
                <span className="text-xs text-muted mb-1">
                  {label === '일' ? '나' : getGanSipsin(day.gan, pillar.gan)}
                </span>
                <Character char={pillar.gan} element={pillar.ganElement} />
                <span className="h-2" />
                <Character char={pillar.ji} element={pillar.jiElement} />
                <span className="text-xs text-muted mt-1">{getJiSipsin(day.gan, pillar.ji)}</span>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-muted leading-none">?</span>
                <span className="text-xs text-muted mt-2">모름</span>
              </div>
            )}
          </div>
        ))}
      </div>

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
          onClick={() => setShowDetails((prev) => !prev)}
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

export default memo(SajuGrid);

import { getBirthParts } from '@/lib/birth-label';
import type { CompatibilityPerson } from '@/lib/compatibility';
import { OHAENG_BAR } from '@/lib/constants';
import { readGanjiChar } from '@/lib/ganji-label';
import type { Ohaeng } from '@/lib/saju-data';

function Character({ char, element }: { char: string; element: Ohaeng }) {
  return (
    <div
      className={`flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[color:var(--color-base)] ${OHAENG_BAR[element]}`}
    >
      <span className="font-serif text-xl font-bold leading-none">{char}</span>
      <span className="text-[11px] font-medium leading-tight">{readGanjiChar(char)}</span>
    </div>
  );
}

function PersonChart({ name, person }: { name: string; person: CompatibilityPerson }) {
  const { year, month, day, hour, solar } = person.result;
  const known = [...(hour ? [hour] : []), day, month, year];
  const birth = person.input && getBirthParts({ ...person.input, gender: person.gender }, solar);
  return (
    <div role="group" aria-label={`${name}의 사주`} className="min-w-0">
      <p className="text-sm font-semibold text-primary text-center truncate mb-2">{name}</p>
      <div className="grid grid-cols-4 gap-1">
        {['시', '일', '월', '년'].map((label) => (
          <span
            key={label}
            className={`text-[11px] text-center ${label === '일' ? 'font-bold text-accent' : 'text-muted'}`}
          >
            {label}
          </span>
        ))}
        {!hour && (
          <div className="row-span-2 flex flex-col items-center justify-center rounded-lg bg-card-hover text-muted">
            <span className="text-xl font-bold leading-none">?</span>
            <span className="text-[11px] mt-1">모름</span>
          </div>
        )}
        {known.map((pillar, i) => (
          <Character key={`gan-${i}`} char={pillar.gan} element={pillar.ganElement} />
        ))}
        {known.map((pillar, i) => (
          <Character key={`ji-${i}`} char={pillar.ji} element={pillar.jiElement} />
        ))}
      </div>
      {/* 업데이트 전에 저장된 결과에는 생년월일시가 없다. */}
      {birth && (
        <p className="text-xs text-muted text-center leading-relaxed break-keep mt-2">
          <span className="block">{birth[0]}</span>
          {/* 좁은 칸에서 '만 36세'가 두 줄로 나뉘지 않게 한다. */}
          {birth
            .slice(1)
            .map((part) => part.replaceAll(' ', '\u00a0'))
            .join(' · ')}
        </p>
      )}
    </div>
  );
}

interface CompatChartsProps {
  nameA: string;
  nameB: string;
  personA: CompatibilityPerson;
  personB: CompatibilityPerson;
}

/** 두 사람의 여덟 글자를 나란히 보여준다. */
export default function CompatCharts({ nameA, nameB, personA, personB }: CompatChartsProps) {
  return (
    <section
      aria-label="두 사람의 사주"
      className="bg-card rounded-2xl p-4 grid grid-cols-2 gap-4 items-start"
    >
      <PersonChart name={nameA} person={personA} />
      <PersonChart name={nameB} person={personB} />
    </section>
  );
}

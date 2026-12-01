import Link from 'next/link';
import { divisionOf } from '@/league/league';
import { Movement, movement } from '@/league/movement';
import { Season } from '@/league/seasons';
import { standings, StandingRow } from '@/league/standings';
import DivisionGrid from './DivisionGrid';
import { difColor, signed } from './format';
import MonthSelect from './MonthSelect';
import {
  homeHref,
  matchesHref,
  monthLabel,
  monthOptions,
  playerHref,
  Selection
} from './navigation';

type Props = { seasons: Season[]; selection: Selection; player?: string };

export default function RankingCard({ seasons, selection, player }: Props) {
  const { season, month, division } = selection;
  const params = { t: season.id, mes: month.month, div: division.division };
  const rows = standings(division).map((row, index) => ({
    ...row,
    movement: movement(month, division, index + 1)
  }));

  return (
    <section className="overflow-hidden rounded-2xl bg-white shadow-md">
      <div className="p-4 pb-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">
            <span aria-hidden="true">🏆 </span>Ranking
          </h2>
          <MonthSelect
            groups={monthOptions(seasons, selection)}
            selected={homeHref(params)}
          />
        </div>
        <DivisionGrid
          divisions={month.monthData.map(({ division }) => ({
            division,
            href: homeHref({ ...params, div: division })
          }))}
          selected={division.division}
          highlight={player ? divisionOf(month, player)?.division : undefined}
        />
      </div>
      <RankingTable
        caption={`Ranking División ${division.division} · ${monthLabel(season.id, month.month)}`}
        rows={rows}
        player={player}
      />
      <div className="flex items-center justify-between gap-3 border-t border-gray-100 px-4">
        {rows.some((row) => row.movement) && <Legend />}
        <Link
          href={matchesHref(params)}
          className="ml-auto inline-flex min-h-11 items-center text-sm text-blue-600 hover:underline"
        >
          Ver partidos <span aria-hidden="true">&nbsp;→</span>
        </Link>
      </div>
    </section>
  );
}

function RankingTable({
  caption,
  rows,
  player
}: {
  caption: string;
  rows: (StandingRow & { movement?: Movement })[];
  player?: string;
}) {
  return (
    <table className="w-full table-fixed text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead className="bg-gray-50 text-[11px] text-gray-500 uppercase">
        <tr>
          <th scope="col" className="w-12 py-2 pl-3 text-left font-medium">
            Pos
          </th>
          <th scope="col" className="text-left font-medium">
            Jugador
          </th>
          <ColumnHeader title="Puntos" className="w-10">
            Pts
          </ColumnHeader>
          <ColumnHeader title="Partidos jugados" className="w-9">
            PJ
          </ColumnHeader>
          <ColumnHeader title="Ganados-perdidos" className="w-11">
            G-P
          </ColumnHeader>
          <ColumnHeader title="Diferencia de juegos" className="w-12 pr-3">
            Dif
          </ColumnHeader>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100">
        {rows.map((row, index) => {
          const you = row.name === player;
          return (
            <tr key={row.name} className={zoneColor(row.movement)}>
              <td
                className={`pl-3 whitespace-nowrap text-gray-700 tabular-nums ${
                  you ? 'shadow-[inset_4px_0_0_var(--color-blue-600)]' : ''
                }`}
              >
                {index + 1}
                {row.movement && <MovementMark movement={row.movement} />}
              </td>
              <th
                scope="row"
                className={`text-left ${you ? 'font-bold' : 'font-normal'}`}
              >
                <Link
                  href={playerHref(row.name)}
                  className="block py-3 pr-2 break-words hover:underline"
                >
                  {row.name}
                </Link>
                {you && <span className="sr-only"> (tú)</span>}
              </th>
              <td className="text-center font-bold tabular-nums">{row.pts}</td>
              <td className="text-center text-gray-600 tabular-nums">
                {row.pj}
              </td>
              <td className="text-center text-gray-600 tabular-nums">
                {row.pg}-{row.pp}
              </td>
              <td
                className={`pr-3 text-center tabular-nums ${difColor(row.dif)}`}
              >
                {signed(row.dif)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const zoneColor = (movement?: Movement) =>
  movement === 'up' ? 'bg-green-50' : movement === 'down' ? 'bg-red-50' : '';

const MOVEMENTS = {
  up: { arrow: '↑', label: 'sube', color: 'text-green-700' },
  down: { arrow: '↓', label: 'baja', color: 'text-red-700' }
};

function MovementMark({ movement }: { movement: Movement }) {
  const { arrow, label, color } = MOVEMENTS[movement];
  return (
    <span className={`ml-1 font-bold ${color}`}>
      <span aria-hidden="true">{arrow}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

function Legend() {
  return (
    <p aria-hidden="true" className="text-xs text-gray-600">
      <span className={`font-bold ${MOVEMENTS.up.color}`}>↑</span> sube ·{' '}
      <span className={`font-bold ${MOVEMENTS.down.color}`}>↓</span> baja
    </p>
  );
}

function ColumnHeader({
  title,
  className,
  children
}: {
  title: string;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <th scope="col" className={`font-medium ${className}`}>
      <abbr title={title} className="no-underline">
        {children}
      </abbr>
    </th>
  );
}

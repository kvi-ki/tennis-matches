import Link from 'next/link';
import {
  HeadToHead,
  PlayerMatch,
  PlayerStats,
  PlayerSummary,
  StatsScope,
  TrajectoryRow
} from '@/league/playerStats';
import { Season } from '@/league/seasons';
import { User } from '@/league/types';
import Card from './Card';
import DivisionChart from './DivisionChart';
import { difColor, signed } from './format';
import FormCard from './FormCard';
import MatchActions from './MatchActions';
import { Score } from './MatchGroupCard';
import MatchReview from './MatchReview';
import { scoreFor } from './matchView';
import MonthlyResultsChart from './MonthlyResultsChart';
import { monthLabel, playerHref } from './navigation';
import PageHeader from './PageHeader';
import { ResultActionsProps, resultActions } from './resultFormModel';

type Props = {
  name: string;
  scope: StatsScope;
  stats: PlayerStats;
  seasons: Season[];
  user?: User;
};

export default function PlayerView({
  name,
  scope,
  stats,
  seasons,
  user
}: Props) {
  const { latest } = stats;

  return (
    <>
      <PageHeader>
        <Link
          href="/"
          className="-ml-2 inline-flex min-h-11 items-center px-2 text-gray-600 hover:text-gray-900"
        >
          <span aria-hidden="true">←&nbsp;</span>Volver
        </Link>
        <h1 className="text-xl font-bold break-words">{name}</h1>
        <p className="pb-1 text-xs text-gray-500">
          División {latest.division} ·{' '}
          {monthLabel(latest.seasonId, latest.month)}
        </p>
      </PageHeader>
      <main className="mx-auto max-w-3xl space-y-3 p-3 sm:space-y-6 sm:p-6">
        <ScopeToggle name={name} scope={scope} />
        {stats.trajectory.length === 0 ? (
          <p className="rounded-2xl bg-white p-6 text-center text-gray-600 shadow-md">
            Sin partidos esta temporada.
          </p>
        ) : (
          <>
            <Summary summary={stats.summary} />
            <FormCard form={stats.form} />
            <DivisionChart
              monthly={stats.monthly}
              summary={stats.divisionSummary}
            />
            <MonthlyResultsChart monthly={stats.monthly} />
            <Trajectory rows={stats.trajectory} />
            <HeadToHeadList records={stats.headToHead} />
            <MatchList
              name={name}
              matches={stats.matches}
              actionsFor={(played) => {
                const season = seasons.find(({ id }) => id === played.seasonId);
                return (
                  season &&
                  resultActions(user, {
                    season,
                    month: played.month,
                    division: played.division,
                    match: played.match
                  })
                );
              }}
            />
          </>
        )}
      </main>
    </>
  );
}

function ScopeToggle({ name, scope }: { name: string; scope: StatsScope }) {
  const options: { scope: StatsScope; label: string }[] = [
    { scope: 'season', label: 'Esta temporada' },
    { scope: 'all', label: 'Histórico' }
  ];
  return (
    <nav
      aria-label="Periodo"
      className="grid grid-cols-2 gap-1 rounded-xl bg-gray-200 p-1"
    >
      {options.map((option) => {
        const current = option.scope === scope;
        return (
          <Link
            key={option.scope}
            href={playerHref(name, option.scope)}
            scroll={false}
            aria-current={current ? 'page' : undefined}
            className={`flex min-h-11 items-center justify-center rounded-lg text-sm ${
              current
                ? 'bg-white font-semibold text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {option.label}
          </Link>
        );
      })}
    </nav>
  );
}

function Summary({ summary }: { summary: PlayerSummary }) {
  const tiles = [
    { label: 'PJ', value: `${summary.pj}` },
    { label: 'G-P', value: `${summary.pg}-${summary.pp}` },
    {
      label: '% victorias',
      value: summary.pj ? `${Math.round(summary.winRate * 100)}%` : '—'
    },
    {
      label: 'Dif',
      value: signed(summary.dif),
      className: difColor(summary.dif)
    }
  ];
  return (
    <section aria-label="Resumen">
      <dl className="grid grid-cols-4 gap-2">
        {tiles.map((tile) => (
          <div
            key={tile.label}
            className="flex flex-col-reverse rounded-2xl bg-white px-2 py-3 text-center shadow-md"
          >
            <dt className="text-xs text-gray-500">{tile.label}</dt>
            <dd
              className={`text-xl font-bold tabular-nums ${tile.className ?? ''}`}
            >
              {tile.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Empty() {
  return (
    <p className="px-4 pb-6 text-center text-sm text-gray-500">
      Todavía no ha jugado ningún partido.
    </p>
  );
}

function Trajectory({ rows }: { rows: TrajectoryRow[] }) {
  return (
    <Card title="Trayectoria" icon="📈">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-[11px] text-gray-500 uppercase">
          <tr>
            <th scope="col" className="py-2 pl-4 text-left font-medium">
              Mes
            </th>
            <th scope="col" className="font-medium">
              <abbr title="División" className="no-underline">
                Div
              </abbr>
            </th>
            <th scope="col" className="font-medium">
              <abbr title="Posición" className="no-underline">
                Pos
              </abbr>
            </th>
            <th scope="col" className="pr-4 font-medium">
              <abbr title="Ganados-perdidos" className="no-underline">
                G-P
              </abbr>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((row) => (
            <tr key={`${row.seasonId}-${row.month}`}>
              <th scope="row" className="py-3 pl-4 text-left font-normal">
                {monthLabel(row.seasonId, row.month)}
              </th>
              <td className="text-center tabular-nums">
                {row.division}
                <Change change={row.change} />
              </td>
              <td className="text-center tabular-nums">{row.position}º</td>
              <td className="pr-4 text-center text-gray-600 tabular-nums">
                {row.pg}-{row.pp}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function Change({ change }: { change: TrajectoryRow['change'] }) {
  if (!change) return null;
  return change === 'up' ? (
    <span className="ml-1 text-green-700">
      <span aria-hidden="true">↑</span>
      <span className="sr-only">sube</span>
    </span>
  ) : (
    <span className="ml-1 text-red-600">
      <span aria-hidden="true">↓</span>
      <span className="sr-only">baja</span>
    </span>
  );
}

function HeadToHeadList({ records }: { records: HeadToHead[] }) {
  return (
    <Card title="Cara a cara" icon="🤝">
      {records.length === 0 ? (
        <Empty />
      ) : (
        <ul className="divide-y divide-gray-100 border-t border-gray-100">
          {records.map((record) => (
            <li
              key={record.opponent}
              className="flex items-center justify-between gap-3 px-4"
            >
              <Link
                href={playerHref(record.opponent)}
                className="flex min-h-11 min-w-0 flex-1 items-center break-words hover:underline"
              >
                {record.opponent}
              </Link>
              <span
                className={`font-semibold tabular-nums ${difColor(record.pg - record.pp)}`}
              >
                {record.pg}-{record.pp}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function MatchList({
  name,
  matches,
  actionsFor
}: {
  name: string;
  matches: PlayerMatch[];
  actionsFor: (played: PlayerMatch) => ResultActionsProps | undefined;
}) {
  return (
    <Card title="Partidos" icon="🎾">
      {matches.length === 0 ? (
        <Empty />
      ) : (
        <ul className="divide-y divide-gray-100 border-t border-gray-100">
          {matches.map((played, index) => {
            const actions = actionsFor(played);
            return (
              <li
                key={`${played.seasonId}-${played.month}-${played.opponent}-${index}`}
                className="px-4 py-1"
              >
                <div className="flex items-center gap-3">
                  <Result won={played.won} />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-1">
                      <span className="text-gray-500">vs</span>
                      <Link
                        href={playerHref(played.opponent)}
                        className="inline-flex min-h-11 items-center break-words hover:underline"
                      >
                        {played.opponent}
                      </Link>
                    </p>
                    <p className="-mt-2 pb-1 text-xs text-gray-500">
                      {monthLabel(played.seasonId, played.month)} · División{' '}
                      {played.division}
                    </p>
                  </div>
                  <Score {...scoreFor(played.match, name)} />
                  {actions?.editHref && (
                    <MatchActions {...actions} editHref={actions.editHref} />
                  )}
                </div>
                <MatchReview
                  match={played.match}
                  actions={actions}
                  className="pl-10"
                />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function Result({ won }: { won: boolean }) {
  return (
    <span
      className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
        won ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
      }`}
    >
      <span aria-hidden="true">{won ? 'V' : 'D'}</span>
      <span className="sr-only">{won ? 'Victoria' : 'Derrota'}</span>
    </span>
  );
}

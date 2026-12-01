import Link from 'next/link';
import { Match } from '@/league/types';
import {
  describeMatch,
  MatchGroup,
  matchDate,
  MatchScore,
  MatchView
} from './matchView';
import MatchActions from './MatchActions';
import MatchReview from './MatchReview';
import { monthLabel, playerHref } from './navigation';
import { ResultActionsProps } from './resultFormModel';

type Props = {
  group: MatchGroup;
  actionsFor?: (match: Match) => ResultActionsProps | undefined;
};

type RowProps = {
  match: Match;
  date: string;
  actions?: ResultActionsProps;
};

export default function MatchGroupCard({ group, actionsFor }: Props) {
  const month = monthLabel(group.season, group.month);
  const rows = group.matches.map((match, index) => ({
    key: `${match.player1}-${match.player2}-${index}`,
    match,
    date: matchDate(match, month),
    actions: actionsFor?.(match)
  }));
  const withActions = rows.some((row) => row.actions?.editHref);

  return (
    <section className="overflow-hidden rounded-2xl bg-white shadow-md">
      <h2 className="border-b border-blue-100 bg-blue-50 px-4 py-3 font-bold text-blue-900">
        {month} · División {group.division}
      </h2>
      {rows.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-gray-500">
          Todavía no hay partidos.
        </p>
      ) : (
        <>
          <ul className="divide-y divide-gray-100 sm:hidden">
            {rows.map(({ key, ...row }) => (
              <MatchCard key={key} {...row} />
            ))}
          </ul>
          <table className="hidden w-full table-fixed text-sm sm:table">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th
                  scope="col"
                  className="w-28 px-4 py-3 text-left font-medium"
                >
                  Fecha
                </th>
                <th scope="col" className="px-4 py-3 text-left font-medium">
                  Partido
                </th>
                <th
                  scope="col"
                  className="w-24 px-4 py-3 text-center font-medium"
                >
                  Marcador
                </th>
                <th
                  scope="col"
                  className="w-40 px-4 py-3 text-left font-medium"
                >
                  Ganador
                </th>
                {withActions && (
                  <th scope="col" className="w-28 px-4 py-3">
                    <span className="sr-only">Acciones</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map(({ key, ...row }) => (
                <MatchRow key={key} {...row} withActions={withActions} />
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

function MatchCard({ match, date, actions }: RowProps) {
  const view = describeMatch(match);
  return (
    <li className="px-4 py-2">
      <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
        <span className="shrink-0">{date}</span>
        <div className="flex min-w-0 items-center gap-1">
          {view.winner && (
            <WinnerPill>
              <span className="sr-only">Ganador: </span>
              {view.winner}
            </WinnerPill>
          )}
          <Edit actions={actions} />
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <Players view={view} />
        <Score {...view} />
      </div>
      <MatchReview match={match} actions={actions} />
    </li>
  );
}

function MatchRow({
  match,
  date,
  actions,
  withActions
}: RowProps & { withActions: boolean }) {
  const view = describeMatch(match);
  return (
    <tr>
      <td className="px-4 whitespace-nowrap text-gray-600">{date}</td>
      <td className="px-4">
        <Players view={view} />
        <MatchReview match={match} actions={actions} />
      </td>
      <td className="px-4 text-center">
        <Score {...view} />
      </td>
      <td className="px-4">
        {view.winner && <WinnerPill>{view.winner}</WinnerPill>}
      </td>
      {withActions && (
        <td className="px-4">
          <Edit actions={actions} />
        </td>
      )}
    </tr>
  );
}

function Edit({ actions }: { actions?: ResultActionsProps }) {
  return actions?.editHref ? (
    <MatchActions {...actions} editHref={actions.editHref} />
  ) : null;
}

function Players({ view }: { view: MatchView }) {
  const [first, second] = view.players;
  return (
    <p className="flex min-w-0 flex-wrap items-center gap-x-1">
      <PlayerLink name={first} winner={first === view.winner} />{' '}
      <span className="text-gray-500">vs</span>{' '}
      <PlayerLink name={second} winner={second === view.winner} />
    </p>
  );
}

function PlayerLink({ name, winner }: { name: string; winner: boolean }) {
  return (
    <Link
      href={playerHref(name)}
      className="inline-flex min-h-11 items-center text-gray-900 hover:underline"
    >
      {winner ? <strong>{name}</strong> : name}
    </Link>
  );
}

export function Score({ score, tiebreak }: MatchScore) {
  return (
    <span className="shrink-0 font-semibold whitespace-nowrap tabular-nums">
      {score}
      {tiebreak && (
        <span className="ml-1 text-xs font-normal text-gray-500">
          {tiebreak}
        </span>
      )}
    </span>
  );
}

function WinnerPill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block max-w-full truncate rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-800">
      {children}
    </span>
  );
}

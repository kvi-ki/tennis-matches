import Link from 'next/link';
import { DisputedMatch } from '@/league/resultForm';
import { Score } from './MatchGroupCard';
import { ReviewBadge } from './MatchReview';
import { describeMatch, displayDate } from './matchView';
import { monthLabel, registerHref } from './navigation';
import PageHeader from './PageHeader';
import ReviewActions from './ReviewActions';

export default function ReviewView({
  disputes
}: {
  disputes: DisputedMatch[];
}) {
  return (
    <>
      <PageHeader>
        <div className="flex flex-wrap items-center gap-x-3">
          <Link
            href="/"
            className="-ml-2 inline-flex min-h-11 items-center px-2 text-gray-600 hover:text-gray-900"
          >
            <span aria-hidden="true">←&nbsp;</span>Volver
          </Link>
          <h1 className="text-lg font-bold">Resultados en revisión</h1>
        </div>
      </PageHeader>
      <main className="mx-auto max-w-3xl p-3 sm:p-6">
        {disputes.length === 0 ? (
          <p className="rounded-2xl bg-white p-6 text-center text-gray-700 shadow-md">
            No hay resultados en revisión <span aria-hidden="true">🎉</span>
          </p>
        ) : (
          <ul className="space-y-3">
            {disputes.map((disputed) => (
              <DisputedCard
                key={`${disputed.month}-${disputed.division}-${disputed.match.player1}-${disputed.match.player2}`}
                disputed={disputed}
              />
            ))}
          </ul>
        )}
      </main>
    </>
  );
}

function DisputedCard({
  disputed: { season, month, division, match }
}: {
  disputed: DisputedMatch;
}) {
  const view = describeMatch(match);
  const [first, second] = view.players;
  const { by, date, comment } = match.dispute;
  const { player1, player2 } = match;

  return (
    <li className="space-y-2 rounded-2xl bg-white p-4 shadow-md">
      <p className="text-xs text-gray-600">
        {monthLabel(season, month)} · División {division}
      </p>
      <h2 className="flex flex-wrap items-baseline gap-x-2 font-semibold">
        <span className="break-words">
          {first} <span className="font-normal text-gray-500">vs</span> {second}
        </span>{' '}
        <Score {...view} />
      </h2>
      {match.reportedBy && (
        <p className="text-sm text-gray-600">
          Registrado por {match.reportedBy}
        </p>
      )}
      <p className="text-sm">
        <ReviewBadge /> {by} no está de acuerdo · {displayDate(date, date)}
      </p>
      {comment && (
        <blockquote className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950 wrap-anywhere">
          «{comment}»
        </blockquote>
      )}
      <ReviewActions
        result={{ season, month, division, player1, player2 }}
        label={`de ${player1} contra ${player2}`}
        editHref={registerHref({
          mes: month,
          div: division,
          jugador: player1,
          rival: player2
        })}
      />
    </li>
  );
}

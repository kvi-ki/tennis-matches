import Link from 'next/link';
import { Season } from '@/league/seasons';
import { User } from '@/league/types';
import MatchGroupCard from './MatchGroupCard';
import { divisionMatches } from './matchView';
import { homeHref, selectDivision, ViewParams } from './navigation';
import PageHeader from './PageHeader';
import { resultActions } from './resultFormModel';

type Props = { seasons: Season[]; params: ViewParams; user?: User };

export default function MatchesView({ seasons, params, user }: Props) {
  const selection = selectDivision(seasons, params, user?.name);

  return (
    <>
      <PageHeader>
        <div className="flex flex-wrap items-center gap-x-3">
          <Link
            href={homeHref(params)}
            className="-ml-2 inline-flex min-h-11 items-center px-2 text-gray-600 hover:text-gray-900"
          >
            <span aria-hidden="true">←&nbsp;</span>Volver
          </Link>
          <h1 className="text-lg font-bold">Partidos</h1>
        </div>
      </PageHeader>
      <main className="mx-auto max-w-6xl space-y-3 p-3 sm:space-y-6 sm:p-6">
        {selection ? (
          <MatchGroupCard
            group={divisionMatches(selection)}
            actionsFor={(match) =>
              resultActions(user, {
                season: selection.season,
                month: selection.month.month,
                division: selection.division.division,
                match
              })
            }
          />
        ) : (
          <p className="rounded-2xl bg-white p-6 text-center text-gray-600 shadow-md">
            Todavía no hay ninguna liga.
          </p>
        )}
      </main>
    </>
  );
}

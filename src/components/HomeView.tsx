import Link from 'next/link';
import { divisionOf } from '@/league/league';
import { disputes, formContext } from '@/league/resultForm';
import { Season } from '@/league/seasons';
import { User } from '@/league/types';
import {
  homeHref,
  monthLabel,
  registerHref,
  selectDivision,
  Selection,
  ViewParams
} from './navigation';
import PageHeader from './PageHeader';
import PendingCard from './PendingCard';
import RankingCard from './RankingCard';
import SavedNotice from './SavedNotice';
import SessionMenu from './SessionMenu';

type Props = {
  title: string;
  seasons: Season[];
  params: ViewParams;
  user?: User;
  saved?: boolean;
};

export default function HomeView({
  title,
  seasons,
  params,
  user,
  saved = false
}: Props) {
  const selection = selectDivision(seasons, params, user?.name);
  const context = user && formContext(user, seasons);
  const canRegister = !!context && (!!user?.admin || context.rivals.length > 0);
  const division =
    user && context && selection && isCurrentMonth(selection, context)
      ? divisionOf(selection.month, user.name)
      : undefined;
  const pending = context?.rivals
    .filter((rival) => rival.pending)
    .map((rival) => rival.name);

  return (
    <>
      <PageHeader>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold">
              <span aria-hidden="true">🎾 </span>
              {title}
            </h1>
            {selection && (
              <p className="text-xs text-gray-500">
                División {selection.division.division} ·{' '}
                {monthLabel(selection.season.id, selection.month.month)}
              </p>
            )}
          </div>
          <SessionMenu
            user={user}
            reviews={user?.admin ? disputes(seasons).length : 0}
          />
        </div>
      </PageHeader>
      <main
        className={`mx-auto max-w-6xl space-y-3 p-3 sm:p-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0 ${
          canRegister ? 'pb-28 sm:pb-28' : ''
        }`}
      >
        {saved && selection && (
          <SavedNotice closeHref={homeHref(paramsOf(selection))} />
        )}
        {selection ? (
          <RankingCard
            seasons={seasons}
            selection={selection}
            player={user?.name}
          />
        ) : (
          <p className="rounded-2xl bg-white p-6 text-center text-gray-600 shadow-md">
            Todavía no hay ninguna liga.
          </p>
        )}
        {division && pending && (
          <PendingCard pending={pending} total={division.players.length - 1} />
        )}
      </main>
      {canRegister && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <Link
            href={registerHref({})}
            className="pointer-events-auto inline-flex min-h-12 items-center rounded-full bg-blue-600 px-6 font-medium text-white shadow-xl hover:bg-blue-700"
          >
            + Registrar partido
          </Link>
        </div>
      )}
    </>
  );
}

const isCurrentMonth = (
  { season, month }: Selection,
  context: { season: string; month: string }
) => season.id === context.season && month.month === context.month;

const paramsOf = ({ season, month, division }: Selection) => ({
  t: season.id,
  mes: month.month,
  div: division.division
});

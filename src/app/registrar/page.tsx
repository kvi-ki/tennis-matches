import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { first, matchesHref, SearchParams } from '@/components/navigation';
import PageHeader from '@/components/PageHeader';
import { AdminResultForm, PlayerResultForm } from '@/components/ResultForm';
import { todayInMadrid } from '@/league/dates';
import { formContext } from '@/league/resultForm';
import { loadHistory } from '@/server/history';
import { getCurrentUser } from '@/server/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Registrar partido' };

type Props = { searchParams: Promise<SearchParams> };

export default async function RegisterPage({ searchParams }: Props) {
  const user = await getCurrentUser();
  if (!user) redirect('/entrar');
  const [seasons, params] = await Promise.all([loadHistory(), searchParams]);
  const context = formContext(user, seasons);
  const common = {
    season: context?.season ?? '',
    player: user.name,
    today: todayInMadrid(new Date())
  };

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
          <h1 className="text-lg font-bold">Registrar partido</h1>
        </div>
      </PageHeader>
      <main className="mx-auto max-w-lg p-3 sm:p-6">
        {!context ? (
          <Notice>Todavía no hay ninguna liga.</Notice>
        ) : context.months ? (
          <AdminResultForm
            {...common}
            months={context.months}
            wanted={{
              month: first(params.mes),
              division: first(params.div),
              player1: first(params.jugador),
              player2: first(params.rival)
            }}
          />
        ) : context.division && context.rivals.length > 0 ? (
          <PlayerResultForm
            {...common}
            month={context.month}
            division={context.division}
            rivals={context.rivals}
            rival={first(params.rival)}
          />
        ) : context.division ? (
          <Notice link={{ href: matchesHref({}), label: 'Ver partidos' }}>
            Ya tienes todos tus resultados de este mes.
          </Notice>
        ) : (
          <Notice>
            No juegas en ninguna división de {context.month}, así que no hay
            partidos que registrar.
          </Notice>
        )}
      </main>
    </>
  );
}

function Notice({
  link = { href: '/', label: 'Ir al inicio' },
  children
}: {
  link?: { href: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-white p-6 text-center shadow-md">
      <p className="text-gray-700">{children}</p>
      <Link
        href={link.href}
        className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-blue-600 px-4 text-white"
      >
        {link.label}
      </Link>
    </div>
  );
}

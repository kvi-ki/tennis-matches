import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import MatchesView from '@/components/MatchesView';
import { playerHref, SearchParams, viewParams } from '@/components/navigation';
import { loadHistory } from '@/server/history';
import { getCurrentUser } from '@/server/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Partidos' };

type Props = { searchParams: Promise<SearchParams> };

export default async function Matches({ searchParams }: Props) {
  const params = await searchParams;
  const [jugador] = [params.jugador].flat();
  if (jugador) redirect(playerHref(jugador));
  const [seasons, user] = await Promise.all([loadHistory(), getCurrentUser()]);
  return (
    <MatchesView seasons={seasons} params={viewParams(params)} user={user} />
  );
}

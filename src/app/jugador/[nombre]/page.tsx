import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { playerScope, SearchParams } from '@/components/navigation';
import PlayerView from '@/components/PlayerView';
import { playerStats } from '@/league/playerStats';
import { loadHistory } from '@/server/history';
import { getCurrentUser } from '@/server/session';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ nombre: string }>;
  searchParams: Promise<SearchParams>;
};

export const generateMetadata = async ({
  params
}: Props): Promise<Metadata> => ({
  title: playerName((await params).nombre)
});

export default async function PlayerPage({ params, searchParams }: Props) {
  const [{ nombre }, query, seasons, user] = await Promise.all([
    params,
    searchParams,
    loadHistory(),
    getCurrentUser()
  ]);
  const name = playerName(nombre);
  const scope = playerScope(query);
  const stats = playerStats(seasons, name, scope);
  if (!stats) notFound();
  return (
    <PlayerView
      name={name}
      scope={scope}
      stats={stats}
      seasons={seasons}
      user={user}
    />
  );
}

const playerName = (segment: string) => {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

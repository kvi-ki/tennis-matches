import HomeView from '@/components/HomeView';
import { first, SearchParams, viewParams } from '@/components/navigation';
import { leagueTitle } from '@/server/config';
import { loadHistory } from '@/server/history';
import { getCurrentUser } from '@/server/session';

export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<SearchParams> };

export default async function Home({ searchParams }: Props) {
  const [seasons, params, user] = await Promise.all([
    loadHistory(),
    searchParams,
    getCurrentUser()
  ]);
  return (
    <HomeView
      title={leagueTitle()}
      seasons={seasons}
      params={viewParams(params)}
      user={user}
      saved={first(params.guardado) === '1'}
    />
  );
}

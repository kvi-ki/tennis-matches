import 'server-only';
import { Season } from '@/league/seasons';
import { League } from '@/league/types';
import { getLeagueStore, LeagueStore } from './store';
import season2025 from '../../public/leagueData-2025.json';

export const CURRENT_SEASON_ID = '2026';

const ARCHIVED_SEASONS: { id: string; months: League }[] = [
  { id: '2025', months: season2025 }
];

export const loadHistory = async (
  store: Pick<LeagueStore, 'read'> = getLeagueStore()
): Promise<Season[]> => [
  ...ARCHIVED_SEASONS.map((season) => ({ ...season, current: false })),
  { id: CURRENT_SEASON_ID, months: await store.read(), current: true }
];

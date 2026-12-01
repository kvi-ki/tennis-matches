/** @jest-environment node */
import { loadHistory } from '@/server/history';
import { League } from '@/league/types';
import season2025 from '../../../public/leagueData-2025.json';

const currentLeague: League = [{ month: 'Febrero', monthData: [] }];

describe('loadHistory', () => {
  it('lists the archived seasons and then the current one from the store', async () => {
    const seasons = await loadHistory({ read: async () => currentLeague });

    expect(seasons.map(({ id, current }) => ({ id, current }))).toEqual([
      { id: '2025', current: false },
      { id: '2026', current: true }
    ]);
    expect(seasons[0].months).toEqual(season2025);
    expect(seasons[1].months).toBe(currentLeague);
  });
});

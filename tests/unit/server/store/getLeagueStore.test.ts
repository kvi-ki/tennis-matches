/** @jest-environment node */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { getLeagueStore } from '@/server/store';
import bundled from '../../../../public/leagueData.json';

describe('getLeagueStore', () => {
  afterEach(() => jest.restoreAllMocks());

  it('reads the local data file, seeded from the bundled league, without a GitHub token', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'league-'));
    const store = getLeagueStore({
      NODE_ENV: 'test',
      LEAGUE_DATA_FILE: path.join(dir, 'leagueData.json')
    });

    await expect(store.read()).resolves.toEqual(bundled);
    await rm(dir, { recursive: true, force: true });
  });

  it('reads the league from GitHub main when there is a GitHub token', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(
      Response.json({
        sha: 'sha-1',
        content: Buffer.from('[]').toString('base64')
      })
    );

    const store = getLeagueStore({ NODE_ENV: 'test', GITHUB_TOKEN: 'token' });

    await expect(store.read()).resolves.toEqual([]);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.github.com/repos/kvi-ki/tennis-matches/contents/public/leagueData.json?ref=main'
    );
  });
});

import 'server-only';
import path from 'node:path';
import bundledLeague from '../../../public/leagueData.json';
import { League } from '@/league/types';
import { FileStore } from './fileStore';
import { GitHubStore } from './gitHubStore';
import { LeagueStore } from './leagueStore';

export type { Commit, LeagueStore, StoreError } from './leagueStore';
export { LEAGUE_TAG } from './gitHubStore';

const bundled: League = bundledLeague;

export const getLeagueStore = (
  env: NodeJS.ProcessEnv = process.env
): LeagueStore =>
  env.GITHUB_TOKEN
    ? new GitHubStore(
        {
          token: env.GITHUB_TOKEN,
          repo: env.GITHUB_REPO || 'kvi-ki/tennis-matches',
          branch: env.GITHUB_BRANCH || 'main',
          path: env.GITHUB_DATA_PATH || 'public/leagueData.json'
        },
        bundled
      )
    : new FileStore(
        path.resolve(env.LEAGUE_DATA_FILE || '.data/leagueData.json'),
        path.resolve('public/leagueData.json'),
        bundled
      );

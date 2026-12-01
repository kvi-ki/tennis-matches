import 'server-only';
import { League, Result } from '@/league/types';
import {
  Commit,
  CONFLICT,
  LeagueChange,
  LeagueStore,
  StoreError,
  toJson,
  UNAVAILABLE
} from './leagueStore';

export const LEAGUE_TAG = 'league';

export type GitHubSettings = {
  token: string;
  repo: string;
  branch: string;
  path: string;
};

type Snapshot = { league: League; sha: string };

const ATTEMPTS = 3;
// Safety net so commits made outside the app (by hand) show up without a redeploy.
const CACHE_SECONDS = 60;
const BOT_EMAIL = 'tenis-bot@users.noreply.github.com';

export class GitHubStore implements LeagueStore {
  constructor(
    private readonly settings: GitHubSettings,
    private readonly bundled: League
  ) {}

  async read(): Promise<League> {
    try {
      const { league } = await this.fetchSnapshot({
        next: { tags: [LEAGUE_TAG], revalidate: CACHE_SECONDS }
      });
      return league;
    } catch (error) {
      console.error(
        'GitHubStore: reading failed, using the bundled league',
        error
      );
      return this.bundled;
    }
  }

  async update<E>(
    change: LeagueChange<E>,
    commit: Commit
  ): Promise<Result<League, E | StoreError>> {
    try {
      for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
        const { league, sha } = await this.fetchSnapshot({ cache: 'no-store' });
        const changed = change(league);
        if (!changed.ok) return changed;

        const response = await this.put(changed.value, sha, commit);
        if (response.ok) return changed;
        const body = await response.text();
        if (!isConflict(response.status, body))
          throw new Error(`GitHub ${response.status}: ${body}`);
      }
      return { ok: false, error: CONFLICT };
    } catch (error) {
      console.error('GitHubStore: commit failed', error);
      return { ok: false, error: UNAVAILABLE };
    }
  }

  private async fetchSnapshot(init: RequestInit): Promise<Snapshot> {
    const { branch } = this.settings;
    const response = await fetch(
      `${this.contentsUrl()}?ref=${encodeURIComponent(branch)}`,
      { ...init, headers: this.headers() }
    );
    if (!response.ok)
      throw new Error(`GitHub ${response.status}: ${await response.text()}`);
    const { content, sha } = await response.json();
    const json = Buffer.from(content, 'base64').toString('utf8');
    return { league: JSON.parse(json), sha };
  }

  private put(league: League, sha: string, { message, author }: Commit) {
    return fetch(this.contentsUrl(), {
      method: 'PUT',
      headers: this.headers(),
      body: JSON.stringify({
        message: typeof message === 'string' ? message : message(league),
        content: Buffer.from(toJson(league), 'utf8').toString('base64'),
        sha,
        branch: this.settings.branch,
        ...(author && { author: { name: author.name, email: BOT_EMAIL } })
      })
    });
  }

  private contentsUrl() {
    const { repo, path } = this.settings;
    return `https://api.github.com/repos/${repo}/contents/${path}`;
  }

  private headers() {
    return {
      Authorization: `Bearer ${this.settings.token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    };
  }
}

const isConflict = (status: number, body: string) =>
  status === 409 || (status === 422 && /\bsha\b/i.test(body));

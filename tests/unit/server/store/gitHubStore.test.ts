/** @jest-environment node */
import { GitHubStore, LEAGUE_TAG } from '@/server/store/gitHubStore';
import { League } from '@/league/types';

const league = (score?: string): League => [
  {
    month: 'Noviembre',
    monthData: [
      {
        division: '1',
        players: ['Daniel Meroño', 'Raúl Zafrilla'],
        matches: score
          ? [{ player1: 'Daniel Meroño', player2: 'Raúl Zafrilla', score }]
          : []
      }
    ]
  }
];

const bundled: League = [{ month: 'Octubre', monthData: [] }];

const settings = {
  token: 'secret-token',
  repo: 'kvi-ki/tennis-matches',
  branch: 'test-data',
  path: 'public/leagueData.json'
};

const contentsUrl =
  'https://api.github.com/repos/kvi-ki/tennis-matches/contents/public/leagueData.json';

const gitHubBase64 = (text: string) =>
  Buffer.from(text, 'utf8')
    .toString('base64')
    .replace(/(.{60})/g, '$1\n');

const contents = (data: League, sha: string) =>
  Response.json({ sha, content: gitHubBase64(JSON.stringify(data, null, 2)) });

const status = (code: number, message = '') =>
  Response.json({ message }, { status: code });

const decodedPut = (call: unknown[]) => {
  const body = JSON.parse((call[1] as RequestInit).body as string);
  return {
    ...body,
    content: JSON.parse(Buffer.from(body.content, 'base64').toString('utf8'))
  };
};

const commit = {
  message: 'Add result: Daniel Meroño 9-6 Raúl Zafrilla (Noviembre, div 1)',
  author: { name: 'Daniel Meroño' }
};

describe('GitHubStore', () => {
  let fetchMock: jest.SpiedFunction<typeof fetch>;
  let errorLog: jest.SpiedFunction<typeof console.error>;
  const store = new GitHubStore(settings, bundled);

  beforeEach(() => {
    fetchMock = jest.spyOn(global, 'fetch');
    errorLog = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => jest.restoreAllMocks());

  describe('read', () => {
    it('decodes the UTF-8 league from the branch, tagged for revalidation', async () => {
      fetchMock.mockResolvedValueOnce(contents(league('9-6'), 'sha-1'));

      await expect(store.read()).resolves.toEqual(league('9-6'));
      expect(fetchMock).toHaveBeenCalledWith(
        `${contentsUrl}?ref=test-data`,
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer secret-token'
          }),
          next: expect.objectContaining({ tags: [LEAGUE_TAG] })
        })
      );
    });

    it('falls back to the bundled league when GitHub fails', async () => {
      fetchMock.mockResolvedValueOnce(status(500, 'Server Error'));

      await expect(store.read()).resolves.toEqual(bundled);
      expect(errorLog).toHaveBeenCalled();
    });

    it('falls back to the bundled league when GitHub is unreachable', async () => {
      fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

      await expect(store.read()).resolves.toEqual(bundled);
    });
  });

  describe('update', () => {
    it('commits the changed league on the sha it read', async () => {
      fetchMock
        .mockResolvedValueOnce(contents(league(), 'sha-1'))
        .mockResolvedValueOnce(status(200));

      const result = await store.update(
        () => ({ ok: true, value: league('9-6') }),
        commit
      );

      expect(result).toEqual({ ok: true, value: league('9-6') });
      expect(fetchMock.mock.calls[0][1]).toMatchObject({ cache: 'no-store' });
      expect(fetchMock.mock.calls[1][0]).toBe(contentsUrl);
      expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'PUT' });
      expect(decodedPut(fetchMock.mock.calls[1])).toEqual({
        message: commit.message,
        content: league('9-6'),
        sha: 'sha-1',
        branch: 'test-data',
        author: {
          name: 'Daniel Meroño',
          email: 'tenis-bot@users.noreply.github.com'
        }
      });
    });

    it('commits without author when there is none', async () => {
      fetchMock
        .mockResolvedValueOnce(contents(league(), 'sha-1'))
        .mockResolvedValueOnce(status(200));

      await store.update(() => ({ ok: true, value: league('9-6') }), {
        message: 'Fix result'
      });

      expect(decodedPut(fetchMock.mock.calls[1])).not.toHaveProperty('author');
    });

    it('describes the commit from the changed league', async () => {
      fetchMock
        .mockResolvedValueOnce(contents(league('9-6'), 'sha-1'))
        .mockResolvedValueOnce(status(200));

      await store.update(() => ({ ok: true, value: league('9-7') }), {
        message: (changed) =>
          `Review: ${changed[0].monthData[0].matches[0].score}`
      });

      expect(decodedPut(fetchMock.mock.calls[1]).message).toBe('Review: 9-7');
    });

    it('returns the change error without committing', async () => {
      fetchMock.mockResolvedValueOnce(contents(league(), 'sha-1'));

      const result = await store.update(
        () => ({ ok: false, error: 'forbidden' }),
        commit
      );

      expect(result).toEqual({ ok: false, error: 'forbidden' });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('re-reads and re-applies the change after a conflict', async () => {
      fetchMock
        .mockResolvedValueOnce(contents(league(), 'sha-1'))
        .mockResolvedValueOnce(status(409, 'is at sha-2 but expected sha-1'))
        .mockResolvedValueOnce(contents(league('9-1'), 'sha-2'))
        .mockResolvedValueOnce(status(200));
      const change = jest.fn((current: League) => ({
        ok: true as const,
        value: [...current, { month: 'Diciembre', monthData: [] }]
      }));

      const result = await store.update(change, commit);

      expect(change).toHaveBeenLastCalledWith(league('9-1'));
      expect(decodedPut(fetchMock.mock.calls[3])).toMatchObject({
        sha: 'sha-2',
        content: [...league('9-1'), { month: 'Diciembre', monthData: [] }]
      });
      expect(result).toEqual({
        ok: true,
        value: [...league('9-1'), { month: 'Diciembre', monthData: [] }]
      });
    });

    it('treats a sha mismatch rejected with 422 as a conflict', async () => {
      fetchMock
        .mockResolvedValueOnce(contents(league(), 'sha-1'))
        .mockResolvedValueOnce(status(422, 'sha does not match'))
        .mockResolvedValueOnce(contents(league(), 'sha-2'))
        .mockResolvedValueOnce(status(200));

      const result = await store.update(
        () => ({ ok: true, value: league('9-6') }),
        commit
      );

      expect(result.ok).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(4);
    });

    it('gives up after three conflicts', async () => {
      fetchMock
        .mockResolvedValueOnce(contents(league(), 'sha-1'))
        .mockResolvedValueOnce(status(409))
        .mockResolvedValueOnce(contents(league(), 'sha-2'))
        .mockResolvedValueOnce(status(409))
        .mockResolvedValueOnce(contents(league(), 'sha-3'))
        .mockResolvedValueOnce(status(409));

      const result = await store.update(
        () => ({ ok: true, value: league('9-6') }),
        commit
      );

      expect(result).toEqual({
        ok: false,
        error: {
          code: 'conflict',
          message: 'Otra persona estaba guardando a la vez, inténtalo de nuevo'
        }
      });
      expect(fetchMock).toHaveBeenCalledTimes(6);
    });

    it('is unavailable when GitHub rejects the commit for another reason', async () => {
      fetchMock
        .mockResolvedValueOnce(contents(league(), 'sha-1'))
        .mockResolvedValueOnce(status(422, 'Invalid request'));

      const result = await store.update(
        () => ({ ok: true, value: league('9-6') }),
        commit
      );

      expect(result).toEqual({
        ok: false,
        error: {
          code: 'unavailable',
          message: 'No se ha podido guardar, inténtalo de nuevo'
        }
      });
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(errorLog).toHaveBeenCalled();
    });

    it('is unavailable without falling back when the league cannot be read', async () => {
      fetchMock.mockResolvedValueOnce(status(401, 'Bad credentials'));
      const change = jest.fn();

      const result = await store.update(change, commit);

      expect(result).toMatchObject({
        ok: false,
        error: { code: 'unavailable' }
      });
      expect(change).not.toHaveBeenCalled();
    });
  });
});

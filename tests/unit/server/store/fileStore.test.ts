/** @jest-environment node */
import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { FileStore } from '@/server/store/fileStore';
import { LeagueStore } from '@/server/store/leagueStore';
import { League } from '@/league/types';

const seed: League = [
  {
    month: 'Noviembre',
    monthData: [
      {
        division: '1',
        players: ['Daniel Meroño', 'Joan Real'],
        matches: []
      }
    ]
  }
];

const withMatch: League = [
  {
    month: 'Noviembre',
    monthData: [
      {
        division: '1',
        players: ['Daniel Meroño', 'Joan Real'],
        matches: [
          { player1: 'Daniel Meroño', player2: 'Joan Real', score: '9-6' }
        ]
      }
    ]
  }
];

const commit = { message: 'Add result', author: { name: 'Daniel Meroño' } };

describe('FileStore', () => {
  let dir: string;
  let seedFile: string;
  let dataFile: string;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'league-'));
    seedFile = path.join(dir, 'seed.json');
    dataFile = path.join(dir, '.data', 'leagueData.json');
    await writeFile(seedFile, JSON.stringify(seed, null, 2));
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await rm(dir, { recursive: true, force: true });
  });

  const fileStore = (): LeagueStore => new FileStore(dataFile, seedFile, seed);

  it('copies the seed file the first time it reads', async () => {
    const store = fileStore();

    await expect(store.read()).resolves.toEqual(seed);
    await expect(readFile(dataFile, 'utf8')).resolves.toBe(
      await readFile(seedFile, 'utf8')
    );
  });

  it('reads the data file instead of the seed once it exists', async () => {
    const store = fileStore();
    await store.update(() => ({ ok: true, value: withMatch }), commit);

    await expect(store.read()).resolves.toEqual(withMatch);
  });

  it('writes the changed league as pretty JSON and returns it', async () => {
    const store = fileStore();

    const result = await store.update(
      () => ({ ok: true, value: withMatch }),
      commit
    );

    expect(result).toEqual({ ok: true, value: withMatch });
    await expect(readFile(dataFile, 'utf8')).resolves.toBe(
      JSON.stringify(withMatch, null, 2)
    );
  });

  it('applies the change to the latest league', async () => {
    const store = fileStore();
    const change = jest.fn(() => ({ ok: true as const, value: withMatch }));

    await store.update(change, commit);

    expect(change).toHaveBeenCalledWith(seed);
  });

  it('returns the change error without writing', async () => {
    const store = fileStore();
    await store.read();

    const result = await store.update(
      () => ({ ok: false, error: 'forbidden' }),
      commit
    );

    expect(result).toEqual({ ok: false, error: 'forbidden' });
    await expect(store.read()).resolves.toEqual(seed);
  });

  it('keeps every change when updates run at the same time', async () => {
    const addMonth = (month: string) => (league: League) => ({
      ok: true as const,
      value: [...league, { month, monthData: [] }]
    });

    await Promise.all([
      fileStore().update(addMonth('Diciembre'), commit),
      fileStore().update(addMonth('Enero'), commit)
    ]);

    await expect(fileStore().read()).resolves.toEqual([
      ...seed,
      { month: 'Diciembre', monthData: [] },
      { month: 'Enero', monthData: [] }
    ]);
  });

  it('reads the bundled league when the data file cannot be created', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const bundled: League = [{ month: 'Diciembre', monthData: [] }];
    const store = new FileStore(
      path.join(seedFile, 'not-a-dir', 'leagueData.json'),
      seedFile,
      bundled
    );

    await expect(store.read()).resolves.toEqual(bundled);
  });

  it('is unavailable when the data file cannot be written', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const store = fileStore();
    await store.read();
    await chmod(dataFile, 0o444);

    const result = await store.update(
      () => ({ ok: true, value: withMatch }),
      commit
    );

    expect(result).toEqual({
      ok: false,
      error: {
        code: 'unavailable',
        message: 'No se ha podido guardar, inténtalo de nuevo'
      }
    });
    await expect(store.read()).resolves.toEqual(seed);
  });
});

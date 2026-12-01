/** @jest-environment node */
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { updateTag } from 'next/cache';
import {
  deleteResult,
  disputeResult,
  resolveDispute,
  saveResult
} from '@/app/actions/results';
import { League } from '@/league/types';
import { signSession, SESSION_COOKIE } from '@/server/session';
import { LEAGUE_TAG, LeagueStore } from '@/server/store';
import { FileStore } from '@/server/store/fileStore';
import { cookieJar } from '../../server/cookieJar';

jest.mock('next/headers', () => ({
  cookies: async () => jest.requireActual('../../server/cookieJar').cookieJar
}));
jest.mock('next/cache', () => ({ updateTag: jest.fn() }));
jest.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`redirect ${url}`);
  }
}));

const SECRET = 'test-secret';
const JAVIER = '+34600000001';
const ALEJANDRO = '+34600000002';

const league: League = [
  {
    month: 'Octubre',
    monthData: [
      {
        division: '1',
        players: ['Javier Salinas', 'Alejandro Rodriguez'],
        matches: []
      }
    ]
  },
  {
    month: 'Noviembre',
    monthData: [
      {
        division: '1',
        players: ['Javier Salinas', 'Alejandro Rodriguez', 'Mateu Rodriguez'],
        matches: [
          {
            player1: 'Mateu Rodriguez',
            player2: 'Alejandro Rodriguez',
            score: '9-4',
            date: '2026-11-10'
          }
        ]
      }
    ]
  }
];

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  Object.entries(fields).forEach(([name, value]) => data.append(name, value));
  return data;
};

const result = (fields: Record<string, string> = {}) =>
  form({
    season: '2026',
    month: 'Noviembre',
    division: '1',
    player2: 'Javier Salinas',
    games1: '9',
    games2: '6',
    date: '2026-11-29',
    ...fields
  });

const signIn = (phone: string) =>
  cookieJar.set(
    SESSION_COOKIE,
    signSession({ phone, iat: Math.floor(Date.now() / 1000) }, SECRET)
  );

let dir: string;
let dataFile: string;

const stored = async (): Promise<League> =>
  JSON.parse(await readFile(dataFile, 'utf8'));

const matchesOf = async (month: string) =>
  (await stored()).find((m) => m.month === month)!.monthData[0].matches;

const storedKeys = async (month: string, index: number) => {
  const match = JSON.parse(await readFile(dataFile, 'utf8')).find(
    (m: { month: string }) => m.month === month
  ).monthData[0].matches[index];
  return [Object.keys(match), match.dispute && Object.keys(match.dispute)];
};

const store = (data: League) => writeFile(dataFile, JSON.stringify(data));

const madridDay = (iso: string) =>
  jest.useFakeTimers({
    now: new Date(iso),
    doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask']
  });

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'results-'));
  dataFile = path.join(dir, 'leagueData.json');
  await writeFile(dataFile, JSON.stringify(league));
  jest.replaceProperty(process, 'env', {
    ...process.env,
    GITHUB_TOKEN: '',
    LEAGUE_DATA_FILE: dataFile,
    SESSION_SECRET: SECRET,
    PLAYERS: JSON.stringify({
      '600000001': { name: 'Javier Salinas', email: 'j@x.com', admin: true },
      '600000002': { name: 'Alejandro Rodriguez', email: 'a@x.com' }
    })
  });
  cookieJar.clear();
});

afterEach(async () => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  await rm(dir, { recursive: true, force: true });
});

describe('saveResult', () => {
  it('asks to sign in first', async () => {
    expect(await saveResult(undefined, result())).toEqual({
      ok: false,
      error: 'Tienes que entrar'
    });
    expect(await stored()).toEqual(league);
  });

  it('saves the result of the signed-in player, commits it in their name and goes home', async () => {
    signIn(ALEJANDRO);
    const update = jest.spyOn(FileStore.prototype as LeagueStore, 'update');

    await expect(saveResult(undefined, result())).rejects.toThrow(
      'redirect /?t=2026&mes=Noviembre&div=1&guardado=1'
    );

    expect(await matchesOf('Noviembre')).toContainEqual({
      player1: 'Alejandro Rodriguez',
      player2: 'Javier Salinas',
      score: '9-6',
      date: '2026-11-29',
      reportedBy: 'Alejandro Rodriguez'
    });
    expect(await storedKeys('Noviembre', 1)).toEqual([
      ['player1', 'player2', 'score', 'date', 'reportedBy'],
      undefined
    ]);
    expect(update.mock.calls[0][1]).toEqual({
      message:
        'Add result: Alejandro Rodriguez 9-6 Javier Salinas (Noviembre, div 1)',
      author: { name: 'Alejandro Rodriguez' }
    });
    expect(updateTag).toHaveBeenCalledWith(LEAGUE_TAG);
  });

  it('lets the admin replace an existing result with the tie-break read from the form', async () => {
    signIn(JAVIER);

    await expect(
      saveResult(
        undefined,
        result({
          player1: 'Alejandro Rodriguez',
          player2: 'Mateu Rodriguez',
          games1: '9',
          games2: '8',
          tiebreak1: '10',
          tiebreak2: '8'
        })
      )
    ).rejects.toThrow('redirect');

    expect(await matchesOf('Noviembre')).toEqual([
      {
        player1: 'Alejandro Rodriguez',
        player2: 'Mateu Rodriguez',
        score: '9-8 - (10-8)',
        date: '2026-11-29'
      }
    ]);
  });

  it('does not let a player replace a result, even with a tampered form', async () => {
    signIn(ALEJANDRO);

    expect(
      await saveResult(undefined, result({ player2: 'Mateu Rodriguez' }))
    ).toEqual({
      ok: false,
      error:
        'Este partido ya tiene resultado. Si no estás de acuerdo, márcalo para revisión.'
    });
    expect(await stored()).toEqual(league);
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('dates the result today in Madrid when the form has no date', async () => {
    madridDay('2026-11-30T23:30:00Z');
    signIn(ALEJANDRO);

    await expect(
      saveResult(undefined, result({ date: '', walkover: 'on', games2: '0' }))
    ).rejects.toThrow('redirect');

    expect(await matchesOf('Noviembre')).toContainEqual({
      player1: 'Alejandro Rodriguez',
      player2: 'Javier Salinas',
      score: '9-0 - WO',
      date: '2026-12-01',
      reportedBy: 'Alejandro Rodriguez'
    });
  });

  it.each([
    ['somebody else’s match', { player1: 'Mateu Rodriguez' }],
    [
      'a match they play as somebody else',
      { player1: 'Javier Salinas', player2: 'Alejandro Rodriguez' }
    ]
  ])('does not let a player record %s', async (_, fields) => {
    signIn(ALEJANDRO);

    expect(await saveResult(undefined, result(fields))).toEqual({
      ok: false,
      error: 'Solo puedes registrar tus partidos'
    });
    expect(await stored()).toEqual(league);
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('does not let a player record a past month', async () => {
    signIn(ALEJANDRO);

    expect(await saveResult(undefined, result({ month: 'Octubre' }))).toEqual({
      ok: false,
      error: 'Solo se pueden cambiar resultados del mes en curso'
    });
  });

  it('lets the admin record any match of a past month', async () => {
    signIn(JAVIER);

    await expect(
      saveResult(
        undefined,
        result({
          month: 'Octubre',
          player1: 'Alejandro Rodriguez',
          player2: 'Javier Salinas'
        })
      )
    ).rejects.toThrow('redirect /?t=2026&mes=Octubre&div=1&guardado=1');

    expect(await matchesOf('Octubre')).toEqual([
      {
        player1: 'Alejandro Rodriguez',
        player2: 'Javier Salinas',
        score: '9-6',
        date: '2026-11-29',
        reportedBy: 'Javier Salinas'
      }
    ]);
  });

  it('does not let even the admin change an archived season', async () => {
    signIn(JAVIER);

    expect(
      await saveResult(
        undefined,
        result({
          season: '2025',
          player1: 'Javier Salinas',
          player2: 'Alejandro Rodriguez'
        })
      )
    ).toEqual({ ok: false, error: 'Esa temporada ya está cerrada' });
    expect(await stored()).toEqual(league);
  });

  it.each([
    [{ games1: 'nueve' }, 'games', 'Los juegos van de 0 a 9'],
    [{ games1: '10' }, 'games', 'Los juegos van de 0 a 9'],
    [{ games1: '6' }, 'games', 'El partido no puede acabar en empate'],
    [{ games2: '8' }, 'tiebreak', 'El tie-break es obligatorio en 9-8'],
    [
      { tiebreak1: '7', tiebreak2: '5' },
      'tiebreak',
      'Solo hay tie-break en 9-8'
    ],
    [{ date: '30/11/2026' }, 'date', 'Fecha no válida']
  ])('points at the wrong field in %p', async (fields, field, message) => {
    signIn(ALEJANDRO);

    expect(await saveResult(undefined, result(fields))).toEqual({
      ok: false,
      error: message,
      fieldErrors: { [field]: message }
    });
  });

  it('stores nothing above 9 games even when the form is tampered', async () => {
    signIn(ALEJANDRO);

    expect(
      await saveResult(undefined, result({ games1: '10', games2: '9' }))
    ).toMatchObject({ ok: false, error: 'Los juegos van de 0 a 9' });
    expect(await stored()).toEqual(league);
  });

  it('needs the month, the division and the rival', async () => {
    signIn(ALEJANDRO);

    expect(await saveResult(undefined, result({ player2: '' }))).toEqual({
      ok: false,
      error: 'Faltan datos del partido'
    });
  });

  it('explains when the players are not in that division', async () => {
    signIn(ALEJANDRO);

    expect(await saveResult(undefined, result({ player2: 'Zoe' }))).toEqual({
      ok: false,
      error: 'Los dos jugadores tienen que estar en esa división ese mes'
    });
  });
});

describe('deleteResult', () => {
  const match = (fields: Record<string, string> = {}) =>
    form({
      season: '2026',
      month: 'Noviembre',
      division: '1',
      player1: 'Mateu Rodriguez',
      player2: 'Alejandro Rodriguez',
      ...fields
    });

  it('asks to sign in first', async () => {
    expect(await deleteResult(undefined, match())).toEqual({
      ok: false,
      error: 'Tienes que entrar'
    });
  });

  it('lets the admin remove a result and commits it in his name', async () => {
    signIn(JAVIER);
    const update = jest.spyOn(FileStore.prototype as LeagueStore, 'update');

    expect(await deleteResult(undefined, match())).toEqual({ ok: true });

    expect(await matchesOf('Noviembre')).toEqual([]);
    expect(update.mock.calls[0][1]).toEqual({
      message:
        'Remove result: Mateu Rodriguez vs Alejandro Rodriguez (Noviembre, div 1)',
      author: { name: 'Javier Salinas' }
    });
    expect(updateTag).toHaveBeenCalledWith(LEAGUE_TAG);
  });

  it('does not let a player remove a result, not even their own', async () => {
    signIn(ALEJANDRO);

    expect(await deleteResult(undefined, match())).toEqual({
      ok: false,
      error: 'Solo el admin puede borrar resultados'
    });
    expect(await stored()).toEqual(league);
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('does not touch an archived season', async () => {
    signIn(JAVIER);

    expect(await deleteResult(undefined, match({ season: '2025' }))).toEqual({
      ok: false,
      error: 'Esa temporada ya está cerrada'
    });
    expect(await stored()).toEqual(league);
  });
});

const reviewForm = (fields: Record<string, string> = {}) =>
  form({
    season: '2026',
    month: 'Noviembre',
    division: '1',
    player1: 'Alejandro Rodriguez',
    player2: 'Mateu Rodriguez',
    comment: '  Fue 9-6  ',
    ...fields
  });

const underReview: League = league.map((month) =>
  month.month !== 'Noviembre'
    ? month
    : {
        ...month,
        monthData: [
          {
            ...month.monthData[0],
            matches: [
              {
                player1: 'Mateu Rodriguez',
                player2: 'Alejandro Rodriguez',
                score: '9-4',
                date: '2026-11-10',
                reportedBy: 'Mateu Rodriguez',
                dispute: {
                  by: 'Alejandro Rodriguez',
                  date: '2026-11-11',
                  comment: 'Fue 9-6'
                }
              }
            ]
          }
        ]
      }
);

describe('disputeResult', () => {
  it('asks to sign in first', async () => {
    expect(await disputeResult(undefined, reviewForm())).toEqual({
      ok: false,
      error: 'Tienes que entrar'
    });
  });

  it('puts the result under review and commits it in the name of the player', async () => {
    madridDay('2026-11-30T23:30:00Z');
    signIn(ALEJANDRO);
    const update = jest.spyOn(FileStore.prototype as LeagueStore, 'update');

    expect(await disputeResult(undefined, reviewForm())).toEqual({ ok: true });

    expect(await matchesOf('Noviembre')).toEqual([
      {
        player1: 'Mateu Rodriguez',
        player2: 'Alejandro Rodriguez',
        score: '9-4',
        date: '2026-11-10',
        dispute: {
          by: 'Alejandro Rodriguez',
          date: '2026-12-01',
          comment: 'Fue 9-6'
        }
      }
    ]);
    expect(await storedKeys('Noviembre', 0)).toEqual([
      ['player1', 'player2', 'score', 'date', 'dispute'],
      ['by', 'date', 'comment']
    ]);
    const { message, author } = update.mock.calls[0][1];
    expect(typeof message === 'function' && message(await stored())).toBe(
      'Dispute: Mateu Rodriguez 9-4 Alejandro Rodriguez (Noviembre, div 1) by Alejandro Rodriguez'
    );
    expect(author).toEqual({ name: 'Alejandro Rodriguez' });
    expect(updateTag).toHaveBeenCalledWith(LEAGUE_TAG);
  });

  it('does not let somebody outside the match put it under review', async () => {
    signIn(JAVIER);

    expect(await disputeResult(undefined, reviewForm())).toEqual({
      ok: false,
      error: 'Solo los jugadores del partido pueden marcarlo para revisión'
    });
    expect(await stored()).toEqual(league);
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('does not let a player review a past month', async () => {
    signIn(ALEJANDRO);
    await store(
      league.map((month) => ({
        ...month,
        monthData: [
          {
            ...month.monthData[0],
            matches: [
              {
                player1: 'Javier Salinas',
                player2: 'Alejandro Rodriguez',
                score: '9-0'
              }
            ]
          }
        ]
      }))
    );

    expect(
      await disputeResult(
        undefined,
        reviewForm({ month: 'Octubre', player2: 'Javier Salinas' })
      )
    ).toEqual({
      ok: false,
      error: 'Solo se pueden revisar resultados del mes en curso'
    });
  });

  it('does not touch an archived season', async () => {
    signIn(ALEJANDRO);

    expect(
      await disputeResult(undefined, reviewForm({ season: '2025' }))
    ).toEqual({ ok: false, error: 'Esa temporada ya está cerrada' });
  });

  it('needs the match', async () => {
    signIn(ALEJANDRO);

    expect(await disputeResult(undefined, reviewForm({ player1: '' }))).toEqual(
      { ok: false, error: 'Faltan datos del partido' }
    );
  });

  it('is resolved when the admin corrects the result', async () => {
    signIn(JAVIER);
    await store(underReview);

    await expect(
      saveResult(
        undefined,
        result({ player1: 'Mateu Rodriguez', player2: 'Alejandro Rodriguez' })
      )
    ).rejects.toThrow('redirect');

    expect(await matchesOf('Noviembre')).toEqual([
      {
        player1: 'Mateu Rodriguez',
        player2: 'Alejandro Rodriguez',
        score: '9-6',
        date: '2026-11-29',
        reportedBy: 'Mateu Rodriguez'
      }
    ]);
  });
});

describe('resolveDispute', () => {
  it('lets the admin accept the result and commits it in his name', async () => {
    signIn(JAVIER);
    await store(underReview);
    const update = jest.spyOn(FileStore.prototype as LeagueStore, 'update');

    expect(await resolveDispute(undefined, reviewForm())).toEqual({ ok: true });

    expect(await matchesOf('Noviembre')).toEqual([
      {
        player1: 'Mateu Rodriguez',
        player2: 'Alejandro Rodriguez',
        score: '9-4',
        date: '2026-11-10',
        reportedBy: 'Mateu Rodriguez'
      }
    ]);
    const { message, author } = update.mock.calls[0][1];
    expect(typeof message === 'function' && message(await stored())).toBe(
      'Resolve dispute: Mateu Rodriguez 9-4 Alejandro Rodriguez (Noviembre, div 1)'
    );
    expect(author).toEqual({ name: 'Javier Salinas' });
    expect(updateTag).toHaveBeenCalledWith(LEAGUE_TAG);
  });

  it('does not let a player accept it', async () => {
    signIn(ALEJANDRO);
    await store(underReview);

    expect(await resolveDispute(undefined, reviewForm())).toEqual({
      ok: false,
      error: 'Solo el admin puede dar por bueno un resultado'
    });
    expect(await stored()).toEqual(underReview);
  });

  it('says when the result is not under review', async () => {
    signIn(JAVIER);

    expect(await resolveDispute(undefined, reviewForm())).toEqual({
      ok: false,
      error: 'Ese partido no está en revisión'
    });
  });

  it('asks to sign in first and does not touch an archived season', async () => {
    expect(await resolveDispute(undefined, reviewForm())).toEqual({
      ok: false,
      error: 'Tienes que entrar'
    });
    signIn(JAVIER);
    expect(
      await resolveDispute(undefined, reviewForm({ season: '2025' }))
    ).toEqual({ ok: false, error: 'Esa temporada ya está cerrada' });
  });
});

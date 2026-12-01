import {
  namesNotInLeague,
  readPlayerList,
  toPlayersEnv
} from '@/league/playerList';
import { parsePlayers } from '@/league/players';
import { League } from '@/league/types';

const entry = (fields: Record<string, unknown>) => ({
  phone: '',
  email: '',
  admin: false,
  division: '1 (Mayo 2025)',
  ...fields
});

const read = (entries: unknown[]) => readPlayerList(JSON.stringify(entries));

describe('readPlayerList', () => {
  it('indexes the players with a phone by their normalized phone', () => {
    const list = read([
      entry({ name: 'Ana', phone: '600 11 12 22', admin: true }),
      entry({ name: 'Bea', phone: '+33 6 12 34 56 78', email: 'bea@x.com' })
    ]);

    expect(list.players).toStrictEqual(
      new Map([
        ['+34600111222', { name: 'Ana', admin: true }],
        ['+33612345678', { name: 'Bea', email: 'bea@x.com', admin: false }]
      ])
    );
    expect(list.problems).toEqual([]);
  });

  it('skips and counts the players without a phone', () => {
    const list = read([
      entry({ name: 'Ana', phone: '600111222' }),
      entry({ name: 'Bea' }),
      entry({ name: 'Carla', phone: '  ' })
    ]);

    expect([...list.players.keys()]).toEqual(['+34600111222']);
    expect(list.withoutPhone).toBe(2);
  });

  it('reports invalid phones by player name', () => {
    const list = read([entry({ name: 'Ana', phone: '12345' })]);

    expect(list.players.size).toBe(0);
    expect(list.problems).toEqual(['Teléfono no válido: Ana']);
  });

  it('reports the players that share a phone', () => {
    const list = read([
      entry({ name: 'Ana', phone: '600111222' }),
      entry({ name: 'Bea', phone: '+34 600 11 12 22' }),
      entry({ name: 'Carla', phone: '0034600111222' }),
      entry({ name: 'Dani', phone: '600333444' })
    ]);

    expect(list.problems).toEqual(['Teléfono repetido: Ana, Bea, Carla']);
  });

  it.each([
    ['a player without name', { phone: '600111222' }, 'Datos no válidos: #1'],
    [
      'a non boolean admin',
      { name: 'Ana', phone: '600111222', admin: 'yes' },
      'Datos no válidos: Ana'
    ],
    [
      'a non text phone',
      { name: 'Ana', phone: 600111222 },
      'Datos no válidos: Ana'
    ]
  ])('reports %s', (_, fields, problem) => {
    expect(read([fields]).problems).toEqual([problem]);
  });

  it.each([
    ['an object instead of a list', '{}'],
    ['text that is not JSON', '[']
  ])('reports %s', (_, json) => {
    expect(readPlayerList(json).problems).toEqual([
      'Tiene que ser una lista [{name, phone, email?, admin?}]'
    ]);
  });
});

describe('toPlayersEnv', () => {
  it('writes the compact PLAYERS value that the app reads back', () => {
    const players = new Map([
      ['+34600111222', { name: 'Ana', admin: true }],
      ['+33612345678', { name: 'Bea', email: 'bea@x.com', admin: false }]
    ]);

    const env = toPlayersEnv(players);

    expect(env).toBe(
      '{"+34600111222":{"name":"Ana","admin":true},"+33612345678":{"name":"Bea","email":"bea@x.com"}}'
    );
    expect(parsePlayers(env)).toStrictEqual(players);
  });
});

describe('namesNotInLeague', () => {
  const season = (players: string[]): League => [
    {
      month: 'Mayo',
      monthData: [{ division: '1', players, matches: [] }]
    }
  ];

  it('lists the players that are in no season', () => {
    const players = new Map([
      ['+34600111222', { name: 'Ana', admin: false }],
      ['+34600333444', { name: 'Bea', admin: false }],
      ['+34600555666', { name: 'Javi Compos', admin: false }]
    ]);

    expect(
      namesNotInLeague(players, [season(['Ana']), season(['Bea', 'Carla'])])
    ).toEqual(['Javi Compos']);
  });
});

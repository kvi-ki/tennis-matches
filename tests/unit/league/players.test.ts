import { parsePlayers } from '@/league/players';

describe('parsePlayers', () => {
  it('indexes the players by their normalized phone', () => {
    const players = parsePlayers(
      JSON.stringify({
        '600 11 12 22': {
          name: 'Javier Salinas',
          email: 'j@x.com',
          admin: true
        },
        '+33 6 12 34 56 78': { name: 'Joan Real', email: 'joan@x.com' }
      })
    );

    expect(players).toEqual(
      new Map([
        [
          '+34600111222',
          { name: 'Javier Salinas', email: 'j@x.com', admin: true }
        ],
        [
          '+33612345678',
          { name: 'Joan Real', email: 'joan@x.com', admin: false }
        ]
      ])
    );
  });

  it('accepts players without email', () => {
    const players = parsePlayers(
      JSON.stringify({
        '600111222': { name: 'Ana' },
        '600333444': { name: 'Bea', email: '' }
      })
    );

    expect([...players.values()]).toStrictEqual([
      { name: 'Ana', admin: false },
      { name: 'Bea', admin: false }
    ]);
  });

  it('fails when two keys are the same phone', () => {
    const json = JSON.stringify({
      '600 11 12 22': { name: 'Ana', email: 'a@x.com' },
      '+34600111222': { name: 'Bea', email: 'b@x.com' }
    });

    expect(() => parsePlayers(json)).toThrow(
      'PLAYERS: "600 11 12 22" y "+34600111222" son el mismo teléfono (+34600111222)'
    );
  });

  it('fails on a phone that is not valid', () => {
    const json = JSON.stringify({ '12345': { name: 'Ana', email: 'a@x.com' } });

    expect(() => parsePlayers(json)).toThrow(
      'PLAYERS: "12345" no es un teléfono válido'
    );
  });

  it.each([
    ['a player without name', { '600111222': { email: 'a@x.com' } }],
    ['a player with an empty name', { '600111222': { name: ' ' } }],
    ['a non text email', { '600111222': { name: 'Ana', email: true } }],
    [
      'a non boolean admin',
      { '600111222': { name: 'Ana', email: 'a@x.com', admin: 'yes' } }
    ],
    ['a list instead of an object', [{ name: 'Ana', email: 'a@x.com' }]]
  ])('fails on %s', (_, config) => {
    expect(() => parsePlayers(JSON.stringify(config))).toThrow(/^PLAYERS: /);
  });

  it('fails on text that is not JSON', () => {
    expect(() => parsePlayers('{')).toThrow(/^PLAYERS: /);
  });
});

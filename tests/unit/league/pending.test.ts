import { pendingOpponents } from '@/league/pending';
import { League } from '@/league/types';

const league: League = [
  {
    month: 'Octubre',
    monthData: [
      {
        division: '1',
        players: ['Ana', 'Bea', 'Carla'],
        matches: []
      }
    ]
  },
  {
    month: 'Noviembre',
    monthData: [
      {
        division: '1',
        players: ['Ana', 'Bea', 'Carla', 'Dani'],
        matches: [
          { player1: 'Ana', player2: 'Bea', score: '9-3' },
          { player1: 'Dani', player2: 'Ana', score: '9-8 - (10-6)' },
          { player1: 'Ana', player2: 'Carla', score: '' }
        ]
      },
      { division: '2', players: ['Eva', 'Fina'], matches: [] }
    ]
  }
];

describe('pendingOpponents', () => {
  it('lists the rivals of the current month the player has not played, in either order', () => {
    expect(pendingOpponents(league, 'Bea')).toEqual(['Carla', 'Dani']);
  });

  it('keeps a rival whose match has no result yet', () => {
    expect(pendingOpponents(league, 'Ana')).toEqual(['Carla']);
  });

  it('looks in the division of the player', () => {
    expect(pendingOpponents(league, 'Eva')).toEqual(['Fina']);
  });

  it('is empty for a player who is not in the current month', () => {
    expect(pendingOpponents(league, 'Zoe')).toEqual([]);
  });

  it('is empty when there is no month yet', () => {
    expect(pendingOpponents([], 'Ana')).toEqual([]);
  });
});

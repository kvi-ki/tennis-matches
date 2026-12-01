import {
  homeHref,
  matchesHref,
  monthLabel,
  monthOptions,
  playerHref,
  playerScope,
  selectDivision,
  viewParams
} from '@/components/navigation';
import { Season } from '@/league/seasons';
import season2025 from '../../../public/leagueData-2025.json';
import season2026 from '../../../public/leagueData.json';

const history: Season[] = [
  { id: '2025', months: season2025, current: false },
  { id: '2026', months: season2026, current: true }
];

describe('viewParams', () => {
  it('takes the first value of each known search param', () => {
    expect(
      viewParams({ t: '2025', mes: ['Octubre', 'Mayo'], div: '2', ver: 'x' })
    ).toEqual({ t: '2025', mes: 'Octubre', div: '2' });
  });
});

describe('selectDivision', () => {
  const selected = (params: { t?: string; mes?: string; div?: string }) => {
    const selection = selectDivision(history, params);
    return [
      selection?.season.id,
      selection?.month.month,
      selection?.division.division
    ];
  };

  it('defaults to division 1 of the last month of the current season', () => {
    expect(selected({})).toEqual(['2026', 'Noviembre', '1']);
  });

  it('selects the requested season, month and division', () => {
    expect(selected({ t: '2025', mes: 'Septiembre', div: '11' })).toEqual([
      '2025',
      'Septiembre',
      '11'
    ]);
    expect(selected({ mes: 'Octubre', div: '2' })).toEqual([
      '2026',
      'Octubre',
      '2'
    ]);
  });

  it('falls back to the current season, the last month and the first division', () => {
    expect(selected({ t: '1999', mes: 'Mayo' })).toEqual(['2026', 'Mayo', '1']);
    expect(selected({ t: '2025', mes: 'Agosto' })).toEqual([
      '2025',
      'Noviembre',
      '1'
    ]);
    expect(selected({ mes: 'Septiembre', div: '99' })).toEqual([
      '2026',
      'Noviembre',
      '1'
    ]);
  });

  describe('for a signed-in player', () => {
    const selectedFor = (
      player: string,
      params: { t?: string; mes?: string; div?: string } = {}
    ) => {
      const selection = selectDivision(history, params, player);
      return [selection?.month.month, selection?.division.division];
    };

    it('opens the division the player plays in that month', () => {
      expect(selectedFor('Marc Ramon')).toEqual(['Noviembre', '6']);
      expect(selectedFor('Marc Ramon', { mes: 'Octubre' })).toEqual([
        'Octubre',
        '7'
      ]);
    });

    it('opens the requested division over the player division', () => {
      expect(selectedFor('Marc Ramon', { div: '3' })).toEqual([
        'Noviembre',
        '3'
      ]);
    });

    it('opens division 1 when the player does not play that month', () => {
      expect(selectedFor('Guillem Riba', { mes: 'Octubre' })).toEqual([
        'Octubre',
        '6'
      ]);
      expect(selectedFor('Guillem Riba')).toEqual(['Noviembre', '1']);
    });
  });

  it('falls back to the latest season with months when the current one is empty', () => {
    const newSeason: Season[] = [
      { ...history[1], current: false },
      { id: '2027', months: [], current: true }
    ];

    expect(selectDivision(newSeason, {})?.season.id).toBe('2026');
  });

  it('selects nothing without any month', () => {
    expect(
      selectDivision([{ id: '2026', months: [], current: true }], {})
    ).toBeUndefined();
  });
});

describe('monthOptions', () => {
  it('lists every month of every season, newest first, keeping the division when it exists', () => {
    const selection = selectDivision(history, { mes: 'Noviembre', div: '11' })!;

    const groups = monthOptions(history, selection);

    expect(groups.map((group) => group.label)).toEqual(['2026', '2025']);
    expect(groups[0].options.slice(0, 2)).toEqual([
      { label: 'Noviembre 2026', href: '/?t=2026&mes=Noviembre&div=11' },
      { label: 'Octubre 2026', href: '/?t=2026&mes=Octubre&div=11' }
    ]);
    expect(groups[0].options[groups[0].options.length - 1]).toEqual({
      label: 'Febrero 2026',
      href: '/?t=2026&mes=Febrero&div=11'
    });
    expect(groups[1].options.map((option) => option.href)).toContain(
      '/?t=2025&mes=Mayo'
    );
  });
});

describe('hrefs', () => {
  it('keeps only the params that are set', () => {
    expect(homeHref({ t: '2025', mes: 'Noviembre', div: '1' })).toBe(
      '/?t=2025&mes=Noviembre&div=1'
    );
    expect(homeHref({})).toBe('/');
    expect(matchesHref({ t: '2026', mes: 'Mayo' })).toBe(
      '/partidos?t=2026&mes=Mayo'
    );
  });

  it('encodes the player name in the path and the scope in the query', () => {
    expect(playerHref('Daniel Meroño')).toBe('/jugador/Daniel%20Mero%C3%B1o');
    expect(playerHref('Javier Salinas', 'all')).toBe(
      '/jugador/Javier%20Salinas?ver=todo'
    );
  });

  it('reads the player scope from the query, this season by default', () => {
    expect(playerScope({ ver: 'todo' })).toBe('all');
    expect(playerScope({})).toBe('season');
    expect(playerScope({ ver: 'otro' })).toBe('season');
  });

  it('labels a month with its season', () => {
    expect(monthLabel('2025', 'Octubre')).toBe('Octubre 2025');
  });
});

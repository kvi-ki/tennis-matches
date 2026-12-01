import { render, screen, within } from '@testing-library/react';
import DivisionChart from '@/components/DivisionChart';
import FormCard from '@/components/FormCard';
import MonthlyResultsChart from '@/components/MonthlyResultsChart';
import { DivisionSummary, Form, MonthlyRow } from '@/league/playerStats';

const MONTHS = ['Sep', 'Oct', 'Nov', 'Dic', 'Ene', 'Feb', 'Mar', 'Abr'];

const months = (
  rows: Partial<Pick<MonthlyRow, 'division' | 'position' | 'pg' | 'pp'>>[]
): MonthlyRow[] =>
  rows.map((row, index) => {
    const pg = row.pg ?? 0;
    const pp = row.pp ?? 0;
    return {
      seasonId: '2025',
      month: `Mes ${index}`,
      label: `${MONTHS[index % MONTHS.length]} ${25 + Math.floor(index / MONTHS.length)}`,
      division: row.division ?? 1,
      position: row.position ?? 1,
      pg,
      pp,
      dif: (pg - pp) * 3
    };
  });

const marcRamon = months([
  { division: 11, pg: 2, pp: 1 },
  { division: 10, pg: 3, pp: 1 },
  { division: 9, pg: 1, pp: 2 },
  { division: 9, pg: 3, pp: 0 },
  { division: 7, pg: 0, pp: 3 },
  { division: 8, pg: 3, pp: 0 },
  { division: 7, pg: 3, pp: 1 },
  { division: 6, pg: 0, pp: 1 }
]);

const marcRamonSummary: DivisionSummary = {
  first: 11,
  last: 6,
  ups: 5,
  downs: 1,
  changed: true
};

const always = (division: number): DivisionSummary => ({
  first: division,
  last: division,
  ups: 0,
  downs: 0,
  changed: false
});

const circles = (chart: HTMLElement) => [
  ...chart.querySelectorAll<SVGCircleElement>('circle')
];

const number = (element: Element, attribute: string) =>
  Number(element.getAttribute(attribute));

const visibleLabels = (chart: HTMLElement, labels: string[]) =>
  labels.filter((label) => within(chart).queryByText(label));

describe('FormCard', () => {
  const form = (overrides: Partial<Form>): Form => ({
    last: ['L', 'W', 'W'],
    current: { result: 'W', count: 2 },
    bestWinStreak: 2,
    ...overrides
  });

  const chips = () =>
    within(screen.getByRole('list', { name: /Últimos partidos/ })).getAllByRole(
      'listitem'
    );

  it('shows the last matches, oldest first so the newest is on the right', () => {
    render(<FormCard form={form({ last: ['W', 'W', 'L', 'W'] })} />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'Forma' })
    ).toBeInTheDocument();
    expect(chips().map((chip) => chip.textContent)).toEqual([
      'VVictoria',
      'VVictoria',
      'DDerrota',
      'VVictoria'
    ]);
  });

  it('tells wins from losses by colour as well as by letter', () => {
    render(<FormCard form={form({ last: ['W', 'L'] })} />);

    const [win, loss] = chips();
    expect(win).toHaveClass('bg-green-100', 'text-green-800');
    expect(loss).toHaveClass('bg-red-100', 'text-red-700');
  });

  it('names the current and the best winning streaks', () => {
    render(
      <FormCard
        form={form({ current: { result: 'W', count: 4 }, bestWinStreak: 7 })}
      />
    );

    expect(screen.getByText('Racha actual:').parentElement).toHaveTextContent(
      'Racha actual: 4 victorias'
    );
    expect(screen.getByText('Mejor racha:').parentElement).toHaveTextContent(
      'Mejor racha: 7 victorias'
    );
  });

  it('uses the singular for a streak of one', () => {
    render(
      <FormCard
        form={form({ current: { result: 'L', count: 1 }, bestWinStreak: 1 })}
      />
    );

    expect(screen.getByText('Racha actual:').parentElement).toHaveTextContent(
      'Racha actual: 1 derrota'
    );
    expect(screen.getByText('Mejor racha:').parentElement).toHaveTextContent(
      'Mejor racha: 1 victoria'
    );
  });

  it('names a losing streak in the plural', () => {
    render(<FormCard form={form({ current: { result: 'L', count: 3 } })} />);

    expect(screen.getByText('Racha actual:').parentElement).toHaveTextContent(
      'Racha actual: 3 derrotas'
    );
  });

  it('is hidden without matches', () => {
    const { container } = render(
      <FormCard form={{ last: [], current: undefined, bestWinStreak: 0 }} />
    );

    expect(container).toBeEmptyDOMElement();
  });
});

describe('DivisionChart', () => {
  const chart = () => screen.getByRole('img');

  it('draws one point a month with the summary as its description', () => {
    render(<DivisionChart monthly={marcRamon} summary={marcRamonSummary} />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'Evolución de división' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: 'División de cada mes, la 1 arriba',
        description: 'De la 11 a la 6 en 8 meses · 5 ascensos, 1 descenso'
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText('De la 11 a la 6 en 8 meses · 5 ascensos, 1 descenso')
    ).toBeVisible();
    expect(circles(chart())).toHaveLength(8);
  });

  it('colours each month by whether it won more than it lost', () => {
    render(
      <DivisionChart
        monthly={months([
          { division: 3, pg: 2, pp: 1 },
          { division: 2, pg: 1, pp: 2 },
          { division: 2, pg: 1, pp: 1 },
          { division: 2 }
        ])}
        summary={{ first: 3, last: 2, ups: 1, downs: 0, changed: true }}
      />
    );

    expect(
      circles(chart()).map((point) => point.getAttribute('class'))
    ).toEqual([
      expect.stringContaining('fill-green-600'),
      expect.stringContaining('fill-red-600'),
      expect.stringContaining('fill-gray-400'),
      expect.stringContaining('fill-gray-400')
    ]);
  });

  it('puts the first division at the top', () => {
    render(
      <DivisionChart
        monthly={months([{ division: 6 }, { division: 1 }])}
        summary={{ first: 6, last: 1, ups: 1, downs: 0, changed: true }}
      />
    );

    const [sixth, first] = circles(chart());
    expect(number(first, 'cy')).toBeLessThan(number(sixth, 'cy'));
    expect(within(chart()).getByText('Div 1')).toBeInTheDocument();
    expect(within(chart()).getByText('Div 6')).toBeInTheDocument();
  });

  it('only counts the moves that happened', () => {
    render(
      <DivisionChart
        monthly={months([{ division: 9 }, { division: 10 }])}
        summary={{ first: 9, last: 10, ups: 0, downs: 1, changed: true }}
      />
    );

    expect(
      screen.getByText('De la 9 a la 10 en 2 meses · 1 descenso')
    ).toBeInTheDocument();
  });

  it('says the player is back where they started', () => {
    render(
      <DivisionChart
        monthly={months([{ division: 6 }, { division: 5 }, { division: 6 }])}
        summary={{ first: 6, last: 6, ups: 1, downs: 1, changed: true }}
      />
    );

    expect(
      screen.getByText('Sigue en la 6 · 1 ascenso, 1 descenso')
    ).toBeInTheDocument();
  });

  it('follows the position, first at the top, when the division never changed', () => {
    render(
      <DivisionChart
        monthly={months([{ position: 3 }, { position: 1 }, { position: 2 }])}
        summary={always(1)}
      />
    );

    expect(
      screen.getByRole('heading', { level: 2, name: 'Evolución de posición' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: 'Posición en la división cada mes, el 1º arriba',
        description: 'Siempre en la División 1 · mejor puesto 1º'
      })
    ).toBeInTheDocument();
    const [third, first, second] = circles(chart());
    expect(number(first, 'cy')).toBeLessThan(number(second, 'cy'));
    expect(number(second, 'cy')).toBeLessThan(number(third, 'cy'));
    expect(within(chart()).getByText('1º')).toBeInTheDocument();
    expect(within(chart()).getByText('3º')).toBeInTheDocument();
  });

  it('thins the month labels when there are many, keeping the first and the last', () => {
    const many = months(Array.from({ length: 11 }, () => ({ division: 1 })));
    render(<DivisionChart monthly={many} summary={always(1)} />);

    const labels = many.map(({ label }) => label);
    const shown = visibleLabels(chart(), labels);
    expect(shown.length).toBeLessThan(labels.length);
    expect(shown[0]).toBe(labels[0]);
    expect(shown[shown.length - 1]).toBe(labels[labels.length - 1]);
  });

  it('labels every month when there are few', () => {
    render(
      <DivisionChart
        monthly={marcRamon.slice(0, 5)}
        summary={marcRamonSummary}
      />
    );

    const labels = marcRamon.slice(0, 5).map(({ label }) => label);
    expect(visibleLabels(chart(), labels)).toEqual(labels);
  });

  it('is hidden with a single month, as one point is not a line', () => {
    const { container } = render(
      <DivisionChart monthly={marcRamon.slice(0, 1)} summary={always(11)} />
    );

    expect(container).toBeEmptyDOMElement();
  });
});

describe('MonthlyResultsChart', () => {
  const chart = () =>
    screen.getByRole('img', { name: 'Partidos ganados y perdidos cada mes' });

  const bars = (colour: 'green' | 'red') => [
    ...chart().querySelectorAll<SVGRectElement>(`rect.fill-${colour}-600`)
  ];

  const bottom = (bar: SVGRectElement) =>
    number(bar, 'y') + number(bar, 'height');

  it('sums up the wins and losses as its description', () => {
    render(<MonthlyResultsChart monthly={marcRamon} />);

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Ganados y perdidos por mes'
      })
    ).toBeInTheDocument();
    expect(chart()).toHaveAccessibleDescription(
      'Ganó 15 y perdió 9 en 8 meses'
    );
    expect(screen.getByText('Ganó 15 y perdió 9 en 8 meses')).toBeVisible();
  });

  it('draws a bar for each month with wins and with losses', () => {
    render(<MonthlyResultsChart monthly={marcRamon} />);

    expect(bars('green')).toHaveLength(6);
    expect(bars('red')).toHaveLength(6);
  });

  it('grows wins up and losses down from the same baseline', () => {
    render(
      <MonthlyResultsChart
        monthly={months([
          { pg: 3, pp: 1 },
          { pg: 1, pp: 2 }
        ])}
      />
    );

    const [threeWins, oneWin] = bars('green');
    const [oneLoss, twoLosses] = bars('red');
    const baseline = bottom(threeWins);
    expect(bottom(oneWin)).toBe(baseline);
    expect(number(oneLoss, 'y')).toBe(baseline);
    expect(number(twoLosses, 'y')).toBe(baseline);
    expect(number(threeWins, 'height')).toBeCloseTo(
      3 * number(oneWin, 'height')
    );
    expect(number(twoLosses, 'height')).toBeCloseTo(
      2 * number(oneLoss, 'height')
    );
  });

  it('marks the scale in whole matches', () => {
    render(<MonthlyResultsChart monthly={months([{ pg: 2, pp: 1 }])} />);

    for (const tick of ['2', '1', '0']) {
      expect(within(chart()).getAllByText(tick).length).toBeGreaterThan(0);
    }
    expect(within(chart()).queryByText('0.5')).not.toBeInTheDocument();
  });

  it('labels the months under the bars', () => {
    render(<MonthlyResultsChart monthly={marcRamon.slice(0, 3)} />);

    expect(visibleLabels(chart(), ['Sep 25', 'Oct 25', 'Nov 25'])).toEqual([
      'Sep 25',
      'Oct 25',
      'Nov 25'
    ]);
  });

  it('is hidden when no match was played', () => {
    const { container } = render(
      <MonthlyResultsChart monthly={months([{}, {}])} />
    );

    expect(container).toBeEmptyDOMElement();
  });
});

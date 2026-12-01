import { DivisionSummary, MonthlyRow } from '@/league/playerStats';
import Card from './Card';
import { countOf, integerTicks } from './chartScale';
import MonthChart, { CHART } from './MonthChart';

type Props = { monthly: MonthlyRow[]; summary: DivisionSummary | undefined };

const HEIGHT = 150;
const PLOT_BOTTOM = HEIGHT - 26;

export default function DivisionChart({ monthly, summary }: Props) {
  if (monthly.length < 2 || !summary) return null;

  const mode = summary.changed ? byDivision : byPosition;
  const values = monthly.map(mode.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const y = (value: number) =>
    max === min
      ? (CHART.top + PLOT_BOTTOM) / 2
      : CHART.top + ((value - min) / (max - min)) * (PLOT_BOTTOM - CHART.top);

  return (
    <Card title={mode.title} icon="📈">
      <MonthChart
        title={mode.description}
        summary={mode.summary(summary, monthly)}
        height={HEIGHT}
        ticks={integerTicks(min, max, 5).map((value) => ({
          y: y(value),
          label: mode.tick(value)
        }))}
        labels={monthly.map(({ label }) => label)}
      >
        {(band) => (
          <>
            <path
              d={monthly
                .map((row, index) =>
                  index === 0
                    ? `M ${band.center(0)} ${y(values[0])}`
                    : `H ${band.start(index)} V ${y(values[index])}`
                )
                .concat(`H ${band.center(monthly.length - 1)}`)
                .join(' ')}
              fill="none"
              strokeWidth={2}
              strokeLinejoin="round"
              className="stroke-blue-600"
            />
            {monthly.map((row, index) => (
              <circle
                key={`${row.seasonId}-${row.month}`}
                cx={band.center(index)}
                cy={y(values[index])}
                r={5}
                strokeWidth={2}
                className={`stroke-white ${pointColor(row)}`}
              >
                <title>{`${row.label}: ${mode.point(row)}, ${row.pg}-${row.pp}`}</title>
              </circle>
            ))}
          </>
        )}
      </MonthChart>
    </Card>
  );
}

const byDivision = {
  title: 'Evolución de división',
  description: 'División de cada mes, la 1 arriba',
  value: (row: MonthlyRow) => row.division,
  tick: (division: number) => `Div ${division}`,
  point: (row: MonthlyRow) => `División ${row.division}`,
  summary: (summary: DivisionSummary, monthly: MonthlyRow[]) => {
    const moves = [
      summary.ups && countOf(summary.ups, 'ascenso', 'ascensos'),
      summary.downs && countOf(summary.downs, 'descenso', 'descensos')
    ].filter(Boolean);
    const path =
      summary.first === summary.last
        ? `Sigue en la ${summary.last}`
        : `De la ${summary.first} a la ${summary.last} en ${countOf(monthly.length, 'mes', 'meses')}`;
    return `${path} · ${moves.join(', ')}`;
  }
};

const byPosition = {
  title: 'Evolución de posición',
  description: 'Posición en la división cada mes, el 1º arriba',
  value: (row: MonthlyRow) => row.position,
  tick: (position: number) => `${position}º`,
  point: (row: MonthlyRow) => `${row.position}º`,
  summary: (summary: DivisionSummary, monthly: MonthlyRow[]) =>
    `Siempre en la División ${summary.last} · mejor puesto ${Math.min(...monthly.map(({ position }) => position))}º`
};

const pointColor = ({ pg, pp }: MonthlyRow) =>
  pg > pp ? 'fill-green-600' : pp > pg ? 'fill-red-600' : 'fill-gray-400';

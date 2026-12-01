import { MonthlyRow } from '@/league/playerStats';
import Card from './Card';
import { countOf } from './chartScale';
import MonthChart, { CHART } from './MonthChart';

type Props = { monthly: MonthlyRow[] };

const HEIGHT = 170;
const PLOT_BOTTOM = HEIGHT - 26;
const MAX_INTERVALS = 6;
const MAX_BAR_WIDTH = 24;

export default function MonthlyResultsChart({ monthly }: Props) {
  const won = sum(monthly.map(({ pg }) => pg));
  const lost = sum(monthly.map(({ pp }) => pp));
  if (won + lost === 0) return null;

  const mostWon = Math.max(...monthly.map(({ pg }) => pg));
  const mostLost = Math.max(...monthly.map(({ pp }) => pp));
  const step = Math.max(1, Math.ceil((mostWon + mostLost) / MAX_INTERVALS));
  const top = Math.ceil(mostWon / step) * step;
  const bottom = Math.ceil(mostLost / step) * step;
  const unit = (PLOT_BOTTOM - CHART.top) / (top + bottom);
  const baseline = CHART.top + top * unit;
  const ticks = [
    ...steps(top, step).map((value) => ({
      y: baseline - value * unit,
      label: `${value}`
    })),
    ...steps(bottom, step)
      .filter((value) => value > 0)
      .map((value) => ({ y: baseline + value * unit, label: `${value}` }))
  ];

  return (
    <Card title="Ganados y perdidos por mes" icon="⚖️">
      <MonthChart
        title="Partidos ganados y perdidos cada mes"
        summary={`Ganó ${won} y perdió ${lost} en ${countOf(monthly.length, 'mes', 'meses')}`}
        height={HEIGHT}
        ticks={ticks}
        labels={monthly.map(({ label }) => label)}
        legend={<Legend />}
      >
        {(band) => {
          const width = Math.min(MAX_BAR_WIDTH, band.width * 0.6);
          return (
            <>
              {monthly.map((row, index) => {
                const x = band.center(index) - width / 2;
                return (
                  <g key={`${row.seasonId}-${row.month}`}>
                    {row.pg > 0 && (
                      <rect
                        x={x}
                        y={baseline - row.pg * unit}
                        width={width}
                        height={row.pg * unit}
                        className="fill-green-600"
                      >
                        <title>{`${row.label}: ${countOf(row.pg, 'ganado', 'ganados')}`}</title>
                      </rect>
                    )}
                    {row.pp > 0 && (
                      <rect
                        x={x}
                        y={baseline}
                        width={width}
                        height={row.pp * unit}
                        className="fill-red-600"
                      >
                        <title>{`${row.label}: ${countOf(row.pp, 'perdido', 'perdidos')}`}</title>
                      </rect>
                    )}
                  </g>
                );
              })}
              <line
                x1={CHART.left}
                x2={CHART.right}
                y1={baseline}
                y2={baseline}
                className="stroke-gray-400"
              />
            </>
          );
        }}
      </MonthChart>
    </Card>
  );
}

function Legend() {
  return (
    <p aria-hidden="true" className="mt-2 flex gap-4 text-xs text-gray-600">
      <span className="flex items-center gap-1">
        <span className="size-3 rounded-sm bg-green-600" />
        Ganados
      </span>
      <span className="flex items-center gap-1">
        <span className="size-3 rounded-sm bg-red-600" />
        Perdidos
      </span>
    </p>
  );
}

const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);

const steps = (to: number, step: number) =>
  Array.from({ length: to / step + 1 }, (_, index) => index * step);

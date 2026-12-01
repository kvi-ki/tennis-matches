import { useId } from 'react';
import { bands, labelIndexes } from './chartScale';

export const CHART = { width: 320, left: 44, right: 312, top: 10 };

const MAX_LABELS = 6;

export type Tick = { y: number; label: string };

export type ChartProps = {
  title: string;
  summary: string;
  height: number;
  ticks: Tick[];
  labels: string[];
  children: (band: ReturnType<typeof bands>) => React.ReactNode;
  legend?: React.ReactNode;
};

export default function MonthChart({
  title,
  summary,
  height,
  ticks,
  labels,
  children,
  legend
}: ChartProps) {
  const id = useId();
  const band = bands(labels.length, CHART.left, CHART.right);
  return (
    <div className="px-4 pb-4">
      <svg
        role="img"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-summary`}
        viewBox={`0 0 ${CHART.width} ${height}`}
        className="mx-auto block w-full max-w-md overflow-visible text-[12px] sm:text-[10px]"
      >
        <title id={`${id}-title`}>{title}</title>
        {ticks.map((tick) => (
          <g key={`${tick.label}-${tick.y}`}>
            <line
              x1={CHART.left}
              x2={CHART.right}
              y1={tick.y}
              y2={tick.y}
              className="stroke-gray-100"
            />
            <text
              x={CHART.left - 6}
              y={tick.y}
              textAnchor="end"
              dominantBaseline="middle"
              className="fill-gray-500 tabular-nums"
            >
              {tick.label}
            </text>
          </g>
        ))}
        {children(band)}
        {labelIndexes(labels.length, MAX_LABELS).map((index) => (
          <text
            key={index}
            x={band.center(index)}
            y={height - 4}
            textAnchor="middle"
            className="fill-gray-500"
          >
            {labels[index]}
          </text>
        ))}
      </svg>
      {legend}
      <p id={`${id}-summary`} className="mt-2 text-sm text-gray-700">
        {summary}
      </p>
    </div>
  );
}

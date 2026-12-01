export const countOf = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

export const labelIndexes = (count: number, maxLabels: number): number[] => {
  const every = Math.ceil(count / maxLabels);
  const last = count - 1;
  return Array.from({ length: count }, (_, index) => index).filter(
    (index) => index === last || (index % every === 0 && last - index >= every)
  );
};

export const integerTicks = (
  min: number,
  max: number,
  maxIntervals: number
): number[] => {
  const step = Math.max(1, Math.ceil((max - min) / maxIntervals));
  const ticks: number[] = [];
  for (let tick = min; tick < max; tick += step) ticks.push(tick);
  return [...ticks, max];
};

export const bands = (count: number, left: number, right: number) => {
  const width = (right - left) / count;
  return {
    width,
    start: (index: number) => left + index * width,
    center: (index: number) => left + (index + 0.5) * width
  };
};

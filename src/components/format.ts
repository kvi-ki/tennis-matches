export const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`);

export const difColor = (value: number) =>
  value > 0 ? 'text-green-700' : value < 0 ? 'text-red-700' : 'text-gray-600';

import {
  bands,
  countOf,
  integerTicks,
  labelIndexes
} from '@/components/chartScale';

describe('countOf', () => {
  it('uses the singular for one and the plural otherwise', () => {
    expect(countOf(1, 'victoria', 'victorias')).toBe('1 victoria');
    expect(countOf(0, 'victoria', 'victorias')).toBe('0 victorias');
    expect(countOf(8, 'mes', 'meses')).toBe('8 meses');
  });
});

describe('labelIndexes', () => {
  it('labels every month when they fit', () => {
    expect(labelIndexes(6, 6)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('labels every second month when they do not, keeping the last', () => {
    expect(labelIndexes(11, 6)).toEqual([0, 2, 4, 6, 8, 10]);
  });

  it('drops the label next to the last one so they do not overlap', () => {
    expect(labelIndexes(8, 6)).toEqual([0, 2, 4, 7]);
  });

  it('labels every third month when there are many', () => {
    expect(labelIndexes(16, 6)).toEqual([0, 3, 6, 9, 12, 15]);
  });

  it('labels a single month', () => {
    expect(labelIndexes(1, 6)).toEqual([0]);
  });
});

describe('integerTicks', () => {
  it('ticks every integer in a short range', () => {
    expect(integerTicks(6, 11, 5)).toEqual([6, 7, 8, 9, 10, 11]);
  });

  it('spaces the ticks in a long range, keeping both ends', () => {
    expect(integerTicks(1, 11, 5)).toEqual([1, 3, 5, 7, 9, 11]);
    expect(integerTicks(1, 12, 5)).toEqual([1, 4, 7, 10, 12]);
  });

  it('has a single tick for a single value', () => {
    expect(integerTicks(1, 1, 5)).toEqual([1]);
  });
});

describe('bands', () => {
  it('splits the width into one band per month', () => {
    const band = bands(4, 20, 100);

    expect(band.width).toBe(20);
    expect(band.start(0)).toBe(20);
    expect(band.center(0)).toBe(30);
    expect(band.center(3)).toBe(90);
  });
});

import { isIsoDate, todayInMadrid } from '@/league/dates';

describe('todayInMadrid', () => {
  it.each([
    ['2026-11-30T22:59:00Z', '2026-11-30'],
    ['2026-11-30T23:00:00Z', '2026-12-01'],
    ['2026-07-31T21:59:00Z', '2026-07-31'],
    ['2026-07-31T22:00:00Z', '2026-08-01']
  ])('is the calendar day in Madrid at %s', (instant, day) => {
    expect(todayInMadrid(new Date(instant))).toBe(day);
  });
});

describe('isIsoDate', () => {
  it.each(['2026-11-30', '2028-02-29'])('accepts %s', (date) => {
    expect(isIsoDate(date)).toBe(true);
  });

  it.each([
    '30/11/2026',
    '2026-11-31',
    '2026-02-29',
    '2026-1-5',
    '',
    ' 2026-11-30'
  ])('rejects %p', (date) => {
    expect(isIsoDate(date)).toBe(false);
  });
});

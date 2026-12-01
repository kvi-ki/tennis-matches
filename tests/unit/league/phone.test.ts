import { normalizePhone } from '@/league/phone';

describe('normalizePhone', () => {
  it.each([
    '600111222',
    '600 11 12 22',
    '600-111-222',
    '600.111.222',
    '(600) 111 222',
    '+34600111222',
    '+34 600 111 222',
    '0034600111222',
    '34600111222',
    ' 600 111 222 '
  ])('reads "%s" as a Spanish mobile', (input) => {
    expect(normalizePhone(input)).toEqual({ ok: true, value: '+34600111222' });
  });

  it.each([
    ['912345678', '+34912345678'],
    ['812345678', '+34812345678'],
    ['712345678', '+34712345678']
  ])('adds the Spanish prefix to %s', (input, phone) => {
    expect(normalizePhone(input)).toEqual({ ok: true, value: phone });
  });

  it.each([
    ['+33 6 12 34 56 78', '+33612345678'],
    ['0033 6 12 34 56 78', '+33612345678'],
    ['+44 7911 123456', '+447911123456']
  ])('keeps the foreign number %s', (input, phone) => {
    expect(normalizePhone(input)).toEqual({ ok: true, value: phone });
  });

  it.each([
    '12345',
    'abc',
    '+34 600',
    '+34 500 111 222',
    '500111222',
    '6001112223',
    '600 111 22a',
    '+1',
    '+0 600 111 222',
    '+12345678901234567',
    '6+00111222',
    ''
  ])('rejects "%s"', (input) => {
    expect(normalizePhone(input)).toEqual({
      ok: false,
      error: 'Número no válido'
    });
  });
});

import { Result } from './types';

export const INVALID_PHONE = 'Número no válido' as const;

const SEPARATORS = /[\s().-]/g;
const DIALED = /^(\+|00)?(\d+)$/;
const SPANISH_NUMBER = /^[6-9]\d{8}$/;
const SPAIN = '34';
const INTERNATIONAL_NUMBER = /^[1-9]\d{7,14}$/;

export const normalizePhone = (
  input: string
): Result<string, typeof INVALID_PHONE> => {
  const dialed = DIALED.exec(input.replace(SEPARATORS, ''));
  if (!dialed) return invalid;
  const [, prefix, digits] = dialed;

  if (SPANISH_NUMBER.test(digits) && !prefix) return valid(SPAIN + digits);
  if (digits.startsWith(SPAIN))
    return SPANISH_NUMBER.test(digits.slice(SPAIN.length))
      ? valid(digits)
      : invalid;
  return prefix && INTERNATIONAL_NUMBER.test(digits) ? valid(digits) : invalid;
};

const valid = (digits: string) => ({ ok: true as const, value: `+${digits}` });

const invalid = { ok: false as const, error: INVALID_PHONE };

export type ResultField = 'games' | 'tiebreak' | 'walkover' | 'date';

export type FieldErrors = Partial<Record<ResultField, string>>;

export type ActionState =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: FieldErrors }
  | undefined;

export const failure = (
  error: string,
  fieldErrors?: FieldErrors
): ActionState => ({ ok: false, error, ...(fieldErrors && { fieldErrors }) });

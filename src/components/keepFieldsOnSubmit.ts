import { FormEvent, startTransition } from 'react';

// React resets a form after its action runs; submitting by hand keeps what was entered when the server says no.
export const keepFieldsOnSubmit =
  (dispatch: (data: FormData) => void) =>
  (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => dispatch(data));
  };

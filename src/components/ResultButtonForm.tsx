'use client';

import { useActionState } from 'react';
import { ActionState } from '@/app/actions/state';
import { ResultKey } from './resultFormModel';

type Props = {
  action: (state: ActionState, data: FormData) => Promise<ActionState>;
  result: ResultKey;
  confirmation?: string;
  onDone: () => void;
  className: string;
  buttonLabel?: string;
  children: React.ReactNode;
};

export default function ResultButtonForm({
  action,
  result,
  confirmation,
  onDone,
  className,
  buttonLabel,
  children
}: Props) {
  const [state, run, running] = useActionState(
    async (previous: ActionState, data: FormData) => {
      const next = await action(previous, data);
      if (next?.ok) onDone();
      return next;
    },
    undefined
  );

  return (
    <form
      action={run}
      onSubmit={(event) => {
        if (confirmation && !window.confirm(confirmation))
          event.preventDefault();
      }}
      className="flex flex-col items-end"
    >
      {Object.entries(result).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button
        type="submit"
        disabled={running}
        aria-label={buttonLabel}
        title={buttonLabel}
        className={className}
      >
        {children}
      </button>
      {state?.ok === false && (
        <p
          role="alert"
          className="mt-1 max-w-48 text-right text-xs text-red-700"
        >
          {state.error}
        </p>
      )}
    </form>
  );
}

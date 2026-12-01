'use client';

import { useRouter } from 'next/navigation';
import { useActionState, useId, useRef, useState } from 'react';
import { disputeResult } from '@/app/actions/results';
import { ActionState } from '@/app/actions/state';
import { MAX_COMMENT_LENGTH } from '@/league/results';
import { keepFieldsOnSubmit } from './keepFieldsOnSubmit';
import { ResultKey } from './resultFormModel';

type Props = { result: ResultKey; label: string };

export default function DisputeForm({ result, label }: Props) {
  const router = useRouter();
  const id = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
    toggle.current?.focus();
  };
  const [state, send, sending] = useActionState(
    async (previous: ActionState, data: FormData) => {
      const next = await disputeResult(previous, data);
      if (next?.ok) {
        close();
        router.refresh();
      }
      return next;
    },
    undefined
  );
  const failure = !sending && state?.ok === false ? state : undefined;

  return (
    <div>
      <button
        ref={toggle}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-form`}
        onClick={() => setOpen(!open)}
        className="-ml-2 inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
      >
        <span aria-hidden="true">⚠️&nbsp;</span>No estoy de acuerdo
        <span className="sr-only"> con el resultado {label}</span>
      </button>
      {open && (
        <form
          id={`${id}-form`}
          action={send}
          onSubmit={keepFieldsOnSubmit(send)}
          className="mt-1 mb-2 space-y-2 rounded-xl bg-gray-50 p-3"
        >
          {Object.entries(result).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <label className="block text-sm text-gray-700">
            Comentario (opcional)
            <textarea
              name="comment"
              rows={2}
              maxLength={MAX_COMMENT_LENGTH}
              autoFocus
              aria-describedby={`${id}-hint`}
              className="mt-1 block w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-base"
            />
          </label>
          <p id={`${id}-hint`} className="text-xs text-gray-600">
            Comentario público, máx. {MAX_COMMENT_LENGTH} caracteres
          </p>
          {failure && (
            <p role="alert" className="text-sm text-red-700">
              {failure.error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={sending}
              className="min-h-11 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {sending ? 'Enviando…' : 'Enviar'}
            </button>
            <button
              type="button"
              onClick={close}
              className="min-h-11 rounded-xl px-4 text-sm font-medium text-gray-700 hover:bg-gray-200"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

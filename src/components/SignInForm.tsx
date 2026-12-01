'use client';

import { useActionState } from 'react';
import { signIn } from '@/app/actions/session';
import { keepFieldsOnSubmit } from './keepFieldsOnSubmit';

export default function SignInForm({ title }: { title: string }) {
  const [state, submit, signingIn] = useActionState(signIn, undefined);
  const error = state?.ok === false ? state.error : undefined;

  return (
    <form
      action={submit}
      onSubmit={keepFieldsOnSubmit(submit)}
      className="w-full rounded-2xl bg-white p-6 shadow-xl"
    >
      <div className="mb-6 text-center">
        <div aria-hidden="true" className="mb-3 text-5xl">
          🎾
        </div>
        <h1 className="mb-2 text-2xl font-bold">{title}</h1>
        <p className="text-sm text-gray-600">
          Ingresa tu número de teléfono para acceder
        </p>
      </div>
      <label htmlFor="phone" className="text-sm text-gray-700">
        Número de teléfono
      </label>
      <input
        id="phone"
        name="phone"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        required
        placeholder="600 111 111"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'phone-error' : undefined}
        className="mt-1 w-full rounded-xl border border-gray-300 px-4 py-3 text-base"
      />
      {error && (
        <p id="phone-error" role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={signingIn}
        className="mt-5 min-h-12 w-full rounded-xl bg-blue-600 py-3 text-base font-medium text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {signingIn ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  );
}

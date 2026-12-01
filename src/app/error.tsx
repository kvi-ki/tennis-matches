'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-md p-6">
      <div
        role="alert"
        className="rounded-2xl bg-white p-6 text-center shadow-md"
      >
        <p className="text-gray-700">No se han podido cargar los partidos.</p>
        <button
          type="button"
          onClick={reset}
          className="mt-4 min-h-11 rounded-lg bg-blue-600 px-4 text-white"
        >
          Reintentar
        </button>
      </div>
    </main>
  );
}

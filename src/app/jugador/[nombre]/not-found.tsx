import Link from 'next/link';

export default function PlayerNotFound() {
  return (
    <main className="mx-auto max-w-md p-6">
      <div className="rounded-2xl bg-white p-6 text-center shadow-md">
        <h1 className="text-lg font-bold">No encontramos a ese jugador</h1>
        <p className="mt-2 text-sm text-gray-600">
          Puede que el nombre esté mal escrito.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-blue-600 px-4 text-white"
        >
          Ir al inicio
        </Link>
      </div>
    </main>
  );
}

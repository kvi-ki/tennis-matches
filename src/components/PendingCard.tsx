import Link from 'next/link';
import { registerHref } from './navigation';

export default function PendingCard({
  pending,
  total
}: {
  pending: string[];
  total: number;
}) {
  return (
    <section
      aria-labelledby="pending-title"
      className="overflow-hidden rounded-2xl bg-white shadow-md"
    >
      <div className="border-b border-gray-100 p-4">
        <h2 id="pending-title" className="text-lg font-bold">
          <span aria-hidden="true">📋 </span>Partidos pendientes
        </h2>
        <p className="text-sm text-gray-600">
          Pendientes: {pending.length} / {total}
        </p>
      </div>
      {pending.length === 0 ? (
        <p className="px-4 py-6 text-center text-gray-700">
          ¡Has jugado contra todos! <span aria-hidden="true">🎉</span>
        </p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {pending.map((name) => (
            <li
              key={name}
              className="flex items-center justify-between gap-3 px-4 py-2"
            >
              <span className="min-w-0 break-words">{name}</span>
              <Link
                href={registerHref({ rival: name })}
                className="inline-flex min-h-11 shrink-0 items-center rounded-lg bg-green-700 px-3 text-sm font-medium text-white hover:bg-green-800"
              >
                + Resultado<span className="sr-only"> contra {name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

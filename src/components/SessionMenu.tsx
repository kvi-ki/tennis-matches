import Link from 'next/link';
import { signOut } from '@/app/actions/session';
import { User } from '@/league/types';

export default function SessionMenu({
  user,
  reviews = 0
}: {
  user?: User;
  reviews?: number;
}) {
  if (!user)
    return (
      <Link
        href="/entrar"
        className="-mr-2 inline-flex min-h-11 shrink-0 items-center px-2 text-sm font-medium text-blue-600 hover:underline"
      >
        Entrar
      </Link>
    );

  return (
    <div className="flex max-w-[60%] min-w-0 items-center gap-1 text-sm">
      {reviews > 0 && (
        <Link
          href="/revision"
          aria-label={`${reviews} ${reviews === 1 ? 'resultado' : 'resultados'} en revisión`}
          className="group inline-flex min-h-11 shrink-0 items-center"
        >
          <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold whitespace-nowrap text-amber-900 group-hover:bg-amber-200">
            ⚠️ {reviews}
          </span>
        </Link>
      )}
      <form action={signOut} className="flex min-w-0 items-center gap-1">
        <span className="truncate text-gray-700">{user.name}</span>
        <span aria-hidden="true" className="text-gray-400">
          ·
        </span>
        <button
          type="submit"
          className="-mr-2 min-h-11 shrink-0 px-2 font-medium text-blue-600 hover:underline"
        >
          Salir
        </button>
      </form>
    </div>
  );
}

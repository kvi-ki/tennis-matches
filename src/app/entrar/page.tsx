import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import SignInForm from '@/components/SignInForm';
import {
  LOCAL_PLAYERS_FILE,
  leagueTitle,
  PlayersSource
} from '@/server/config';
import { getCurrentUser, playersSource } from '@/server/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Entrar' };

export default async function SignInPage() {
  if (await getCurrentUser()) redirect('/');

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-linear-to-br from-blue-50 to-gray-100 p-4">
      <div className="w-full max-w-sm">
        <SignInForm title={leagueTitle()} />
        {process.env.NODE_ENV !== 'production' && (
          <p className="mt-4 text-center text-xs text-gray-600">
            Modo local: {localPlayersNote(playersSource())}
          </p>
        )}
        <p className="mt-2 text-center">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center px-2 text-sm text-gray-600 hover:text-gray-900"
          >
            <span aria-hidden="true">←&nbsp;</span>Volver al inicio
          </Link>
        </p>
      </div>
    </main>
  );
}

const localPlayersNote = (source: PlayersSource | undefined) => {
  switch (source) {
    case 'dev':
      return '600000001 (Javier, admin), 600000002 (Alejandro), 600000003 (Marc, div 6)';
    case 'file':
      return `jugadores de ${LOCAL_PLAYERS_FILE}`;
    case 'env':
      return 'jugadores de PLAYERS';
    case undefined:
      return 'el acceso está desactivado (mira la consola del servidor)';
  }
};

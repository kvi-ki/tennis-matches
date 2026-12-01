import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import ReviewView from '@/components/ReviewView';
import { disputes } from '@/league/resultForm';
import { loadHistory } from '@/server/history';
import { getCurrentUser } from '@/server/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Resultados en revisión' };

export default async function ReviewPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/entrar');
  if (!user.admin) redirect('/');
  return <ReviewView disputes={disputes(await loadHistory())} />;
}

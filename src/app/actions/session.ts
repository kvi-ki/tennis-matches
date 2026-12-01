'use server';

import { redirect } from 'next/navigation';
import { normalizePhone } from '@/league/phone';
import { phoneSignInEnabled } from '@/server/config';
import { endSession, startSession } from '@/server/session';
import { ActionState, failure } from './state';

export async function signIn(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!phoneSignInEnabled()) return failure('El acceso aún no está disponible');
  const phone = normalizePhone(String(formData.get('phone') ?? ''));
  if (!phone.ok) return failure(phone.error);
  if (!(await startSession(phone.value))) return failure('No estás en el club');
  redirect('/');
}

export async function signOut() {
  await endSession();
  redirect('/');
}

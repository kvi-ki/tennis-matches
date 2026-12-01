'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { resolveDispute } from '@/app/actions/results';
import DeleteResultForm from './DeleteResultForm';
import ResultButtonForm from './ResultButtonForm';
import { ResultKey } from './resultFormModel';

const BUTTON =
  'inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-medium disabled:opacity-60';

type Props = { result: ResultKey; label: string; editHref: string };

export default function ReviewActions({ result, label, editHref }: Props) {
  const router = useRouter();
  const refresh = () => router.refresh();

  return (
    <div className="flex flex-wrap items-start gap-2 pt-1">
      <Link
        href={editHref}
        className={`${BUTTON} bg-blue-600 text-white hover:bg-blue-700`}
      >
        Corregir<span className="sr-only"> el resultado {label}</span>
      </Link>
      <ResultButtonForm
        action={resolveDispute}
        result={result}
        onDone={refresh}
        className={`${BUTTON} border border-gray-300 text-gray-800 hover:bg-gray-100`}
      >
        Dar por bueno<span className="sr-only"> el resultado {label}</span>
      </ResultButtonForm>
      <DeleteResultForm
        result={result}
        label={label}
        onDeleted={refresh}
        className={`${BUTTON} border border-red-300 text-red-700 hover:bg-red-50`}
      >
        Borrar<span className="sr-only"> el resultado {label}</span>
      </DeleteResultForm>
    </div>
  );
}

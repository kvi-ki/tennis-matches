'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import DeleteResultForm from './DeleteResultForm';
import { ResultActionsProps } from './resultFormModel';

const ICON_BUTTON =
  'inline-flex size-11 text-base items-center justify-center rounded-lg hover:bg-gray-100 disabled:opacity-50';

type Props = Pick<ResultActionsProps, 'result' | 'label'> & {
  editHref: string;
};

export default function MatchActions({ result, editHref, label }: Props) {
  const router = useRouter();
  const editLabel = `Editar resultado ${label}`;

  return (
    <div className="-my-1 -mr-2 flex shrink-0 items-start">
      <Link
        href={editHref}
        aria-label={editLabel}
        title={editLabel}
        className={ICON_BUTTON}
      >
        <span aria-hidden="true">✏️</span>
      </Link>
      <DeleteResultForm
        result={result}
        label={label}
        onDeleted={() => router.refresh()}
        buttonLabel={`Borrar resultado ${label}`}
        className={ICON_BUTTON}
      >
        <span aria-hidden="true">🗑️</span>
      </DeleteResultForm>
    </div>
  );
}

'use client';

import { deleteResult } from '@/app/actions/results';
import ResultButtonForm from './ResultButtonForm';
import { ResultKey } from './resultFormModel';

type Props = {
  result: ResultKey;
  label: string;
  onDeleted: () => void;
  className: string;
  buttonLabel?: string;
  children: React.ReactNode;
};

export default function DeleteResultForm({
  label,
  onDeleted,
  ...props
}: Props) {
  return (
    <ResultButtonForm
      {...props}
      action={deleteResult}
      confirmation={`¿Borrar el resultado ${label}?`}
      onDone={onDeleted}
    />
  );
}

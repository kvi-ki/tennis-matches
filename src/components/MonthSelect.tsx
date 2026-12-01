'use client';

import { useRouter } from 'next/navigation';
import { useOptimistic, useTransition } from 'react';
import type { MonthOptionGroup } from './navigation';

type Props = { groups: MonthOptionGroup[]; selected: string };

export default function MonthSelect({ groups, selected }: Props) {
  const router = useRouter();
  const [value, setValue] = useOptimistic(selected);
  const [, startTransition] = useTransition();

  return (
    <label>
      <span className="sr-only">Mes</span>
      <select
        value={value}
        onChange={(event) => {
          const href = event.target.value;
          startTransition(() => {
            setValue(href);
            router.push(href, { scroll: false });
          });
        }}
        className="min-h-11 rounded-lg border border-gray-300 bg-white px-2 text-sm"
      >
        {groups.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.options.map((option) => (
              <option key={option.href} value={option.href}>
                {option.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

import Link from 'next/link';

export type DivisionLink = { division: string; href: string };

type Props = {
  divisions: DivisionLink[];
  selected: string;
  highlight?: string;
};

export default function DivisionGrid({
  divisions,
  selected,
  highlight
}: Props) {
  return (
    <nav aria-labelledby="division-grid-label" className="mt-3">
      <p id="division-grid-label" className="mb-1.5 text-xs text-gray-500">
        División
      </p>
      <ul className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
        {divisions.map(({ division, href }) => {
          const current = division === selected;
          const yours = division === highlight;
          return (
            <li key={division}>
              <Link
                href={href}
                scroll={false}
                aria-current={current ? 'page' : undefined}
                className={`flex min-h-11 items-center justify-center rounded-lg text-sm font-semibold tabular-nums ${
                  current
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                } ${yours ? 'ring-2 ring-blue-600 ring-offset-2' : ''}`}
              >
                <span className="sr-only">División </span>
                {division}
                {yours && <span className="sr-only"> (la tuya)</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

import Link from 'next/link';

export default function SavedNotice({ closeHref }: { closeHref: string }) {
  return (
    <div
      role="status"
      className="flex items-center justify-between gap-3 rounded-2xl bg-green-50 px-4 text-green-900 shadow-md ring-1 ring-green-200 lg:col-span-2"
    >
      <p className="py-3 font-medium">
        <span aria-hidden="true">✅ </span>Resultado guardado
      </p>
      <Link
        href={closeHref}
        replace
        scroll={false}
        aria-label="Cerrar aviso"
        className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-xl hover:bg-green-100"
      >
        <span aria-hidden="true">×</span>
      </Link>
    </div>
  );
}

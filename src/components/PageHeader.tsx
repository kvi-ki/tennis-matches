export default function PageHeader({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-10 bg-white shadow-sm">
      <div className="mx-auto max-w-6xl px-4 py-2 sm:px-6">{children}</div>
    </header>
  );
}

export default function Card({
  title,
  icon,
  children
}: {
  title: string;
  icon: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl bg-white shadow-md">
      <h2 className="px-4 pt-4 pb-2 text-lg font-bold">
        <span aria-hidden="true">{icon} </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

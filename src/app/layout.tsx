import type { Metadata } from 'next';
import { leagueTitle } from '@/server/config';
import './index.css';

export const generateMetadata = (): Metadata => {
  const title = leagueTitle();
  return { title: { default: title, template: `%s · ${title}` } };
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="min-h-dvh bg-gray-50 text-gray-900 antialiased">
        {children}
      </body>
    </html>
  );
}

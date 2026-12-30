import type { Metadata } from 'next';

export const metadata: Metadata = {
  manifest: '/app.webmanifest',
  appleWebApp: { capable: true, title: 'Fahrer & Team', statusBarStyle: 'black-translucent' },
  icons: { apple: '/icons/apple-touch-icon.png' },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return children;
}

import '@fontsource-variable/archivo/wght.css';
import '@fontsource-variable/public-sans/wght.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

const title = 'Before You Drop';
const description = 'See what dropping a class could cost in financial aid, and the cheapest alternative, before you click Drop.';

export const metadata: Metadata = {
  metadataBase: new URL('https://before-you-drop.vercel.app'),
  title: { default: `${title}: the price of the Drop button`, template: `%s | ${title}` },
  description,
  openGraph: { type: 'website', siteName: title, title: 'The Drop button does not show the price.', description },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'light dark',
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#f1f4f5' }, { media: '(prefers-color-scheme: dark)', color: '#0e1a1f' }],
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    // The extension adds an attribute to <html>, which React should not complain about.
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}

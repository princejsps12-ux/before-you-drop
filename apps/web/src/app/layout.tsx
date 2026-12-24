import '@fontsource-variable/archivo/wght.css';
import '@fontsource-variable/public-sans/wght.css';
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Before You Drop', template: '%s | Before You Drop demo' },
  description: 'See what dropping a class could really cost in financial aid, and the cheapest alternative. A demo with made-up students.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#173f4d' };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    // The extension adds an attribute to <html>, which React should not complain about.
    <html lang="en" suppressHydrationWarning>
      <body>
        <a className="skip" href="#main">Skip to the content</a>
        <header className="top">
          <div className="wrap">
            <Link className="college" href="/">Demo College Portal</Link>
            <p>Demo only. The students and colleges are made up.</p>
          </div>
        </header>
        <main id="main" className="wrap" tabIndex={-1}>{children}</main>
        <footer className="wrap foot">
          <p>Every result is an estimate, not financial advice. Check with your financial aid office before you drop.</p>
          <p>
            <a href="https://github.com/princejsps12-ux/before-you-drop">Code and sources</a>
            <a href="https://github.com/princejsps12-ux/before-you-drop/blob/main/docs/RULES.md">Every rule we use</a>
          </p>
        </footer>
      </body>
    </html>
  );
}

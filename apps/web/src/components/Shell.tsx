import Link from 'next/link';
import type { ReactNode } from 'react';

const REPO = 'https://github.com/princejsps12-ux/before-you-drop';

/** The pause sign: two bars on signal yellow. The same mark is on the panel, the icon and the extension. */
const Mark = () => <span className="mark" aria-hidden="true" />;

/**
 * The frame around every page. "product" is Before You Drop itself. "college" is the made-up
 * portal it is shown on, which looks different on purpose and always says that it is fictional.
 */
export function Shell({ place, children }: { place: 'product' | 'college'; children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">Skip to the content</a>
      {place === 'product' ? (
        <header className="product">
          <div className="wrap"><Link className="brand" href="/"><Mark />Before You Drop</Link></div>
        </header>
      ) : (
        <header className="college">
          <div className="wrap">
            <p><strong>Demo College Portal</strong> <span className="fictional">Fictional. Not a real college.</span></p>
            <Link href="/"><Mark />Before You Drop</Link>
          </div>
        </header>
      )}
      <main id="main" className="wrap" tabIndex={-1}>{children}</main>
      <footer className="wrap foot">
        <p>Every result is an estimate, not financial advice. The students and colleges are made up. Check with your financial aid office before you drop.</p>
        <p><a href={REPO}>Code and sources</a><a href={`${REPO}/blob/main/docs/RULES.md`}>Every rule we use</a><a href={`${REPO}/releases/latest`}>Browser extension</a></p>
      </footer>
    </>
  );
}

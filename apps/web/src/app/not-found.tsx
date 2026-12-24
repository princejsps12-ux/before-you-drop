import Link from 'next/link';
import { Shell } from '../components/Shell.tsx';

export default function NotFound() {
  return (
    <Shell place="product">
      <section className="hero single">
        <h1>There is no such page</h1>
        <p className="lead">The demo has four students. <Link href="/">Pick one of them</Link>.</p>
      </section>
    </Shell>
  );
}

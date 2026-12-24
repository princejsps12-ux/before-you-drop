import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="hero">
      <h1>There is no such page</h1>
      <p className="lead">The demo has four students. <Link href="/">Pick one of them</Link>.</p>
    </section>
  );
}

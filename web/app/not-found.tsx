import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="wrap section not-found">
      <h1>This page does not exist</h1>
      <Link className="button" href="/">
        Go to the start page
      </Link>
    </main>
  );
}

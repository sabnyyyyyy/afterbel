import Link from 'next/link';
import { Logo } from '@/components/logo';

export default function NotFound() {
  return (
    <main className="not-found">
      <Logo />
      <div>
        <h1>This page does not exist</h1>
        <p>The address may be mistyped, or the page has moved.</p>
        <div className="actions">
          <Link className="button brass" href="/app">
            Open the app
          </Link>
          <Link className="button quiet" href="/">
            Go to the start page
          </Link>
        </div>
      </div>
    </main>
  );
}

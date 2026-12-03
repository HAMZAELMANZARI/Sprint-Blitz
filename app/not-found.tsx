import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface gap-4">
      <h1 className="font-headline text-2xl font-semibold">Page not found</h1>
      <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        The workspace route you requested does not exist.
      </p>
      <Link
        href="/"
        className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-medium"
      >
        Return to Sprint 24
      </Link>
    </main>
  );
}

import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center p-6 text-center">
      <img src="/logo-mark.png" alt="" className="h-20 w-20 opacity-80" />
      <h1 className="mt-6 text-4xl">Page not found</h1>
      <p className="mt-2 text-mute">This page drifted out to sea.</p>
      <Link href="/" className="btn-dark mt-6">Back to Goshi MV</Link>
    </div>
  );
}

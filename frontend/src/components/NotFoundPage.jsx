import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="mx-auto max-w-lg py-16 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-slate-600">The page you asked for does not exist, or you do not have access to it.</p>
      <Link to="/dashboard" className="btn-primary mt-6 inline-flex">
        Go to dashboard
      </Link>
    </section>
  );
}

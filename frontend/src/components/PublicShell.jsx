import { Link } from 'react-router-dom';

// Page frame for forms that need no login. Built for phones first (RR-01).
export default function PublicShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 px-4 py-4 text-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <p className="text-lg font-bold">
            ReliefGrid <span className="text-blue-300">AI</span>
          </p>
          <Link to="/login" className="text-sm underline">
            Staff login
          </Link>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-2xl p-4 sm:py-8">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {subtitle && <p className="mt-1 text-slate-600">{subtitle}</p>}
        <div className="card mt-4 p-4 sm:p-6">{children}</div>
      </main>
    </div>
  );
}

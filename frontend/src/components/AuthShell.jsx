// Centered card used by the public pages: login, OTP, verification and password reset.
export default function AuthShell({ title, subtitle, children }) {
  return (
    <main id="main" className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 to-slate-100 p-6">
      <div className="w-full max-w-md">
        <p className="mb-6 text-center text-2xl font-bold text-brand-700">ReliefGrid AI</p>
        <section className="card" aria-labelledby="auth-title">
          <h1 id="auth-title" className="text-xl font-semibold text-slate-900">
            {title}
          </h1>
          {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </section>
      </div>
    </main>
  );
}

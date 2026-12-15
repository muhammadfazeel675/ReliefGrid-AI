import { useAuth } from '../../context/AuthContext';
import { canAccess } from '../../lib/roles';
import { helpTopics } from './helpContent';

// Role-filtered help page (UX-08, S1-42): static content inside the app, step by step.
export default function HelpPage() {
  const { user } = useAuth();
  const topics = helpTopics.filter((t) => canAccess(user.role, t.roles));

  return (
    <section className="grid grid-cols-[14rem_1fr] gap-8">
      <nav aria-label="Help topics" className="sticky top-6 self-start">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">Topics</h2>
        <ul className="mt-3 space-y-1 text-sm">
          {topics.map((t) => (
            <li key={t.id}>
              <a href={`#help-${t.id}`} className="block rounded px-2 py-1 text-brand-700 hover:bg-brand-50">
                {t.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div>
        <h1 className="text-2xl font-semibold">Help</h1>
        <p className="mt-1 text-slate-600">Guides for the features available to the {user.roleLabel} role.</p>
        <div className="mt-6 space-y-6">
          {topics.map((t) => (
            <article key={t.id} id={`help-${t.id}`} className="card scroll-mt-6">
              <h2 className="text-lg font-semibold">{t.title}</h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-800">
                {t.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

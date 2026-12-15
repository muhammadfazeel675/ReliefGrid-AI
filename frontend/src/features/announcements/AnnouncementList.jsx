// List of announcements used by the dashboard bulletin and the announcements page.
export function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' });
}

export default function AnnouncementList({ items, empty = 'No announcements right now.', archived = false }) {
  if (!items.length) return <p className="text-sm text-slate-600">{empty}</p>;
  return (
    <ul className="space-y-3">
      {items.map((a) => (
        <li key={a.id} className={`rounded-md border-l-4 bg-slate-50 p-3 ${archived ? 'border-slate-400' : 'border-brand-600'}`}>
          <h3 className="font-semibold text-slate-900">{a.title}</h3>
          <p className="mt-1 whitespace-pre-line text-sm text-slate-800">{a.body}</p>
          <p className="mt-2 text-xs text-slate-600">
            Posted by {a.postedByName || 'an administrator'} on {formatDate(a.createdAt)}
            {a.expiresAt && (archived ? ` · Expired ${formatDate(a.expiresAt)}` : ` · Until ${formatDate(a.expiresAt)}`)}
          </p>
        </li>
      ))}
    </ul>
  );
}

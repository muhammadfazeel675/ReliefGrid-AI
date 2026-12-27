// Search and filter panel used by the incident list, request queue, request dashboard and
// volunteer directory. Active filters are listed as tags that can be removed one by one.
//
// empty is what "Clear all filters" resets to when the page keeps more filters than these fields.
// fields: [{ name, label, type: 'text' | 'date' | 'select' | 'checkbox', options? }]
function tagText(field, value) {
  if (field.type === 'checkbox') return field.label;
  const text = field.type === 'select' ? field.options.find((o) => o.value === value)?.label || value : value;
  return `${field.label}: ${text}`;
}

export default function FilterBar({ label, fields, values, onChange, empty, children }) {
  const set = (name, value) => onChange({ ...values, [name]: value });
  const active = fields.filter((f) => values[f.name]);
  const clear = () => onChange(empty || { ...values, ...Object.fromEntries(fields.map((f) => [f.name, f.type === 'checkbox' ? false : ''])) });

  return (
    <div className="space-y-3">
      <form role="search" aria-label={label} className="card grid grid-cols-2 gap-4 p-4 lg:grid-cols-4" onSubmit={(e) => e.preventDefault()}>
        {fields.map((f) =>
          f.type === 'checkbox' ? (
            <label key={f.name} className="flex items-center gap-2 self-end pb-2 text-sm font-medium">
              <input type="checkbox" checked={Boolean(values[f.name])} onChange={(e) => set(f.name, e.target.checked)} className="h-4 w-4" />
              {f.label}
            </label>
          ) : (
            <label key={f.name} className={`text-sm font-medium ${f.wide ? 'col-span-2' : ''}`}>
              {f.label}
              {f.type === 'select' ? (
                <select value={values[f.name]} onChange={(e) => set(f.name, e.target.value)} className="input mt-1">
                  <option value="">{f.any || 'Any'}</option>
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={f.type === 'date' ? 'date' : 'search'}
                  value={values[f.name]}
                  onChange={(e) => set(f.name, e.target.value)}
                  placeholder={f.placeholder}
                  className="input mt-1"
                />
              )}
            </label>
          )
        )}
        {children}
      </form>
      {active.length > 0 && (
        <ul aria-label="Active filters" className="flex flex-wrap items-center gap-2">
          {active.map((f) => (
            <li key={f.name} className="inline-flex items-center gap-1 rounded-full border border-blue-300 bg-blue-50 py-1 pl-3 pr-1 text-sm text-blue-900">
              {tagText(f, values[f.name])}
              <button
                type="button"
                onClick={() => set(f.name, f.type === 'checkbox' ? false : '')}
                aria-label={`Remove filter ${tagText(f, values[f.name])}`}
                className="h-6 w-6 rounded-full hover:bg-blue-200"
              >
                ×
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={clear} className="text-sm font-medium text-brand-700 underline">
              Clear all filters
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}

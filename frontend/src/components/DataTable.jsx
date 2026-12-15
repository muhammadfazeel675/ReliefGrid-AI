// Basic table. Foundation version with the same props as the full component;
// Zoha's UX-07 work (S1-41) adds sorting, column filters and pagination.
export default function DataTable({ columns, rows, caption, emptyMessage = 'No records found.', rowKey = 'id' }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-slate-100">
          <tr>
            {columns.map((col) => (
              <th key={col.key} scope="col" className="px-3 py-2 text-left font-semibold text-slate-800">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-3 py-6 text-center text-slate-600">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr key={row[rowKey] ?? i}>
                {columns.map((col) => (
                  <td key={col.key} className="px-3 py-2 text-slate-800">
                    {col.render ? col.render(row) : String(row[col.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';

// Reusable data table (UX-07, S1-41):
// - ascending/descending sort on every column
// - inline column filters, no page reload
// - 10, 25 or 50 rows per page
// - sort, filter and page are kept in sessionStorage for the browser session (pass stateKey)
//
// - onRowClick(row) opens a record when its row is clicked; put a link in one cell as well, for
//   keyboard users
//
// columns: [{ key, header, render?(row), sortValue?(row), filterable? (default true), filterValue?(row) }]
const PAGE_SIZES = [10, 25, 50];

function loadState(stateKey) {
  if (!stateKey) return null;
  try {
    return JSON.parse(sessionStorage.getItem(`rg-table:${stateKey}`) || 'null');
  } catch {
    return null;
  }
}

function cellText(col, row) {
  if (col.filterValue) return String(col.filterValue(row) ?? '');
  if (col.sortValue) return String(col.sortValue(row) ?? '');
  return String(row[col.key] ?? '');
}

export default function DataTable({ columns, rows, stateKey, caption, emptyMessage = 'No records found.', rowKey = 'id', onRowClick }) {
  const saved = loadState(stateKey);
  const [sort, setSort] = useState(saved?.sort || { key: null, dir: 'asc' });
  const [filters, setFilters] = useState(saved?.filters || {});
  const [pageSize, setPageSize] = useState(saved?.pageSize || 10);
  const [page, setPage] = useState(saved?.page || 1);

  useEffect(() => {
    if (stateKey) sessionStorage.setItem(`rg-table:${stateKey}`, JSON.stringify({ sort, filters, pageSize, page }));
  }, [stateKey, sort, filters, pageSize, page]);

  const filtered = useMemo(() => {
    const active = Object.entries(filters).filter(([, v]) => v);
    if (!active.length) return rows;
    return rows.filter((row) =>
      active.every(([key, value]) => {
        const col = columns.find((c) => c.key === key);
        return col && cellText(col, row).toLowerCase().includes(String(value).toLowerCase());
      })
    );
  }, [rows, filters, columns]);

  const sorted = useMemo(() => {
    if (!sort.key) return filtered;
    const col = columns.find((c) => c.key === sort.key);
    if (!col) return filtered;
    const value = (row) => (col.sortValue ? col.sortValue(row) : row[col.key]);
    const copy = [...filtered];
    copy.sort((a, b) => {
      const va = value(a);
      const vb = value(b);
      if (va === vb) return 0;
      if (va === undefined || va === null || va === '') return 1;
      if (vb === undefined || vb === null || vb === '') return -1;
      const cmp = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb), undefined, { numeric: true });
      return sort.dir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [filtered, sort, columns]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visible = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  function toggleSort(key) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
  }

  function setFilter(key, value) {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  }

  const from = sorted.length ? (currentPage - 1) * pageSize + 1 : 0;
  const to = Math.min(currentPage * pageSize, sorted.length);

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="bg-slate-100">
            <tr>
              {columns.map((col) => {
                const active = sort.key === col.key;
                const ariaSort = active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none';
                return (
                  <th key={col.key} scope="col" aria-sort={ariaSort} className="px-3 py-2 text-left font-semibold text-slate-800">
                    {col.sortable === false ? (
                      col.header
                    ) : (
                      <button type="button" onClick={() => toggleSort(col.key)} className="inline-flex items-center gap-1 hover:text-brand-700">
                        {col.header}
                        <span aria-hidden="true" className="text-xs">
                          {active ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}
                        </span>
                        <span className="sr-only">{active ? `, sorted ${ariaSort}` : ', sortable'}</span>
                      </button>
                    )}
                  </th>
                );
              })}
            </tr>
            {columns.some((col) => col.filterable !== false) && (
            <tr>
              {columns.map((col) => (
                <th key={col.key} scope="col" className="px-3 pb-2">
                  {col.filterable === false ? null : (
                    <input
                      type="search"
                      value={filters[col.key] || ''}
                      onChange={(e) => setFilter(col.key, e.target.value)}
                      placeholder="Filter"
                      aria-label={`Filter by ${col.header}`}
                      className="input py-1 text-xs font-normal"
                    />
                  )}
                </th>
              ))}
            </tr>
            )}
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visible.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-3 py-6 text-center text-slate-600">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              visible.map((row, i) => (
                <tr
                  key={row[rowKey] ?? i}
                  className={`hover:bg-slate-50 ${onRowClick ? 'cursor-pointer' : ''}`}
                  onClick={onRowClick ? (e) => !e.target.closest('a, button') && onRowClick(row) : undefined}
                >
                  {columns.map((col) => (
                    <td key={col.key} className="px-3 py-2 align-top text-slate-800">
                      {col.render ? col.render(row) : String(row[col.key] ?? '')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-3 py-2 text-sm">
        <p aria-live="polite">
          Showing {from}–{to} of {sorted.length}
          {sorted.length !== rows.length ? ` (filtered from ${rows.length})` : ''}
        </p>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2">
            Rows per page
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="input w-auto py-1"
            >
              {PAGE_SIZES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <nav aria-label="Table pages" className="flex items-center gap-1">
            <button type="button" className="btn-secondary px-2 py-1" onClick={() => setPage(currentPage - 1)} disabled={currentPage <= 1}>
              Previous
            </button>
            <span className="px-2">
              Page {currentPage} of {pageCount}
            </span>
            <button type="button" className="btn-secondary px-2 py-1" onClick={() => setPage(currentPage + 1)} disabled={currentPage >= pageCount}>
              Next
            </button>
          </nav>
        </div>
      </div>
    </div>
  );
}

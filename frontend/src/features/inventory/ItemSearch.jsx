import { useEffect, useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/operations';

// Item search with auto-suggest from the second character (WI-07, S2-22). Choosing a result
// opens the item record, or calls onSelect when the search is part of a form.
function describe(level) {
  const expiry = { expired: ', expired', expiring: `, expires ${formatDate(level.expiresAt)}` }[level.expiryFlag] || '';
  return `${level.warehouseName}: ${level.quantity}${expiry}`;
}

export default function ItemSearch({ label, value, onText, onSelect, error, required }) {
  const navigate = useNavigate();
  const id = useId();
  const [ownText, setOwnText] = useState('');
  const text = value ?? ownText;
  const [items, setItems] = useState(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const q = text.trim();
    if (!open || q.length < 2) {
      setItems(null);
      return undefined;
    }
    let current = true;
    const timer = setTimeout(async () => {
      const found = await api.get('/items/suggest', { q }).then((d) => d.items, () => []);
      if (!current) return;
      setItems(found);
      setActive(-1);
    }, 200);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [text, open]);

  function change(next) {
    setOwnText(next);
    onText?.(next);
  }

  function choose(item) {
    setOpen(false);
    if (onSelect) onSelect(item);
    else navigate(`/inventory/items/${item.itemCode}`);
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') setOpen(false);
    if (!open || !items?.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : a < 0 ? 0 : -1) + items.length) % items.length);
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      choose(items[active]);
    }
  }

  const showList = open && items !== null;
  return (
    <div className="relative">
      <label htmlFor={id} className="block text-sm font-medium text-slate-800">
        {label}
        {required && (
          <span className="text-red-700" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      <input
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-expanded={showList}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="input mt-1"
        placeholder="Item name or code"
        value={text}
        onChange={(e) => {
          change(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {showList && (
        <div className="absolute z-30 mt-1 max-h-80 w-full min-w-80 overflow-y-auto rounded-md border border-slate-300 bg-white shadow-lg">
          {items.length === 0 ? (
            <p role="status" className="px-3 py-2 text-sm text-slate-600">
              No items found
            </p>
          ) : (
            <ul id={`${id}-list`} role="listbox" aria-label="Matching items">
              {items.map((item, i) => (
                <li
                  key={item.itemCode}
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  // Runs before the input loses focus, which would close the list.
                  onMouseDown={(e) => {
                    e.preventDefault();
                    choose(item);
                  }}
                  className={`cursor-pointer px-3 py-2 text-sm ${i === active ? 'bg-brand-100' : 'hover:bg-slate-100'}`}
                >
                  <span className="font-medium">{item.name}</span> <span className="text-xs text-slate-600">{item.itemCode}</span>
                  <span className="block text-xs text-slate-600">{item.levels.length ? item.levels.map(describe).join(' · ') : 'Not in stock'}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-red-700">
          <span aria-hidden="true">⚠ </span>
          {error}
        </p>
      )}
    </div>
  );
}

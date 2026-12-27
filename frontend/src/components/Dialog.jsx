import { useEffect, useId, useRef } from 'react';

// Modal dialog on the browser's own <dialog>, which keeps keyboard focus inside and closes on Esc.
export default function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={onClose} className="w-full max-w-lg rounded-lg p-6 shadow-xl backdrop:bg-slate-900/50">
      <div className="mb-4 flex items-start justify-between">
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        <button type="button" onClick={onClose} aria-label="Close" className="px-2 text-xl leading-none">
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}

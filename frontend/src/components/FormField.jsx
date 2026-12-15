import { useId } from 'react';

// Labelled form field with an inline error message (NFR-06).
// Foundation version; Marwa's NFR-05 work (S1-43) adds the screen-reader attributes.
export default function FormField({ label, error, hint, required, children, as = 'input', ...inputProps }) {
  const id = useId();
  const Control = as;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-slate-800">
        {label}
        {required && <span className="text-red-700"> *</span>}
      </label>
      {children ? children({ id }) : <Control id={id} className="input" {...inputProps} />}
      {hint && <p className="text-xs text-slate-600">{hint}</p>}
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}

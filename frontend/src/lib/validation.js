// Client-side validation (NFR-06). Gives inline errors before a request is sent; the server
// checks everything again on its own.
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (v) => v.length >= 8 },
  { id: 'upper', label: 'An uppercase letter', test: (v) => /[A-Z]/.test(v) },
  { id: 'lower', label: 'A lowercase letter', test: (v) => /[a-z]/.test(v) },
  { id: 'number', label: 'A number', test: (v) => /[0-9]/.test(v) },
  { id: 'symbol', label: 'A symbol', test: (v) => /[^A-Za-z0-9]/.test(v) },
];

export const rules = {
  required: (label) => (v) => (String(v ?? '').trim() ? '' : `${label} is required`),
  email: () => (v) => (!v || EMAIL_RE.test(String(v).trim()) ? '' : 'Enter a valid email address'),
  minLength: (label, n) => (v) => (!v || String(v).trim().length >= n ? '' : `${label} must be at least ${n} characters`),
  maxLength: (label, n) => (v) => (!v || String(v).length <= n ? '' : `${label} must be at most ${n} characters`),
  phone: () => (v) => (!v || /^[+0-9 ()-]*$/.test(v) ? '' : 'Phone may only contain digits, spaces and + ( ) -'),
  password: () => (v) => {
    const missing = PASSWORD_RULES.filter((r) => !r.test(String(v || '')));
    return missing.length ? `Password needs: ${missing.map((r) => r.label.toLowerCase()).join(', ')}` : '';
  },
  matches: (otherField, message) => (v, values) => (v === values[otherField] ? '' : message),
};

/** Returns { field: message } for every failing field. */
export function validateForm(values, schema) {
  const errors = {};
  for (const [field, checks] of Object.entries(schema)) {
    for (const check of checks) {
      const message = check(values[field], values);
      if (message) {
        errors[field] = message;
        break;
      }
    }
  }
  return errors;
}

/** Merges server field errors (ApiError.details) into a form's error state. */
export function serverFieldErrors(err) {
  return err && err.details && typeof err.details === 'object' ? err.details : {};
}

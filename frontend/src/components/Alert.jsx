// Message box for success, error and information messages. The text always says what
// happened, so colour is never the only signal.
const STYLES = {
  error: { box: 'border-red-300 bg-red-50 text-red-900', icon: '✖', label: 'Error' },
  success: { box: 'border-green-300 bg-green-50 text-green-900', icon: '✔', label: 'Success' },
  info: { box: 'border-blue-300 bg-blue-50 text-blue-900', icon: 'ℹ', label: 'Information' },
  warning: { box: 'border-amber-300 bg-amber-50 text-amber-900', icon: '!', label: 'Warning' },
};

export default function Alert({ type = 'info', children, className = '' }) {
  if (!children) return null;
  const s = STYLES[type] || STYLES.info;
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`flex gap-2 rounded-md border px-4 py-3 text-sm ${s.box} ${className}`}>
      <span aria-hidden="true" className="font-bold">
        {s.icon}
      </span>
      <span>
        <span className="sr-only">{s.label}: </span>
        {children}
      </span>
    </div>
  );
}

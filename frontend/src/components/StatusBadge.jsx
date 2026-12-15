// Status badge. Foundation version; Marwa's NFR-05 work (S1-44) adds icons and checked
// contrast so status is never shown by colour alone.
const STATUS_CLASSES = {
  active: 'bg-green-100 text-green-900',
  pending_verification: 'bg-amber-100 text-amber-900',
  suspended: 'bg-red-100 text-red-900',
  success: 'bg-green-100 text-green-900',
  failure: 'bg-red-100 text-red-900',
};

export default function StatusBadge({ status, label }) {
  const cls = STATUS_CLASSES[status] || 'bg-slate-100 text-slate-800';
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${cls}`}>
      {label || String(status || '').replace(/_/g, ' ')}
    </span>
  );
}

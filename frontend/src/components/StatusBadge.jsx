// Status badge with a text label and an icon, so status is never shown by colour alone
// (NFR-05, S1-44). Colour pairs meet WCAG AA contrast.
const TONES = {
  success: { cls: 'bg-green-100 text-green-900 border-green-300', icon: '●' },
  warning: { cls: 'bg-amber-100 text-amber-900 border-amber-300', icon: '◐' },
  danger: { cls: 'bg-red-100 text-red-900 border-red-300', icon: '■' },
  neutral: { cls: 'bg-slate-100 text-slate-800 border-slate-300', icon: '○' },
  info: { cls: 'bg-blue-100 text-blue-900 border-blue-300', icon: '◆' },
};

const STATUS_TONES = {
  active: 'success',
  pending_verification: 'warning',
  suspended: 'danger',
  success: 'success',
  failure: 'danger',
};

export default function StatusBadge({ status, label, tone }) {
  const t = TONES[tone || STATUS_TONES[status] || 'neutral'];
  const text = label || String(status || '').replace(/_/g, ' ');
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${t.cls}`}>
      <span aria-hidden="true">{t.icon}</span>
      {text}
    </span>
  );
}

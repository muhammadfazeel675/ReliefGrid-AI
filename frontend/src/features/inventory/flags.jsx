import StatusBadge from '../../components/StatusBadge';
import { formatDate } from '../../lib/operations';

const STOCK = { ok: ['In stock', 'success'], low: ['Low stock', 'warning'], out: ['Out of stock', 'danger'] };

export function StockFlag({ level }) {
  const [label, tone] = STOCK[level.stockFlag];
  return <StatusBadge label={label} tone={tone} />;
}

export function Expiry({ level }) {
  if (!level.expiresAt) return 'No expiry';
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {formatDate(level.expiresAt)}
      {level.expiryFlag && <StatusBadge label={level.expiryFlag === 'expired' ? 'Expired' : 'Expires soon'} tone={level.expiryFlag === 'expired' ? 'danger' : 'warning'} />}
    </span>
  );
}

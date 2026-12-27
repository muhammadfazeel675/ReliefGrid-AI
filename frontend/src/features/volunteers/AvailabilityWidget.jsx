import { useState } from 'react';
import Alert from '../../components/Alert';
import StatusBadge from '../../components/StatusBadge';
import { api } from '../../lib/api';
import { useLiveData } from '../../lib/hooks';
import { formatDateTime } from '../../lib/operations';

// Availability switch on the volunteer dashboard (VS-03, S2-40).
export default function AvailabilityWidget() {
  const { data, error, reload } = useLiveData('/volunteers/me');
  const [saveError, setSaveError] = useState('');
  const [busy, setBusy] = useState(false);
  const volunteer = data?.volunteer;

  async function toggle() {
    setBusy(true);
    setSaveError('');
    try {
      await api.patch('/volunteers/me/availability', { available: !volunteer.available });
      await reload();
    } catch (err) {
      setSaveError(err.message);
    }
    setBusy(false);
  }

  if (error || saveError) return <Alert type="error">{error?.message || saveError}</Alert>;
  if (!volunteer) return <p className="text-sm">Loading…</p>;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span role="status">
          <StatusBadge label={volunteer.available ? 'Available' : 'Unavailable'} tone={volunteer.available ? 'success' : 'neutral'} />
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={volunteer.available}
          aria-label="Available for tasks"
          onClick={toggle}
          disabled={busy}
          className={`relative h-7 w-12 rounded-full transition-colors ${volunteer.available ? 'bg-green-700' : 'bg-slate-500'}`}
        >
          <span aria-hidden="true" className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${volunteer.available ? 'left-6' : 'left-1'}`} />
        </button>
      </div>
      <p className="text-sm text-slate-600">Coordinators only consider you for tasks while you are available.</p>
      {volunteer.availabilityHistory.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold">Recent changes</h3>
          <ul className="mt-1 text-sm text-slate-700">
            {volunteer.availabilityHistory.map((h) => (
              <li key={h.at}>
                {h.available ? 'Available' : 'Unavailable'}, {formatDateTime(h.at)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

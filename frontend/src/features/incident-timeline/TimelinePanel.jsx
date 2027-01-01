import { useState } from 'react';
import Alert from '../../components/Alert';
import { downloadCsv } from '../../lib/download';
import { useLiveData, useSessionState } from '../../lib/hooks';
import { formatDateTime } from '../../lib/operations';

// Everything that happened to the incident, from the audit log (IM-05, S2-46).
export default function TimelinePanel({ incident }) {
  const path = `/incidents/${incident.incidentId}/timeline`;
  const [prefs, setPrefs] = useSessionState('rg-timeline', { order: 'newest' });
  const { data, error } = useLiveData(path, prefs, ['incidents']);
  const [exportError, setExportError] = useState('');

  return (
    <div>
      <div className="flex items-end justify-between">
        <label className="text-sm font-medium">
          Order
          <select value={prefs.order} onChange={(e) => setPrefs({ order: e.target.value })} className="input mt-1">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </label>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => downloadCsv(`${path}/export`, prefs, `${incident.incidentId}-timeline.csv`).catch((err) => setExportError(err.message))}
        >
          Export CSV
        </button>
      </div>
      {(error || exportError) && (
        <Alert type="error" className="mt-4">
          {error?.message || exportError}
        </Alert>
      )}
      <ol aria-label="Timeline" className="mt-6 space-y-4 border-l-2 border-slate-200 pl-4">
        {data?.entries.map((e) => (
          <li key={e.id}>
            <p className="text-sm font-semibold">{e.label}</p>
            {e.detail && <p className="whitespace-pre-line text-sm">{e.detail}</p>}
            <p className="text-xs text-slate-600">
              {e.userName}
              {e.userRole && ` (${e.userRole})`} · <time dateTime={e.at}>{formatDateTime(e.at)}</time>
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

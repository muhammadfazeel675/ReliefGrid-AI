import { useEffect, useState } from 'react';
import Alert from '../../components/Alert';
import Dialog from '../../components/Dialog';
import { api } from '../../lib/api';

const LIGHT_WORKLOAD = 5;

// Chooses the coordinator for a request (RR-06, S2-32). The list can be narrowed by location
// and by how much each coordinator already has open.
export default function AssignDialog({ request, onClose, onAssigned }) {
  const [people, setPeople] = useState(null);
  const [chosen, setChosen] = useState('');
  const [nearbyOnly, setNearbyOnly] = useState(false);
  const [lightOnly, setLightOnly] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get(`/requests/${request.referenceNo}/coordinators`)
      .then((d) => setPeople(d.coordinators))
      .catch((err) => setError(err.message));
  }, [request.referenceNo]);

  const shown = (people || []).filter((p) => (!nearbyOnly || p.nearby) && (!lightOnly || p.openRequests < LIGHT_WORKLOAD));
  const selected = shown.some((p) => p.id === chosen) ? chosen : '';

  async function assign(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.patch(`/requests/${request.referenceNo}/assign`, { coordinatorId: selected });
      onAssigned();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Dialog title={`Assign ${request.referenceNo}`} onClose={onClose}>
      <form onSubmit={assign} className="space-y-4">
        {error && <Alert type="error">{error}</Alert>}
        <fieldset className="space-y-1 text-sm">
          <legend className="mb-1 font-medium">Show only coordinators who</legend>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={nearbyOnly} onChange={(e) => setNearbyOnly(e.target.checked)} className="h-4 w-4" />
            already work near this location
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={lightOnly} onChange={(e) => setLightOnly(e.target.checked)} className="h-4 w-4" />
            have fewer than {LIGHT_WORKLOAD} open requests
          </label>
        </fieldset>
        <label className="block text-sm font-medium">
          Coordinator
          <select className="input mt-1" value={selected} onChange={(e) => setChosen(e.target.value)}>
            <option value="">{people ? 'Choose…' : 'Loading…'}</option>
            {shown.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}: {p.openRequests} open request{p.openRequests === 1 ? '' : 's'}
                {p.nearby ? ', nearby' : ''}
              </option>
            ))}
          </select>
        </label>
        {people && !shown.length && <p className="text-sm text-slate-600">No coordinators match.</p>}
        <div className="flex gap-2">
          <button type="submit" className="btn-primary" disabled={!selected || busy}>
            {busy ? 'Assigning…' : 'Assign'}
          </button>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}

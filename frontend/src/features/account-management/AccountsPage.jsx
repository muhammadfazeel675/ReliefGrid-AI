import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../../components/Alert';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { ALL_ROLES, ROLE_LABELS, STATUS_LABELS } from '../../lib/roles';

// Account management (AC-06, S1-35): suspend, reactivate and change role. Nothing is deleted.
function ConfirmDialog({ action, onCancel, onConfirm }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const suspending = action.status === 'suspended';
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/60 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="card w-full max-w-md">
        <h2 id="confirm-title" className="text-lg font-semibold">
          {suspending ? `Suspend ${action.user.name}?` : `Reactivate ${action.user.name}?`}
        </h2>
        <p className="mt-2 text-sm text-slate-700">
          {suspending
            ? 'They will be logged out on their next action and cannot log in until reactivated. Their records are kept.'
            : 'They will be able to log in again straight away.'}
        </p>
        {suspending && (
          <label className="mt-4 block text-sm font-medium">
            Reason (recorded in the audit log)
            <input className="input mt-1" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} autoFocus />
          </label>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className="btn-secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className={suspending ? 'btn-danger' : 'btn-primary'}
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await onConfirm(reason);
              setBusy(false);
            }}
          >
            {suspending ? 'Suspend account' : 'Reactivate account'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AccountsPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [pending, setPending] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { users: list } = await api.get('/users');
      setUsers(list);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function replace(updated) {
    setUsers((list) => list.map((u) => (u.id === updated.id ? updated : u)));
  }

  async function changeRole(user, role) {
    try {
      const res = await api.patch(`/users/${user.id}/role`, { role });
      replace(res.user);
      setMessage({ type: 'success', text: `${user.name} is now ${ROLE_LABELS[role]}. The change applies at their next login.` });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  async function changeStatus(reason) {
    const { user, status } = pending;
    try {
      const res = await api.patch(`/users/${user.id}/status`, { status, reason: reason || undefined });
      replace(res.user);
      setMessage({ type: 'success', text: `${user.name} has been ${status === 'suspended' ? 'suspended' : 'reactivated'}.` });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setPending(null);
    }
  }

  const columns = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'organization', header: 'Organization' },
    {
      key: 'role',
      header: 'Role',
      filterValue: (u) => ROLE_LABELS[u.role],
      sortValue: (u) => ROLE_LABELS[u.role],
      render: (u) =>
        u.id === me.id ? (
          ROLE_LABELS[u.role]
        ) : (
          <select aria-label={`Role for ${u.name}`} className="input py-1" value={u.role} onChange={(e) => changeRole(u, e.target.value)}>
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        ),
    },
    {
      key: 'status',
      header: 'Status',
      filterValue: (u) => STATUS_LABELS[u.status],
      render: (u) => <StatusBadge status={u.status} label={STATUS_LABELS[u.status]} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      sortable: false,
      filterable: false,
      render: (u) => {
        if (u.id === me.id) return <span className="text-xs text-slate-600">You</span>;
        if (u.status === 'suspended')
          return (
            <button type="button" className="btn-secondary px-2 py-1" onClick={() => setPending({ user: u, status: 'active' })}>
              Reactivate
            </button>
          );
        if (u.status === 'active')
          return (
            <button type="button" className="btn-danger px-2 py-1" onClick={() => setPending({ user: u, status: 'suspended' })}>
              Suspend
            </button>
          );
        return <span className="text-xs text-slate-600">Waiting for email verification</span>;
      },
    },
  ];

  return (
    <section>
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Accounts</h1>
          <p className="mt-1 text-slate-600">Suspend, reactivate and change roles. Accounts are never deleted.</p>
        </div>
        <Link to="/admin/accounts/new" className="btn-primary">
          Create account
        </Link>
      </div>
      <div className="mt-6 space-y-3">
        {message && <Alert type={message.type}>{message.text}</Alert>}
        {loading ? (
          <p role="status" className="text-slate-600">
            Loading accounts…
          </p>
        ) : (
          <DataTable columns={columns} rows={users} stateKey="accounts" caption="User accounts" />
        )}
      </div>
      {pending && <ConfirmDialog action={pending} onCancel={() => setPending(null)} onConfirm={changeStatus} />}
    </section>
  );
}

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useLiveData } from '../lib/hooks';
import { formatDateTime } from '../lib/operations';
import { useRealtime } from '../lib/realtime';

const browserAlerts = () => ('Notification' in window ? Notification.permission : 'unsupported');

// Assignment notifications (IM-09, RR-06): a list in the header, plus a browser alert when the
// user has allowed them.
export default function NotificationBell() {
  const navigate = useNavigate();
  const { data, reload } = useLiveData('/notifications', {}, ['notifications']);
  const [open, setOpen] = useState(false);
  const [permission, setPermission] = useState(browserAlerts);
  const box = useRef(null);
  const unread = data?.unread || 0;

  useRealtime(['notifications'], (message) => {
    if (message.event !== 'created' || browserAlerts() !== 'granted') return;
    const alert = new Notification(message.data.title, { body: message.data.message, icon: '/favicon.svg' });
    alert.onclick = () => {
      window.focus();
      if (message.data.link) navigate(message.data.link);
    };
  });

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (e.key === 'Escape' || (e.type === 'mousedown' && !box.current?.contains(e.target))) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  async function toggle() {
    setOpen(!open);
    if (!open && unread) {
      await api.post('/notifications/read').catch(() => {});
      reload();
    }
  }

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={toggle} aria-expanded={open} className="btn-secondary gap-2">
        Notifications
        {unread > 0 && (
          <span className="rounded-full bg-red-700 px-2 text-xs text-white">
            {unread}
            <span className="sr-only"> unread</span>
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-96 rounded-lg border border-slate-200 bg-white p-4 text-left shadow-lg">
          {permission === 'default' && (
            <button type="button" className="mb-3 text-sm font-medium text-brand-700 underline" onClick={async () => setPermission(await Notification.requestPermission())}>
              Turn on browser alerts
            </button>
          )}
          {!data?.notifications.length && <p className="text-sm text-slate-600">No notifications yet.</p>}
          <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
            {data?.notifications.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  className="block w-full px-1 py-2 text-left hover:bg-slate-50"
                  onClick={() => {
                    setOpen(false);
                    if (n.link) navigate(n.link);
                  }}
                >
                  <span className="block text-sm font-semibold">{n.title}</span>
                  <span className="block text-sm text-slate-700">{n.message}</span>
                  <span className="block text-xs text-slate-600">{formatDateTime(n.createdAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

// Automatic logout after inactivity (AC-05, S1-29, S1-30).
// - the session ends after 30 minutes without activity
// - a warning appears two minutes before, with a countdown
// - on expiry the user is sent to the login page
// - if a form has unsaved changes (form[data-dirty="true"]) the warning says so, and the
//   browser asks before the page is closed
// - while the user is active, the server session is extended every few minutes
const SESSION_MS = (Number(import.meta.env.VITE_SESSION_MINUTES) || 30) * 60 * 1000;
const WARNING_MS = Math.min(2 * 60 * 1000, SESSION_MS / 2);
const REFRESH_EVERY_MS = Math.min(5 * 60 * 1000, SESSION_MS / 3);
const ACTIVITY_KEY = 'rg-last-activity';
const EVENTS = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'wheel'];

export function hasUnsavedChanges() {
  return Boolean(document.querySelector('form[data-dirty="true"]'));
}

function readLastActivity() {
  return Number(localStorage.getItem(ACTIVITY_KEY)) || Date.now();
}

function formatRemaining(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export default function InactivityTimer() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [remaining, setRemaining] = useState(null);
  const [unsaved, setUnsaved] = useState(false);
  const lastRefresh = useRef(Date.now());
  const warningOpen = remaining !== null;
  const stayButton = useRef(null);

  const markActive = useCallback(() => {
    localStorage.setItem(ACTIVITY_KEY, String(Date.now()));
  }, []);

  const stay = useCallback(async () => {
    markActive();
    setRemaining(null);
    try {
      await api.post('/auth/refresh');
      lastRefresh.current = Date.now();
    } catch {
      // If the refresh fails the next request will report the expired session.
    }
  }, [markActive]);

  useEffect(() => {
    if (!user) return undefined;
    markActive();
    let lastMark = 0;
    const onActivity = () => {
      if (warningOpen) return; // the warning needs an explicit choice
      const now = Date.now();
      if (now - lastMark > 1000) {
        lastMark = now;
        markActive();
      }
    };
    EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    return () => EVENTS.forEach((e) => window.removeEventListener(e, onActivity));
  }, [user, warningOpen, markActive]);

  useEffect(() => {
    if (!user) return undefined;
    const timer = setInterval(async () => {
      const idle = Date.now() - readLastActivity();
      if (idle >= SESSION_MS) {
        clearInterval(timer);
        setRemaining(null);
        await logout('inactivity');
        navigate('/login', { replace: true, state: { reason: 'inactivity' } });
        return;
      }
      if (idle >= SESSION_MS - WARNING_MS) {
        setUnsaved(hasUnsavedChanges());
        setRemaining(SESSION_MS - idle);
      } else {
        setRemaining(null);
        if (Date.now() - lastRefresh.current >= REFRESH_EVERY_MS && idle < REFRESH_EVERY_MS) {
          lastRefresh.current = Date.now();
          api.post('/auth/refresh').catch(() => {});
        }
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [user, logout, navigate]);

  useEffect(() => {
    const beforeUnload = (e) => {
      if (hasUnsavedChanges()) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, []);

  useEffect(() => {
    if (warningOpen) stayButton.current?.focus();
  }, [warningOpen]);

  if (!user || !warningOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div role="alertdialog" aria-modal="true" aria-labelledby="idle-title" aria-describedby="idle-desc" className="card w-full max-w-md">
        <h2 id="idle-title" className="text-lg font-semibold text-slate-900">
          Are you still there?
        </h2>
        <p id="idle-desc" className="mt-2 text-sm text-slate-700">
          For your security you will be logged out in{' '}
          <strong aria-live="polite" className="font-mono">
            {formatRemaining(remaining)}
          </strong>{' '}
          because there has been no activity.
        </p>
        {unsaved && (
          <p className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900" role="alert">
            <strong>Unsaved changes:</strong> a form on this page has changes that will be lost if you are logged out.
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            className="btn-secondary"
            onClick={async () => {
              setRemaining(null);
              await logout();
              navigate('/login', { replace: true });
            }}
          >
            Log out now
          </button>
          <button ref={stayButton} type="button" className="btn-primary" onClick={stay}>
            Stay signed in
          </button>
        </div>
      </div>
    </div>
  );
}

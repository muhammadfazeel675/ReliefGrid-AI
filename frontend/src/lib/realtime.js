// Live updates (S2-12). One WebSocket is shared by the whole portal. While it is connected,
// pages reload when a message for their channel arrives; while it is not, they reload every
// few seconds instead, so the figures stay current either way.
import { useEffect, useRef } from 'react';

const POLL_MS = 10000;
const MAX_RETRY_MS = 30000;
const DEBOUNCE_MS = 150;

const listeners = new Set();
let socket = null;
let connected = false;
let retryMs = 1000;
let retryTimer = null;
let closeTimer = null;

function endpoint() {
  const base = import.meta.env.VITE_API_URL || window.location.origin;
  return `${base.replace(/\/$/, '').replace(/^http/, 'ws')}/api/realtime`;
}

function emit(message) {
  listeners.forEach((fn) => fn(message));
}

function connect() {
  clearTimeout(retryTimer);
  if (socket || !listeners.size) return;
  const ws = new WebSocket(endpoint());
  socket = ws;
  ws.onmessage = (e) => {
    const message = JSON.parse(e.data);
    if (message.event === 'connected') {
      connected = true;
      retryMs = 1000;
      // Anything could have changed while the connection was down.
      emit({ channel: '*' });
    } else emit(message);
  };
  ws.onclose = () => {
    if (socket !== ws) return;
    socket = null;
    connected = false;
    if (!listeners.size) return;
    retryTimer = setTimeout(connect, retryMs);
    retryMs = Math.min(retryMs * 2, MAX_RETRY_MS);
  };
}

function subscribe(fn) {
  listeners.add(fn);
  clearTimeout(closeTimer);
  connect();
  return () => {
    listeners.delete(fn);
    // Waits a moment, because moving between pages drops and adds listeners.
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      if (listeners.size || !socket) return;
      const ws = socket;
      socket = null;
      connected = false;
      ws.close();
    }, 1000);
  };
}

/** Calls onChange when something on one of the channels changes. */
export function useRealtime(channels, onChange) {
  const callback = useRef(onChange);
  callback.current = onChange;
  const key = channels.join(',');

  useEffect(() => {
    if (!key) return undefined;
    const wanted = key.split(',');
    let timer = null;
    const stop = subscribe((message) => {
      if (message.channel !== '*' && !wanted.includes(message.channel)) return;
      clearTimeout(timer);
      timer = setTimeout(() => callback.current(message), DEBOUNCE_MS);
    });
    const poll = setInterval(() => {
      if (!connected && !document.hidden) callback.current({ channel: '*' });
    }, POLL_MS);
    return () => {
      stop();
      clearTimeout(timer);
      clearInterval(poll);
    };
  }, [key]);
}

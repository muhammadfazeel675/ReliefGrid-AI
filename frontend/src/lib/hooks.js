import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { useRealtime } from './realtime';
import { serverFieldErrors, validateForm } from './validation';

/** useState that survives page changes until the browser tab is closed. */
export function useSessionState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) || 'null');
      return saved ? { ...initial, ...saved } : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    sessionStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  return [value, setValue];
}

/**
 * Loads GET path with params, again shortly after the params change and whenever one of the
 * real-time channels reports a change. Pass a null path to load nothing.
 */
export function useLiveData(path, params = {}, channels = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const query = JSON.stringify(params);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    if (!path) return;
    latest.current += 1;
    const ticket = latest.current;
    try {
      const data = await api.get(path, JSON.parse(query));
      // A slower, older answer must not replace a newer one.
      if (ticket === latest.current) setState({ data, error: null, loading: false });
    } catch (error) {
      if (ticket === latest.current) setState((s) => ({ data: error.status === 404 ? null : s.data, error, loading: false }));
    }
  }, [path, query]);

  const first = useRef(true);
  useEffect(() => {
    // The first load is immediate; later ones wait until the user stops typing.
    const timer = setTimeout(reload, first.current ? 0 : 200);
    first.current = false;
    return () => clearTimeout(timer);
  }, [reload]);

  useRealtime(path ? channels : [], reload);
  return { ...state, reload };
}

/** Form values, inline errors and submit state. onSubmit receives the values. */
export function useForm(initial, schema, onSubmit) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function set(changes) {
    setValues((v) => ({ ...v, ...changes }));
    setErrors((e) => ({ ...e, ...Object.fromEntries(Object.keys(changes).map((k) => [k, ''])) }));
  }

  function update(e) {
    const { name, type, checked, value } = e.target;
    set({ [name]: type === 'checkbox' ? checked : value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateForm(values, schema);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;
    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setErrors(serverFieldErrors(err));
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const field = (name) => ({ name, value: values[name], onChange: update, error: errors[name] });
  return { values, errors, formError, submitting, set, setValues, update, field, handleSubmit };
}

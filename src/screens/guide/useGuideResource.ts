import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

export interface GuideError {
  message: string;
  status?: number;
  code?: string;
  fields: Record<string, string>;
}

/** The server's own message and per-field errors, or a plain network message. */
export function toGuideError(error: any): GuideError {
  const data = error?.response?.data;
  const fields: Record<string, string> = {};
  (Array.isArray(data?.errors) ? data.errors : []).forEach((item: any) => {
    if (item?.field && !fields[item.field]) fields[item.field] = item.message;
  });

  return {
    message:
      data?.message ||
      (error?.response ? 'Something went wrong. Please try again.' : 'Check your internet connection and try again.'),
    status: error?.response?.status,
    code: data?.code,
    fields,
  };
}

/**
 * Load an API response and refresh it whenever the screen gains focus. `key`
 * names what is being loaded; pass null to wait.
 */
export function useGuideResource<T>(key: string | null, load: () => Promise<T>) {
  const [state, setState] = useState<{ key: string | null; payload: T | null; error: GuideError | null; loading: boolean }>({
    key: null,
    payload: null,
    error: null,
    loading: key !== null,
  });
  const loadRef = useRef(load);
  loadRef.current = load;
  const latest = useRef(0);

  const reload = useCallback(async () => {
    if (key === null) return;
    const ticket = ++latest.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const payload = await loadRef.current();
      if (ticket === latest.current) setState({ key, payload, error: null, loading: false });
    } catch (error) {
      // Keep showing what we had for this key if a refresh fails
      if (ticket === latest.current) {
        setState((s) => ({ key, payload: s.key === key ? s.payload : null, error: toGuideError(error), loading: false }));
      }
    }
  }, [key]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  const setPayload = useCallback((payload: T) => setState({ key, payload, error: null, loading: false }), [key]);
  const fresh = state.key === key;

  return {
    payload: fresh ? state.payload : null,
    error: fresh ? state.error : null,
    loading: key !== null && (state.loading || !fresh),
    reload,
    setPayload,
  };
}

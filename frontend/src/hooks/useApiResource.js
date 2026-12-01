import { useCallback, useEffect, useState } from 'react';

export function useApiResource(loader, dependencies = []) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: '',
  });
  const load = useCallback(loader, [...dependencies, revision]);

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: '' }));

    load()
      .then((data) => {
        if (active) {
          setState({ data, loading: false, error: '' });
        }
      })
      .catch((error) => {
        if (active) {
          setState((current) => ({ ...current, loading: false, error: error.message }));
        }
      });

    return () => {
      active = false;
    };
  }, [load]);

  const reload = useCallback(() => setRevision((value) => value + 1), []);
  return { ...state, reload };
}

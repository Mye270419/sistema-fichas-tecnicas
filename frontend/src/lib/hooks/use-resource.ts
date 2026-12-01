'use client';

import { DependencyList, useCallback, useEffect, useState } from 'react';
import { toErrorMessage } from '../errors';

export interface ResourceState<T> {
  data: T | null;
  error: string | null;
  isLoading: boolean;
  reload: () => void;
}

/**
 * Hook genérico de carga de datos con estados controlados
 * de carga, error y recarga. Sin dependencias externas.
 */
export function useResource<T>(
  loader: () => Promise<T>,
  deps: DependencyList,
): ResourceState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [requestVersion, setRequestVersion] = useState(0);

  const reload = useCallback(() => {
    setRequestVersion((version) => version + 1);
  }, []);

  useEffect(() => {
    let isCancelled = false;
    setIsLoading(true);
    setError(null);

    loader()
      .then((result) => {
        if (!isCancelled) {
          setData(result);
          setIsLoading(false);
        }
      })
      .catch((caught: unknown) => {
        if (!isCancelled) {
          setError(toErrorMessage(caught));
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, requestVersion]);

  return { data, error, isLoading, reload };
}

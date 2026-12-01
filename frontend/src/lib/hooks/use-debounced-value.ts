'use client';

import { useEffect, useState } from 'react';

/**
 * Retrasa la propagación de un valor (útil para búsquedas en vivo
 * sin disparar una petición por cada tecla presionada).
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timeoutId = setTimeout(() => setDebouncedValue(value), delayMs);
    return () => clearTimeout(timeoutId);
  }, [value, delayMs]);

  return debouncedValue;
}

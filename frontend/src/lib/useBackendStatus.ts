import { useEffect, useState } from 'react';

import { getHealth } from './api';

export type BackendStatus = 'checking' | 'online' | 'offline';

/** Whether the Aradhya backend answers its /health check. */
export function useBackendStatus(): BackendStatus {
  const [status, setStatus] = useState<BackendStatus>('checking');

  useEffect(() => {
    let active = true;
    getHealth()
      .then(() => active && setStatus('online'))
      .catch(() => active && setStatus('offline'));
    return () => {
      active = false;
    };
  }, []);

  return status;
}

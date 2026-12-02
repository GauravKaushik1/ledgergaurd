import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

export function useTenantSocket(jwtToken, onCommitted, onRolledBack) {
  const [socketStatus, setSocketStatus] = useState('DISCONNECTED');

  useEffect(() => {
    if (!jwtToken) return;

    const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:5000', {
      auth: { token: jwtToken }
    });

    socket.on('gateway:connected', () => setSocketStatus('CONNECTED'));
    socket.on('disconnect', () => setSocketStatus('DISCONNECTED'));
    socket.on('ledger:committed', (payload) => onCommitted?.(payload));
    socket.on('ledger:rolled_back', (payload) => onRolledBack?.(payload));

    return () => socket.disconnect();
  }, [jwtToken]);

  return socketStatus;
}

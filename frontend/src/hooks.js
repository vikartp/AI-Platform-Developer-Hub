import { useState, useEffect, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import { OBS_SERVICE_URL } from './api';

/**
 * Hook for managing theme (dark/light) with localStorage persistence.
 */
export function useTheme() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('ai-platform-theme');
    if (saved) return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ai-platform-theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return { theme, toggleTheme };
}

/**
 * Hook for Socket.io real-time connection to the observability service.
 */
export function useSocket() {
  const [connected, setConnected] = useState(false);
  const [lastMetric, setLastMetric] = useState(null);
  const [lastLog, setLastLog] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    const socket = io(OBS_SERVICE_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('🔌 Connected to observability service');
      setConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('🔌 Disconnected from observability service');
      setConnected(false);
    });

    socket.on('new-metric', (data) => {
      setLastMetric(data);
    });

    socket.on('new-log', (data) => {
      setLastLog(data);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return { connected, lastMetric, lastLog, socket: socketRef.current };
}

/**
 * Hook for polling data at an interval.
 */
export function usePolling(fetchFn, intervalMs = 30000) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const result = await fetchFn();
      setData(result);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchFn]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, intervalMs);
    return () => clearInterval(id);
  }, [refresh, intervalMs]);

  return { data, loading, error, refresh };
}

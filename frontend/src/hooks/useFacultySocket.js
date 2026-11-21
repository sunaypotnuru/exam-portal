import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { tokens, wsUrl } from '../services/api';

export const LiveContext = createContext({ connected: false, subscribe: () => () => {}, feed: [] });
export const useLive = () => useContext(LiveContext);

/**
 * One WebSocket per faculty tab. Components subscribe to events
 * (telemetry, presence, candidate_changed, submission, slot_changed, evaluation).
 */
export default function useFacultySocket(enabled) {
  const [connected, setConnected] = useState(false);
  const [feed, setFeed] = useState([]);
  const subs = useRef(new Set());

  const subscribe = useCallback((fn) => {
    subs.current.add(fn);
    return () => subs.current.delete(fn);
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    let stop = false;
    let ws = null;
    let retry = 0;
    let ping = null;
    let timer = null;
    const connect = () => {
      ws = new WebSocket(wsUrl('/ws/faculty', { token: tokens.faculty() || '' }));
      ws.onopen = () => {
        retry = 0;
        setConnected(true);
        ping = setInterval(() => ws.readyState === 1 && ws.send(JSON.stringify({ type: 'ping' })), 20000);
      };
      ws.onmessage = (ev) => {
        let m; try { m = JSON.parse(ev.data); } catch { return; }
        if (m.event === 'auth_error') {
          stop = true;
          clearInterval(ping);
          try { ws.close(); } catch { /* ignore */ }
          window.dispatchEvent(new CustomEvent('uai:faculty-unauthorized', { detail: m.detail }));
          return;
        }
        if (m.event === 'telemetry' && m.telemetry) setFeed((f) => [m.telemetry, ...f].slice(0, 2000));
        subs.current.forEach((fn) => { try { fn(m); } catch { /* ignore */ } });
      };
      ws.onclose = () => {
        setConnected(false);
        clearInterval(ping);
        if (stop) return;
        retry += 1;
        timer = setTimeout(connect, Math.min(10000, 1000 * retry));
      };
      ws.onerror = () => { try { ws.close(); } catch { /* ignore */ } };
    };
    connect();
    return () => {
      stop = true;
      clearInterval(ping);
      clearTimeout(timer);
      try {
        if (ws) ws.close();
      } catch { /* ignore */ }
    };
  }, [enabled]);

  return { connected, subscribe, feed, setFeed };
}

/** Subscribe to live events inside a component. */
export function useLiveEvent(handler, deps = []) {
  const { subscribe } = useLive();
  const h = useRef(handler);
  useEffect(() => {
    h.current = handler;
  });
  useEffect(() => subscribe((m) => {
    if (h.current) h.current(m);
  }), [subscribe, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
}

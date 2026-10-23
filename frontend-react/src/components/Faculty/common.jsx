import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { X, Inbox } from 'lucide-react';

// ---------------------------------------------------------------- formatting
export const timeAgo = (iso) => {
  if (!iso) return '—';
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${Math.floor(s)}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
};
export const fmtTime = (iso) => (iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—');
export const fmtDateTime = (iso) => (iso ? new Date(iso).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
export const fmtClock = (secs) => {
  if (secs == null) return '—';
  const s = Math.max(0, Math.floor(secs));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h ? `${h}:` : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`;
};

// ---------------------------------------------------------------- badges
export function StatusBadge({ status }) {
  const s = (status || '').toUpperCase();
  return <span className={`badge badge-${s.toLowerCase()}`}>{s === 'LAUNCHED' ? 'LIVE' : s}</span>;
}
export function CandidateStatus({ c }) {
  if (c.is_locked) return <span className="badge badge-locked">LOCKED</span>;
  if (c.is_paused) return <span className="badge badge-paused">VIVA</span>;
  if (c.status === 'REGISTERED') return <span className="badge badge-registered">NOT STARTED</span>;
  return <StatusBadge status={c.status} />;
}
export function SetBadge({ set }) {
  const l = (set || 'SET_A').split('_')[1] || 'A';
  return <span className={`set-badge set-badge-${l.toLowerCase()}`}>{l}</span>;
}
export function Sev({ s }) { return <span className={`sev sev-${s}`}>{s}</span>; }

// ---------------------------------------------------------------- layout bits
export function Modal({ title, subtitle, onClose, children, width = 640, footer }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="f-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose && onClose()}>
      <div className="f-modal" style={{ maxWidth: width }}>
        <div className="f-modal-head">
          <div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div>
          {onClose && <button className="f-icon-btn" onClick={onClose}><X size={18} /></button>}
        </div>
        <div className="f-modal-body">{children}</div>
        {footer && <div className="f-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({ title, subtitle, onClose, children, width = 880, actions }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="f-drawer-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="f-drawer" style={{ width }}>
        <div className="f-drawer-head">
          <div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{actions}<button className="f-icon-btn" onClick={onClose}><X size={18} /></button></div>
        </div>
        <div className="f-drawer-body">{children}</div>
      </div>
    </div>
  );
}

export function Stat({ icon: Icon, label, value, tone = 'blue', hint }) {
  return (
    <div className={`f-stat tone-${tone}`}>
      <div className="f-stat-icon">{Icon && <Icon size={20} />}</div>
      <div><div className="f-stat-val">{value}</div><div className="f-stat-label">{label}</div>{hint && <div className="f-stat-hint">{hint}</div>}</div>
    </div>
  );
}

export function Empty({ text = 'Nothing here yet.', icon: Icon = Inbox, children }) {
  return <div className="f-empty"><Icon size={34} /><p>{text}</p>{children}</div>;
}

export function Field({ label, hint, children, span }) {
  return (
    <label className="f-field" style={span ? { gridColumn: `span ${span}` } : undefined}>
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="f-toggle">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <i />
      <div><b>{label}</b>{hint && <small>{hint}</small>}</div>
    </label>
  );
}

// ---------------------------------------------------------------- toasts
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((text, kind = 'info', ttl = 5000) => {
    const id = Math.random().toString(36).slice(2);
    setItems((x) => [...x.slice(-4), { id, text, kind }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), ttl);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="f-toasts">{items.map((t) => <div key={t.id} className={`f-toast ${t.kind}`} onClick={() => setItems((x) => x.filter((i) => i.id !== t.id))}>{t.text}</div>)}</div>
    </ToastCtx.Provider>
  );
}

// ---------------------------------------------------------------- data hook
export function useAsync(fn, deps = [], { interval } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const reload = useCallback(async () => {
    try {
      const d = await fnRef.current();
      setData(d);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    setLoading(true);
    reload();
    if (!interval) return undefined;
    const t = setInterval(reload, interval);
    return () => clearInterval(t);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return { data, error, loading, reload, setData };
}

export function useDebounced(fn, ms = 600) {
  const t = useRef(null);
  const f = useRef(fn);
  f.current = fn;
  return useCallback(() => { clearTimeout(t.current); t.current = setTimeout(() => f.current(), ms); }, [ms]);
}

export const SEVERITIES = ['INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
export const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'];
export const LANGUAGE_OPTIONS = [
  ['python', 'Python'], ['c', 'C'], ['cpp', 'C++'], ['java', 'Java'], ['javascript', 'JavaScript'], ['typescript', 'TypeScript'],
  ['go', 'Go'], ['rust', 'Rust'], ['php', 'PHP'], ['ruby', 'Ruby'], ['r', 'R'], ['bash', 'Bash'], ['sql', 'SQL'],
];

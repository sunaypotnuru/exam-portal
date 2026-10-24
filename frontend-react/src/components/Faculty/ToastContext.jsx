import React, { useCallback, useState } from 'react';
import { ToastCtx } from './facultyUtils';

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
      <div className="f-toasts">
        {items.map((t) => (
          <div key={t.id} className={`f-toast ${t.kind}`} onClick={() => setItems((x) => x.filter((i) => i.id !== t.id))}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

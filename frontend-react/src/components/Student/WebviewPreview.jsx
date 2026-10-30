import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  Globe,
  RefreshCw,
  X,
  Monitor,
  Laptop,
  Tablet,
  Smartphone,
  Maximize2,
  Lock,
} from 'lucide-react';
import { bundle } from '../../services/webviewUtils';

const VIEWPORTS = {
  responsive: { id: 'responsive', label: 'Full', icon: Monitor, width: null, height: null },
  laptop: { id: 'laptop', label: 'Laptop 1366×768 (Chrome)', icon: Laptop, width: 1366, height: 768 },
  desktop: { id: 'desktop', label: 'Desktop 1440×900', icon: Maximize2, width: 1440, height: 900 },
  tablet: { id: 'tablet', label: 'Tablet 768×1024', icon: Tablet, width: 768, height: 1024 },
  mobile: { id: 'mobile', label: 'Mobile 375×667', icon: Smartphone, width: 375, height: 667 },
};

export default function WebviewPreview({ htmlContent, files, activeFile = 'index.html', onClose }) {
  const [key, setKey] = useState(0);
  const [preset, setPreset] = useState('responsive');
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setContainerSize({ width, height });
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const doc = useMemo(() => bundle(htmlContent || '', files), [htmlContent, files, key]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentVp = VIEWPORTS[preset] || VIEWPORTS.responsive;
  const isFixed = currentVp.width !== null;

  // Calculate dynamic scale factor so fixed devices never overflow preview pane
  let scale = 1;
  if (isFixed) {
    const availW = Math.max(100, containerSize.width - 32);
    const availH = Math.max(100, containerSize.height - 32);
    const scaleW = availW / currentVp.width;
    const scaleH = availH / currentVp.height;
    scale = Math.min(1, Math.min(scaleW, scaleH));
  }

  return (
    <div
      className="preview"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: '#0a0e17',
        color: '#e2e8f0',
        overflow: 'hidden',
        borderLeft: '1px solid #1e293b',
      }}
    >
      {/* Top Header Bar */}
      <div
        className="preview-head"
        style={{
          height: '38px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 10px',
          backgroundColor: '#0f172a',
          borderBottom: '1px solid #1e293b',
          fontSize: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Globe size={14} color="#38bdf8" />
          <span style={{ fontWeight: 700, color: '#f1f5f9', letterSpacing: '0.03em' }}>PREVIEW</span>
          <span
            style={{
              fontSize: '10px',
              backgroundColor: '#1e293b',
              color: '#38bdf8',
              padding: '2px 6px',
              borderRadius: '4px',
              fontWeight: 600,
            }}
          >
            sandboxed
          </span>
        </div>

        {/* Viewport Selector Toolbar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#070a10',
            padding: '2px',
            borderRadius: '6px',
            border: '1px solid #1e293b',
            gap: '2px',
          }}
        >
          {Object.values(VIEWPORTS).map((vp) => {
            const Icon = vp.icon;
            const active = preset === vp.id;
            return (
              <button
                key={vp.id}
                onClick={() => setPreset(vp.id)}
                title={vp.label}
                style={{
                  background: active ? '#1e293b' : 'transparent',
                  color: active ? '#38bdf8' : '#64748b',
                  border: 'none',
                  borderRadius: '4px',
                  padding: '3px 7px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '11px',
                  fontWeight: active ? 600 : 400,
                  transition: 'all 0.15s ease',
                }}
              >
                <Icon size={13} />
                <span className="vp-label">{vp.id === 'responsive' ? 'Full' : vp.id === 'laptop' ? 'Chrome' : vp.id}</span>
              </button>
            );
          })}
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <button
            onClick={() => setKey((k) => k + 1)}
            title="Reload Preview"
            style={{
              background: '#1e293b',
              border: '1px solid #334155',
              color: '#94a3b8',
              padding: '4px 8px',
              borderRadius: '4px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '11px',
            }}
          >
            <RefreshCw size={12} /> Reload
          </button>
          <button
            onClick={onClose}
            title="Close Preview"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#64748b',
              padding: '4px',
              borderRadius: '4px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Simulated Chrome Address Bar */}
      <div
        style={{
          height: '28px',
          backgroundColor: '#090d16',
          borderBottom: '1px solid #1e293b',
          display: 'flex',
          alignItems: 'center',
          padding: '0 12px',
          fontSize: '11px',
          color: '#64748b',
          gap: '8px',
        }}
      >
        <Lock size={11} color="#10b981" />
        <span style={{ color: '#94a3b8', fontFamily: "'JetBrains Mono', Consolas, monospace" }}>
          http://localhost:3000/{activeFile || 'index.html'}
        </span>
        {isFixed && (
          <span style={{ marginLeft: 'auto', fontSize: '10px', color: '#64748b' }}>
            {currentVp.width} × {currentVp.height} px {scale < 1 ? `(${Math.round(scale * 100)}%)` : ''}
          </span>
        )}
      </div>

      {/* Main Viewport Container */}
      <div
        ref={containerRef}
        style={{
          flex: 1,
          overflow: 'auto',
          display: 'flex',
          alignItems: isFixed ? 'flex-start' : 'stretch',
          justifyContent: isFixed ? 'center' : 'stretch',
          backgroundColor: isFixed ? '#070a12' : '#ffffff',
          padding: isFixed ? '16px' : '0',
          position: 'relative',
        }}
      >
        {!isFixed ? (
          <iframe
            key={key}
            title="HTML Preview"
            sandbox="allow-scripts allow-modals"
            srcDoc={doc || '<p style="font-family:sans-serif;color:#64748b;padding:20px;text-align:center;">Your webpage will render here.</p>'}
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              backgroundColor: '#ffffff',
            }}
          />
        ) : (
          <div
            style={{
              width: `${currentVp.width}px`,
              height: `${currentVp.height}px`,
              transform: `scale(${scale})`,
              transformOrigin: 'top center',
              boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.8), 0 0 0 1px #334155',
              borderRadius: '8px',
              overflow: 'hidden',
              backgroundColor: '#ffffff',
              flexShrink: 0,
            }}
          >
            <iframe
              key={key}
              title="HTML Preview Device"
              sandbox="allow-scripts allow-modals"
              srcDoc={doc || '<p style="font-family:sans-serif;color:#64748b;padding:20px;text-align:center;">Your webpage will render here.</p>'}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                backgroundColor: '#ffffff',
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

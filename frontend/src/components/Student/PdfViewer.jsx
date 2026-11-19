import React, { useState, useRef } from 'react';
import { FileText, Download, Maximize2, Minimize2, RefreshCw, ExternalLink, Shield } from 'lucide-react';
import { studentApi } from '../../services/api';

export default function PdfViewer({ filePath, fileInfo, theme = 'light' }) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const containerRef = useRef(null);

  const pdfUrl = studentApi.artifactUrl(filePath);
  const isDark = theme === 'dark';
  const fileName = filePath ? filePath.split('/').pop() : 'document.pdf';

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!isFullscreen) {
      if (containerRef.current.requestFullscreen) {
        containerRef.current.requestFullscreen().catch(() => {});
      }
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = pdfUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleReload = () => {
    setReloadKey((k) => k + 1);
  };

  return (
    <div
      ref={containerRef}
      className="pdf-viewer-container"
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        backgroundColor: isDark ? '#131421' : '#f8fafc',
        color: isDark ? '#e2e8f0' : '#0f172a',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* Top Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 16px',
          backgroundColor: isDark ? '#1b1c31' : '#ffffff',
          borderBottom: `1px solid ${isDark ? '#232541' : '#e2e8f0'}`,
          fontSize: '13px',
          zIndex: 10,
          boxShadow: isDark ? '0 1px 3px rgba(0,0,0,0.4)' : '0 1px 3px rgba(0,0,0,0.05)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '26px',
              height: '26px',
              borderRadius: '6px',
              backgroundColor: 'rgba(239, 68, 68, 0.15)',
              color: '#ef4444',
            }}
          >
            <FileText size={16} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: 600, fontSize: '13px', letterSpacing: '-0.01em' }}>
              {fileName}
            </span>
            <span style={{ fontSize: '11px', color: isDark ? '#94a3b8' : '#64748b' }}>
              {filePath}
            </span>
          </div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '2px 8px',
              fontSize: '10px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              borderRadius: '999px',
              backgroundColor: isDark ? '#232541' : '#f1f5f9',
              color: isDark ? '#38bdf8' : '#0284c7',
              border: `1px solid ${isDark ? '#334155' : '#cbd5e1'}`,
              marginLeft: '4px',
            }}
          >
            <Shield size={10} />
            Reference Material
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            onClick={handleReload}
            title="Reload PDF Viewer"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '5px 9px',
              fontSize: '11px',
              fontWeight: 500,
              backgroundColor: isDark ? '#232541' : '#f1f5f9',
              color: isDark ? '#e2e8f0' : '#475569',
              border: `1px solid ${isDark ? '#334155' : '#cbd5e1'}`,
              borderRadius: '5px',
              cursor: 'pointer',
              transition: 'background 0.15s ease',
            }}
          >
            <RefreshCw size={12} />
            <span>Reload</span>
          </button>

          <button
            onClick={handleDownload}
            title="Download PDF"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '5px 9px',
              fontSize: '11px',
              fontWeight: 500,
              backgroundColor: isDark ? '#232541' : '#f1f5f9',
              color: isDark ? '#e2e8f0' : '#475569',
              border: `1px solid ${isDark ? '#334155' : '#cbd5e1'}`,
              borderRadius: '5px',
              cursor: 'pointer',
              transition: 'background 0.15s ease',
            }}
          >
            <Download size={12} />
            <span>Download</span>
          </button>

          <button
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'View Fullscreen'}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '28px',
              height: '28px',
              backgroundColor: isDark ? '#232541' : '#f1f5f9',
              color: isDark ? '#e2e8f0' : '#475569',
              border: `1px solid ${isDark ? '#334155' : '#cbd5e1'}`,
              borderRadius: '5px',
              cursor: 'pointer',
            }}
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
        </div>
      </div>

      {/* Main PDF Frame */}
      <div
        style={{
          flex: 1,
          width: '100%',
          height: '100%',
          backgroundColor: '#525659',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <iframe
          key={`${filePath}-${reloadKey}`}
          src={`${pdfUrl}#toolbar=1&navpanes=1&scrollbar=1`}
          title={`PDF Preview: ${fileName}`}
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            display: 'block',
            backgroundColor: '#ffffff',
          }}
        />
      </div>
    </div>
  );
}

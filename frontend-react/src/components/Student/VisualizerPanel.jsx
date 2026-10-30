import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { BarChart2, Globe, RefreshCw, Download, ExternalLink } from 'lucide-react';
import { studentApi } from '../../services/api';
import { bundle } from '../../services/webviewUtils';

export default function VisualizerPanel({
  files = [],
  contents = {},
  onOpenFile,
  onOpenSplitPreview,
  refreshTrigger = 0,
}) {
  const [tab, setTab] = useState('plots'); // 'plots' | 'web'
  const [artifacts, setArtifacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedHtml, setSelectedHtml] = useState(null);
  const [webRefreshKey, setWebRefreshKey] = useState(0);

  const fetchArtifacts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studentApi.artifacts();
      if (res && Array.isArray(res.artifacts)) {
        setArtifacts(res.artifacts);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    studentApi.artifacts()
      .then((res) => {
        if (active && res && Array.isArray(res.artifacts)) {
          setArtifacts(res.artifacts);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [refreshTrigger]);

  const plots = useMemo(() => artifacts.filter((a) => a.type === 'image'), [artifacts]);
  const htmlFiles = useMemo(() => files.filter((f) => {
    const ext = (f.file_path || '').split('.').pop().toLowerCase();
    return ext === 'html' || ext === 'htm';
  }), [files]);

  const activeHtmlPath = useMemo(() => {
    if (selectedHtml && htmlFiles.some((f) => f.file_path === selectedHtml)) {
      return selectedHtml;
    }
    return htmlFiles[0]?.file_path || null;
  }, [selectedHtml, htmlFiles]);

  const doc = useMemo(() => {
    if (!activeHtmlPath || !contents[activeHtmlPath]) {
      return '<p style="font-family:sans-serif;color:#64748b;padding:20px;text-align:center;">Loading preview...</p>';
    }
    return bundle(contents[activeHtmlPath], contents);
  }, [activeHtmlPath, contents]);

  const handleDownload = (e, art) => {
    e.stopPropagation();
    const url = studentApi.artifactUrl(art.path);
    const a = document.createElement('a');
    a.href = url;
    a.download = art.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      className="visualizer-panel"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: '#090d16',
        color: '#e2e8f0',
        overflow: 'hidden',
      }}
    >
      {/* Top Header & Tab Switcher */}
      <div
        style={{
          padding: '12px 14px 8px',
          borderBottom: '1px solid #1e293b',
          backgroundColor: '#0d131f',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BarChart2 size={16} color="#38bdf8" />
            <span style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.05em', color: '#94a3b8' }}>
              VISUALIZER & OUTPUT
            </span>
          </div>
          <button
            onClick={fetchArtifacts}
            title="Refresh Visualizations"
            disabled={loading}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              padding: '4px',
              borderRadius: '4px',
            }}
          >
            <RefreshCw size={14} className={loading ? 'spin-icon' : ''} />
          </button>
        </div>

        {/* Tab Controls */}
        <div
          style={{
            display: 'flex',
            gap: '4px',
            backgroundColor: '#070a10',
            padding: '3px',
            borderRadius: '6px',
            border: '1px solid #1e293b',
          }}
        >
          <button
            onClick={() => setTab('plots')}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '6px 10px',
              fontSize: '12px',
              fontWeight: 500,
              borderRadius: '4px',
              border: 'none',
              cursor: 'pointer',
              backgroundColor: tab === 'plots' ? '#1e293b' : 'transparent',
              color: tab === 'plots' ? '#38bdf8' : '#64748b',
              transition: 'all 0.15s ease',
            }}
          >
            <BarChart2 size={14} />
            Plots & Charts
            {plots.length > 0 && (
              <span
                style={{
                  fontSize: '10px',
                  backgroundColor: tab === 'plots' ? '#0369a1' : '#334155',
                  color: '#ffffff',
                  padding: '1px 5px',
                  borderRadius: '10px',
                  fontWeight: 600,
                }}
              >
                {plots.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setTab('web')}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '6px 10px',
              fontSize: '12px',
              fontWeight: 500,
              borderRadius: '4px',
              border: 'none',
              cursor: 'pointer',
              backgroundColor: tab === 'web' ? '#1e293b' : 'transparent',
              color: tab === 'web' ? '#38bdf8' : '#64748b',
              transition: 'all 0.15s ease',
            }}
          >
            <Globe size={14} />
            Web & HTML
            {htmlFiles.length > 0 && (
              <span
                style={{
                  fontSize: '10px',
                  backgroundColor: tab === 'web' ? '#0369a1' : '#334155',
                  color: '#ffffff',
                  padding: '1px 5px',
                  borderRadius: '10px',
                  fontWeight: 600,
                }}
              >
                {htmlFiles.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Tab 1: Plots & Charts */}
      {tab === 'plots' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
          {plots.length === 0 ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                padding: '24px 12px',
                color: '#64748b',
              }}
            >
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  backgroundColor: '#111827',
                  border: '1px solid #1f2937',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '12px',
                  color: '#38bdf8',
                }}
              >
                <BarChart2 size={22} />
              </div>
              <h4 style={{ margin: '0 0 6px', color: '#cbd5e1', fontSize: '13px', fontWeight: 600 }}>
                No Plots Generated Yet
              </h4>
              <p style={{ margin: '0 0 16px', fontSize: '12px', lineHeight: '1.5', maxWidth: '240px' }}>
                Run your Python or ML script with Matplotlib / Seaborn. Figures are auto-captured on <code style={{ color: '#38bdf8' }}>plt.show()</code>!
              </p>

              {/* Code Snippet Helper Card */}
              <div
                style={{
                  width: '100%',
                  textAlign: 'left',
                  backgroundColor: '#060a12',
                  border: '1px solid #1e293b',
                  borderRadius: '6px',
                  padding: '10px 12px',
                  fontSize: '11px',
                  fontFamily: "'JetBrains Mono', Consolas, monospace",
                  color: '#94a3b8',
                }}
              >
                <div style={{ color: '#64748b', marginBottom: '4px' }}># Quick Example:</div>
                <div style={{ color: '#f43f5e' }}>import <span style={{ color: '#cbd5e1' }}>matplotlib.pyplot</span> as <span style={{ color: '#cbd5e1' }}>plt</span></div>
                <div style={{ color: '#cbd5e1' }}>plt.plot([1, 2, 3], [4, 5, 2])</div>
                <div style={{ color: '#cbd5e1' }}>plt.title(<span style={{ color: '#10b981' }}>"Sample Plot"</span>)</div>
                <div style={{ color: '#38bdf8', fontWeight: 600 }}>plt.show()</div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '2px' }}>
                Click a plot to inspect or open in workspace tabs:
              </div>
              {plots.map((art) => {
                const imgUrl = studentApi.artifactUrl(art.path);
                return (
                  <div
                    key={art.path}
                    onClick={() => onOpenFile && onOpenFile(art.path)}
                    style={{
                      backgroundColor: '#0c121d',
                      border: '1px solid #1e293b',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      transition: 'border-color 0.15s ease, transform 0.1s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#38bdf8')}
                    onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#1e293b')}
                  >
                    {/* Plot Thumbnail */}
                    <div
                      style={{
                        height: '130px',
                        backgroundColor: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        position: 'relative',
                      }}
                    >
                      <img
                        src={imgUrl}
                        alt={art.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'contain',
                        }}
                      />
                    </div>

                    {/* Metadata Footer */}
                    <div
                      style={{
                        padding: '8px 10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderTop: '1px solid #1e293b',
                        backgroundColor: '#0d131f',
                      }}
                    >
                      <div style={{ overflow: 'hidden' }}>
                        <div
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            color: '#f1f5f9',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {art.name}
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          {(art.size / 1024).toFixed(1)} KB • {new Date(art.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button
                          onClick={(e) => handleDownload(e, art)}
                          title="Download Image"
                          style={{
                            background: '#1e293b',
                            border: '1px solid #334155',
                            color: '#e2e8f0',
                            padding: '4px 6px',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                          }}
                        >
                          <Download size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Web & HTML Live Preview */}
      {tab === 'web' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {htmlFiles.length === 0 ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                padding: '32px 16px',
                color: '#64748b',
              }}
            >
              <Globe size={32} color="#334155" style={{ marginBottom: '12px' }} />
              <h4 style={{ margin: '0 0 6px', color: '#cbd5e1', fontSize: '13px' }}>No HTML Files in Workspace</h4>
              <p style={{ margin: 0, fontSize: '12px', maxWidth: '220px', lineHeight: '1.4' }}>
                Create an <code style={{ color: '#38bdf8' }}>index.html</code> file in your workspace to enable live web rendering.
              </p>
            </div>
          ) : (
            <>
              {/* File Selector & Action Bar */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  backgroundColor: '#0a0e17',
                  borderBottom: '1px solid #1e293b',
                  gap: '8px',
                }}
              >
                <select
                  value={activeHtmlPath || ''}
                  onChange={(e) => setSelectedHtml(e.target.value)}
                  style={{
                    flex: 1,
                    backgroundColor: '#111827',
                    border: '1px solid #334155',
                    color: '#f8fafc',
                    fontSize: '12px',
                    padding: '4px 8px',
                    borderRadius: '4px',
                  }}
                >
                  {htmlFiles.map((f) => (
                    <option key={f.file_path} value={f.file_path}>
                      {f.file_path}
                    </option>
                  ))}
                </select>

                <button
                  onClick={() => setWebRefreshKey((k) => k + 1)}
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

                {onOpenSplitPreview && (
                  <button
                    onClick={() => onOpenSplitPreview(true)}
                    title="Open side-by-side split screen"
                    style={{
                      background: '#0284c7',
                      border: 'none',
                      color: '#ffffff',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '11px',
                      fontWeight: 500,
                    }}
                  >
                    <ExternalLink size={12} /> Split View
                  </button>
                )}
              </div>

              {/* Embedded Sandboxed Iframe with Strict CSP & Bundling */}
              <div style={{ flex: 1, backgroundColor: '#ffffff', overflow: 'hidden' }}>
                <iframe
                  key={webRefreshKey}
                  title="Webview"
                  sandbox="allow-scripts allow-modals"
                  srcDoc={doc}
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 'none',
                    backgroundColor: '#ffffff',
                  }}
                />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

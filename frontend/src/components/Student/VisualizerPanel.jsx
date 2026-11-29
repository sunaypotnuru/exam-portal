import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { BarChart2, Globe, FileText, RefreshCw, Download, ExternalLink, Eye, ChevronDown, ChevronUp, ZoomIn, ZoomOut, RotateCcw, Trash2 } from 'lucide-react';
import { studentApi } from '../../services/api';
import { bundle } from '../../services/webviewUtils';
import ConfirmModal from './ConfirmModal';

export default function VisualizerPanel({
  files = [],
  contents = {},
  onOpenFile,
  onOpenSplitPreview,
  refreshTrigger = 0,
  theme = 'light',
}) {
  const [tab, setTab] = useState('plots'); // 'plots' | 'web'
  const [artifacts, setArtifacts] = useState([]);
  const [confirmClear, setConfirmClear] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedHtml, setSelectedHtml] = useState(null);
  const [expandedPlot, setExpandedPlot] = useState(null);
  const [plotZoom, setPlotZoom] = useState(100);

  const isDark = theme === 'dark';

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

  const isImageFile = (p) => /\.(png|jpg|jpeg|svg|gif|webp|bmp)$/i.test(p || '');
  const isPdfFile = (p) => /\.pdf$/i.test(p || '');
  const plots = useMemo(() => artifacts.filter((a) => a.type === 'image' || isImageFile(a.path)), [artifacts]);
  const pdfDocs = useMemo(() => artifacts.filter((a) => a.type === 'pdf' || isPdfFile(a.path)), [artifacts]);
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
    if (!activeHtmlPath || contents[activeHtmlPath] === undefined) {
      return `<p style="font-family:sans-serif;color:${theme === 'dark' ? '#94a3b8' : '#64748b'};padding:20px;text-align:center;">Loading preview...</p>`;
    }
    return bundle(contents[activeHtmlPath], contents, theme);
  }, [activeHtmlPath, contents, theme]);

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
        backgroundColor: isDark ? '#131421' : '#f8fafc',
        color: isDark ? '#e2e8f0' : '#0f172a',
        overflow: 'hidden',
      }}
    >
      {/* Top Header & Tab Switcher */}
      <div
        style={{
          padding: '12px 14px 8px',
          borderBottom: `1px solid ${isDark ? '#232541' : '#e2e8f0'}`,
          backgroundColor: isDark ? '#1b1c31' : '#ffffff',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BarChart2 size={16} color="#0284c7" />
            <span style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.05em', color: isDark ? '#94a3b8' : '#475569' }}>
              VISUALIZER & OUTPUT
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            {tab === 'plots' && plots.length > 0 && (
              <>
                <button
                  onClick={() => setPlotZoom((z) => Math.max(60, z - 15))}
                  title="Zoom Out Figures"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: isDark ? '#94a3b8' : '#64748b',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '3px',
                    borderRadius: '4px',
                  }}
                >
                  <ZoomOut size={13} />
                </button>
                <span style={{ fontSize: '10px', color: '#64748b', minWidth: '30px', textAlign: 'center' }}>
                  {plotZoom}%
                </span>
                <button
                  onClick={() => setPlotZoom((z) => Math.min(200, z + 15))}
                  title="Zoom In Figures"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: isDark ? '#94a3b8' : '#64748b',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '3px',
                    borderRadius: '4px',
                  }}
                >
                  <ZoomIn size={13} />
                </button>
                <button
                  onClick={() => setPlotZoom(100)}
                  title="Reset Figure Zoom"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: isDark ? '#94a3b8' : '#64748b',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '3px',
                    borderRadius: '4px',
                  }}
                >
                  <RotateCcw size={12} />
                </button>
                <button
                  onClick={() => setConfirmClear(true)}
                  title="Clear Visualizations"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: isDark ? '#94a3b8' : '#64748b',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '3px',
                    borderRadius: '4px',
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </>
            )}
            <button
              onClick={fetchArtifacts}
              title="Refresh Visualizations"
              disabled={loading}
              style={{
                background: 'transparent',
                border: 'none',
                color: isDark ? '#94a3b8' : '#64748b',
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
        </div>

        {/* Tab Controls */}
        <div
          style={{
            display: 'flex',
            gap: '4px',
            backgroundColor: isDark ? '#050a14' : '#f1f5f9',
            padding: '3px',
            borderRadius: '6px',
            border: `1px solid ${isDark ? '#232541' : '#cbd5e1'}`,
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
              fontWeight: 600,
              borderRadius: '4px',
              border: 'none',
              cursor: 'pointer',
              backgroundColor: tab === 'plots' ? (isDark ? '#232541' : '#ffffff') : 'transparent',
              color: tab === 'plots' ? (isDark ? '#00e8c6' : '#0284c7') : (isDark ? '#94a3b8' : '#64748b'),
              boxShadow: tab === 'plots' && !isDark ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <BarChart2 size={14} />
            Plots & Charts
            {plots.length > 0 && (
              <span
                style={{
                  fontSize: '10px',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  padding: '1px 5px',
                  borderRadius: '10px',
                  fontWeight: 700,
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
              fontWeight: 600,
              borderRadius: '4px',
              border: 'none',
              cursor: 'pointer',
              backgroundColor: tab === 'web' ? (isDark ? '#232541' : '#ffffff') : 'transparent',
              color: tab === 'web' ? (isDark ? '#00e8c6' : '#0284c7') : (isDark ? '#94a3b8' : '#64748b'),
              boxShadow: tab === 'web' && !isDark ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <Globe size={14} />
            Web & HTML
            {htmlFiles.length > 0 && (
              <span
                style={{
                  fontSize: '10px',
                  backgroundColor: isDark ? '#334155' : '#cbd5e1',
                  color: isDark ? '#ffffff' : '#0f172a',
                  padding: '1px 5px',
                  borderRadius: '10px',
                  fontWeight: 700,
                }}
              >
                {htmlFiles.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setTab('docs')}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '6px 10px',
              fontSize: '12px',
              fontWeight: 600,
              borderRadius: '4px',
              border: 'none',
              cursor: 'pointer',
              backgroundColor: tab === 'docs' ? (isDark ? '#232541' : '#ffffff') : 'transparent',
              color: tab === 'docs' ? (isDark ? '#00e8c6' : '#0284c7') : (isDark ? '#94a3b8' : '#64748b'),
              boxShadow: tab === 'docs' && !isDark ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <FileText size={14} color="#ef4444" />
            Documents
            {pdfDocs.length > 0 && (
              <span
                style={{
                  fontSize: '10px',
                  backgroundColor: '#ef4444',
                  color: '#ffffff',
                  padding: '1px 5px',
                  borderRadius: '10px',
                  fontWeight: 700,
                }}
              >
                {pdfDocs.length}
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
                  backgroundColor: isDark ? '#111827' : '#f1f5f9',
                  border: `1px solid ${isDark ? '#1f2937' : '#cbd5e1'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '12px',
                  color: '#0284c7',
                }}
              >
                <BarChart2 size={22} />
              </div>
              <h4 style={{ margin: '0 0 6px', color: isDark ? '#cbd5e1' : '#1e293b', fontSize: '13px', fontWeight: 600 }}>
                No Plots Generated Yet
              </h4>
              <p style={{ margin: '0 0 16px', fontSize: '12px', lineHeight: '1.5', maxWidth: '240px' }}>
                Run your Python or ML script with Matplotlib / Seaborn. Figures are auto-captured on <code style={{ color: '#0284c7' }}>plt.show()</code>!
              </p>

              {/* Code Snippet Helper Card */}
              <div
                style={{
                  width: '100%',
                  textAlign: 'left',
                  backgroundColor: isDark ? '#060a12' : '#ffffff',
                  border: `1px solid ${isDark ? '#1e293b' : '#cbd5e1'}`,
                  borderRadius: '6px',
                  padding: '10px 12px',
                  fontSize: '11px',
                  fontFamily: "'JetBrains Mono', Consolas, monospace",
                  color: isDark ? '#94a3b8' : '#475569',
                }}
              >
                <div style={{ color: '#64748b', marginBottom: '4px' }}># Quick Example:</div>
                <div style={{ color: '#f43f5e' }}>import <span style={{ color: isDark ? '#cbd5e1' : '#1e293b' }}>matplotlib.pyplot</span> as <span style={{ color: isDark ? '#cbd5e1' : '#1e293b' }}>plt</span></div>
                <div style={{ color: isDark ? '#cbd5e1' : '#1e293b' }}>plt.plot([1, 2, 3], [4, 5, 2])</div>
                <div style={{ color: isDark ? '#cbd5e1' : '#1e293b' }}>plt.title(<span style={{ color: '#059669' }}>"Sample Plot"</span>)</div>
                <div style={{ color: '#0284c7', fontWeight: 600 }}>plt.show()</div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontSize: '11px', color: '#64748b', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Generated Figures ({plots.length}):</span>
                <span style={{ fontSize: '10px', color: '#0284c7' }}>Click to view full graph</span>
              </div>
              {plots.map((art) => {
                const imgUrl = studentApi.artifactUrl(art.path);
                const isExpanded = expandedPlot === art.path;
                return (
                  <div
                    key={art.path}
                    className="plot-card"
                    data-path={art.path}
                    style={{
                      backgroundColor: isDark ? '#1b1c31' : '#ffffff',
                      border: `1px solid ${isDark ? '#232541' : '#e2e8f0'}`,
                      borderRadius: '8px',
                      overflow: 'hidden',
                      boxShadow: isDark ? 'none' : '0 2px 4px rgba(0,0,0,0.04)',
                      transition: 'border-color 0.15s ease',
                    }}
                  >
                    {/* Plot Thumbnail / Clickable to view */}
                    <div
                      onClick={() => onOpenFile && onOpenFile(art.path)}
                      title="Click to open graph in editor tab"
                      style={{
                        height: isExpanded ? `${Math.round(240 * (plotZoom / 100))}px` : `${Math.round(140 * (plotZoom / 100))}px`,
                        backgroundColor: isDark ? '#131421' : '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        position: 'relative',
                        cursor: 'pointer',
                        transition: 'height 0.2s ease',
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

                    {/* Metadata & Actions Footer */}
                    <div
                      style={{
                        padding: '8px 10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderTop: `1px solid ${isDark ? '#232541' : '#e2e8f0'}`,
                        backgroundColor: isDark ? '#17182b' : '#f8fafc',
                      }}
                    >
                      <div style={{ overflow: 'hidden', flex: 1 }}>
                        <div
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            color: isDark ? '#f1f5f9' : '#0f172a',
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
                          onClick={() => setExpandedPlot(isExpanded ? null : art.path)}
                          title={isExpanded ? "Collapse View" : "Expand View"}
                          style={{
                            background: isDark ? '#232541' : '#ffffff',
                            border: `1px solid ${isDark ? '#32365c' : '#cbd5e1'}`,
                            color: isDark ? '#e2e8f0' : '#334155',
                            padding: '4px 6px',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                          }}
                        >
                          {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>
                        <button
                          onClick={() => onOpenFile && onOpenFile(art.path)}
                          title="Open Graph in Editor Tab"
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
                            fontWeight: 600,
                          }}
                        >
                          <Eye size={12} /> View
                        </button>
                        <button
                          onClick={(e) => handleDownload(e, art)}
                          title="Download Image"
                          style={{
                            background: isDark ? '#232541' : '#ffffff',
                            border: `1px solid ${isDark ? '#32365c' : '#cbd5e1'}`,
                            color: isDark ? '#e2e8f0' : '#334155',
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

      {/* Tab 2: Web & HTML */}
      {tab === 'web' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '12px', overflow: 'hidden' }}>
          {htmlFiles.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 12px', color: '#64748b' }}>
              <Globe size={24} style={{ marginBottom: '8px', color: '#0284c7' }} />
              <h4 style={{ color: isDark ? '#cbd5e1' : '#1e293b', fontSize: '13px', marginBottom: '6px' }}>No HTML Files</h4>
              <p style={{ fontSize: '12px', lineHeight: '1.5' }}>Create an <code style={{ color: '#0284c7' }}>index.html</code> file to preview live web applications.</p>
            </div>
          ) : (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <select
                  value={activeHtmlPath || ''}
                  onChange={(e) => setSelectedHtml(e.target.value)}
                  style={{
                    flex: 1,
                    backgroundColor: isDark ? '#17182b' : '#ffffff',
                    color: isDark ? '#f1f5f9' : '#0f172a',
                    border: `1px solid ${isDark ? '#232541' : '#cbd5e1'}`,
                    borderRadius: '6px',
                    padding: '6px 8px',
                    fontSize: '12px',
                    fontFamily: "'JetBrains Mono', Consolas, monospace",
                  }}
                >
                  {htmlFiles.map((f) => (
                    <option key={f.file_path} value={f.file_path}>
                      {f.file_path}
                    </option>
                  ))}
                </select>
                <button
                  onClick={onOpenSplitPreview}
                  title="Open in Side-by-Side Split View"
                  style={{
                    marginLeft: '8px',
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '6px 10px',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <ExternalLink size={12} /> Split View
                </button>
              </div>

              {/* Sandboxed Mini Preview Container */}
              <div
                style={{
                  flex: 1,
                  border: `1px solid ${isDark ? '#232541' : '#cbd5e1'}`,
                  borderRadius: '6px',
                  overflow: 'hidden',
                  backgroundColor: isDark ? '#131421' : '#ffffff',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <iframe
                  title="Mini HTML Preview"
                  sandbox="allow-scripts"
                  srcDoc={doc}
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 'none',
                    backgroundColor: isDark ? '#0b0f19' : '#ffffff',
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: PDF & Reference Documents */}
      {tab === 'docs' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
          {pdfDocs.length === 0 ? (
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
                  borderRadius: '50%',
                  backgroundColor: isDark ? '#1b1c31' : '#e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '10px',
                  color: isDark ? '#94a3b8' : '#64748b',
                }}
              >
                <FileText size={22} color="#ef4444" />
              </div>
              <p style={{ margin: '0 0 6px', fontSize: '13px', fontWeight: 600 }}>No PDF documents attached</p>
              <p style={{ margin: 0, fontSize: '11px', maxWidth: '280px', lineHeight: '1.4' }}>
                Starter PDF files, problem manuals, and reference question papers provided by faculty will appear here.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {pdfDocs.map((docItem) => (
                <div
                  key={docItem.path}
                  style={{
                    backgroundColor: isDark ? '#1b1c31' : '#ffffff',
                    border: `1px solid ${isDark ? '#232541' : '#e2e8f0'}`,
                    borderRadius: '8px',
                    padding: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                      <FileText size={18} color="#ef4444" style={{ flexShrink: 0 }} />
                      <div style={{ overflow: 'hidden' }}>
                        <div style={{ fontSize: '13px', fontWeight: 600, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                          {docItem.name}
                        </div>
                        <div style={{ fontSize: '11px', color: isDark ? '#94a3b8' : '#64748b' }}>
                          {docItem.size ? `${(docItem.size / 1024).toFixed(1)} KB` : 'Reference Document'}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        onClick={() => onOpenFile && onOpenFile(docItem.path)}
                        title="Open in Code Editor Tab"
                        style={{
                          backgroundColor: '#0284c7',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '5px',
                          padding: '4px 8px',
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Eye size={12} /> View
                      </button>
                      <button
                        onClick={(e) => handleDownload(e, docItem)}
                        title="Download Document"
                        style={{
                          backgroundColor: isDark ? '#232541' : '#f1f5f9',
                          color: isDark ? '#e2e8f0' : '#475569',
                          border: `1px solid ${isDark ? '#334155' : '#cbd5e1'}`,
                          borderRadius: '5px',
                          padding: '4px 7px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <Download size={12} />
                      </button>
                    </div>
                  </div>
                  {/* Inline preview frame */}
                  <div style={{ height: '220px', borderRadius: '6px', overflow: 'hidden', border: `1px solid ${isDark ? '#232541' : '#e2e8f0'}` }}>
                    <iframe
                      src={`${studentApi.artifactUrl(docItem.path)}#toolbar=0&navpanes=0`}
                      title={docItem.name}
                      style={{ width: '100%', height: '100%', border: 'none', backgroundColor: '#ffffff' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {confirmClear && (
        <ConfirmModal
          isOpen={confirmClear}
          title="Clear Visualizations"
          message="Clear all generated charts, graphs, and plots from the preview panel?"
          confirmText="Clear Panel"
          confirmStyle="danger"
          icon="trash"
          onConfirm={() => setArtifacts([])}
          onClose={() => setConfirmClear(false)}
        />
      )}
    </div>
  );
}

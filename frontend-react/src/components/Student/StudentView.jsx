import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  BookOpen, CheckCircle, Clock, Database, FileCode, FilePlus, FlaskConical, Globe, Lock, Maximize2, MessageSquare,
  Pencil, Play, Save, ShieldAlert, ShieldCheck, Trash2, Wifi, WifiOff, X, Files,
} from 'lucide-react';
import TerminalPanel from './TerminalPanel';
import WebviewPreview from './WebviewPreview';
import LockdownOverlay from './LockdownOverlay';
import AssistantModal from './AssistantModal';
import { QuestionPanel, TestsPanel, DatabasePanel, MessagesPanel } from './SidePanels';
import UAILogo from '../Common/UAILogo';
import useProctoring from '../../hooks/useProctoring';
import { studentApi, draftStore } from '../../services/api';
import { voiceAnnouncer } from '../../services/voice';
import { registerJellyFishTheme, setupErrorLens, setupAutoCloseTag, registerPylanceIntelliSense } from '../../services/editorExtensions';

const LANG_BY_EXT = {
  py: 'python', c: 'c', h: 'c', cpp: 'cpp', cc: 'cpp', cxx: 'cpp', hpp: 'cpp', java: 'java', js: 'javascript', mjs: 'javascript', cjs: 'javascript',
  ts: 'typescript', go: 'go', rs: 'rust', php: 'php', rb: 'ruby', r: 'r', sh: 'shell', bash: 'shell', sql: 'sql', html: 'html', htm: 'html',
  css: 'css', json: 'json', md: 'markdown', xml: 'xml', yaml: 'yaml', yml: 'yaml', txt: 'plaintext', csv: 'plaintext',
};
const RUNNABLE = { py: 'python', c: 'c', cpp: 'cpp', cc: 'cpp', cxx: 'cpp', java: 'java', js: 'javascript', mjs: 'javascript', cjs: 'javascript', ts: 'typescript', go: 'go', rs: 'rust', php: 'php', rb: 'ruby', r: 'r', sh: 'bash', bash: 'bash', sql: 'sql' };
const ext = (p) => (p || '').split('.').pop().toLowerCase();
const monacoLang = (p) => LANG_BY_EXT[ext(p)] || 'plaintext';
const runLang = (p) => RUNNABLE[ext(p)] || null;
const fmt = (secs) => {
  const s = Math.max(0, Math.floor(secs));
  return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const BULK_INSERT_CHARS = 160;

export default function StudentView({ state, setState, connected, agentOnline, messages, setMessages, onSubmitted }) {
  const roll = state.roll_number;
  const backupKey = `uai_unsaved_${state.slot?.id}_${roll}`;
  const [files, setFiles] = useState([]); // [{file_path}]
  const [contents, setContents] = useState({});
  const [dirty, setDirty] = useState({});
  const [readOnly, setReadOnly] = useState([]);
  const [activeFile, setActiveFile] = useState(null);
  const [tabs, setTabs] = useState([]);
  const [paper, setPaper] = useState(null);
  const [side, setSide] = useState('files');
  const [isFullscreen, setIsFullscreen] = useState(!!document.fullscreenElement);
  const [assistant, setAssistant] = useState(null);
  const [saveStatus, setSaveStatus] = useState('saved');
  const [lastSaved, setLastSaved] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [running, setRunning] = useState(false);
  const [newName, setNewName] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const [disconnectedSecs, setDisconnectedSecs] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const termRef = useRef(null);
  const contentsRef = useRef(contents);
  const dirtyRef = useRef(dirty);
  const keystrokesRef = useRef(0);
  const clipRef = useRef('');
  const internalEditRef = useRef(false);
  const savingRef = useRef(false);
  const announcedRef = useRef({});

  useEffect(() => {
    contentsRef.current = contents;
    dirtyRef.current = dirty;
  }, [contents, dirty]);

  const toast = useCallback((text, kind = 'warn') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t.slice(-3), { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);

  const workable = state.status === 'ACTIVE' && !state.is_locked && !state.is_paused && state.slot?.status === 'LAUNCHED';

  // ---- server timer (local countdown anchored to server tick) --------------------
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const anchor = state.timing?.localAnchor || now;
  const remaining = state.is_paused
    ? Math.max(0, state.timing?.remaining_seconds ?? 0)
    : Math.max(0, (state.timing?.remaining_seconds ?? 0) - (now - anchor) / 1000);
  const timeOver = state.timing?.started && remaining <= 0 && !state.is_paused;

  const lastRemainingRef = useRef(remaining);
  useEffect(() => {
    if (state.is_paused) return;
    // If extra time was added by invigilator, re-arm countdown thresholds above current remaining
    if (remaining > lastRemainingRef.current + 30) {
      for (const m of [30, 10, 5, 1]) {
        if (remaining > m * 60) {
          delete announcedRef.current[m];
        }
      }
    }
    lastRemainingRef.current = remaining;

    const mins = Math.ceil(remaining / 60);
    for (const m of [30, 10, 5, 1]) {
      if (mins === m && !announcedRef.current[m] && remaining > 0 && remaining <= m * 60) {
        announcedRef.current[m] = true;
        voiceAnnouncer.speak(`Attention: ${m} minute${m > 1 ? 's' : ''} remaining.`, true);
        toast(`${m} minute${m > 1 ? 's' : ''} remaining`, 'info');
      }
    }
  }, [remaining, state.is_paused, toast]);

  useEffect(() => {
    if (!connected) {
      const t = setInterval(() => setDisconnectedSecs((s) => s + 1), 1000);
      return () => {
        clearInterval(t);
        setDisconnectedSecs(0);
      };
    }
    return undefined;
  }, [connected]);

  // ---- initial load ---------------------------------------------------------------
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [fres, pres] = await Promise.all([studentApi.files(), studentApi.paper()]);
        if (!alive) return;
        const map = {};
        fres.files.filter((f) => !f.is_directory).forEach((f) => { map[f.file_path] = f.file_content || ''; });
        let restoredDirty = {};
        try {
          const backup = JSON.parse(draftStore.get(backupKey) || '{}');
          Object.entries(backup).forEach(([p, c]) => { if (map[p] !== c) { map[p] = c; restoredDirty[p] = true; } });
        } catch { restoredDirty = {}; }
        const list = Object.keys(map).sort().map((p) => ({ file_path: p }));
        setFiles(list);
        setContents(map);
        setDirty(restoredDirty);
        setReadOnly(fres.read_only || []);
        setPaper(pres);
        const first = list.find((f) => runLang(f.file_path)) || list[0];
        if (first) { setActiveFile(first.file_path); setTabs([first.file_path]); }
        if (Object.keys(restoredDirty).length) toast('Restored unsaved changes from this browser.', 'info');
      } catch (e) {
        toast(`Could not load workspace: ${e.message}`, 'error');
      }
    })();
    return () => { alive = false; };
  }, [roll]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- autosave -----------------------------------------------------------------------
  const saveAll = useCallback(async ({ all = false } = {}) => {
    const dirtyPaths = Object.keys(dirtyRef.current).filter((p) => dirtyRef.current[p]);
    const paths = all ? Object.keys(contentsRef.current) : dirtyPaths;
    if (!paths.length) return true;
    if (savingRef.current) return false;
    savingRef.current = true;
    setSaveStatus('saving');
    const payload = paths.filter((p) => !readOnly.includes(p)).map((p) => ({ file_path: p, file_content: contentsRef.current[p] ?? '' }));
    const ks = keystrokesRef.current;
    try {
      if (payload.length) await studentApi.save(payload, ks);
      keystrokesRef.current -= ks;
      setDirty((d) => {
        const n = { ...d };
        paths.forEach((p) => {
          if (n[p] && contentsRef.current[p] === payload.find((x) => x.file_path === p)?.file_content) {
            delete n[p];
          }
        });
        const remainingDirty = Object.keys(n).filter((k) => n[k]);
        if (!remainingDirty.length) {
          draftStore.remove(backupKey);
        } else {
          try {
            draftStore.set(backupKey, JSON.stringify(Object.fromEntries(remainingDirty.map((k) => [k, contentsRef.current[k]]))));
          } catch { /* ignore */ }
        }
        return n;
      });
      setSaveStatus('saved');
      setLastSaved(new Date());
      return true;
    } catch (e) {
      setSaveStatus('error');
      if (e.status && e.status !== 0 && e.status !== 503) toast(`Save failed: ${e.message}`, 'error');
      throw e;
    } finally {
      savingRef.current = false;
    }
  }, [backupKey, readOnly, toast]);

  useEffect(() => {
    const t = setInterval(() => {
      if (workable && Object.values(dirtyRef.current).some(Boolean)) saveAll().catch(() => {});
    }, 4000);
    return () => clearInterval(t);
  }, [workable, saveAll]);

  // final flush when time runs out (server grace window)
  useEffect(() => { if (timeOver) saveAll({ all: true }).catch(() => {}); }, [timeOver]); // eslint-disable-line react-hooks/exhaustive-deps

  // local backup of unsaved edits (debounced by 500ms so keystrokes stay 60fps)
  useEffect(() => {
    const d = Object.keys(dirty).filter((p) => dirty[p]);
    if (!d.length) return undefined;
    const timer = setTimeout(() => {
      try {
        draftStore.set(backupKey, JSON.stringify(Object.fromEntries(d.map((p) => [p, contents[p]]))));
      } catch { /* ignore */ }
    }, 500);
    return () => clearTimeout(timer);
  }, [contents, dirty, backupKey]);

  // ---- proctoring -------------------------------------------------------------------
  useProctoring({
    enabled: state.status === 'ACTIVE',
    onFullscreenChange: setIsFullscreen,
    onBlocked: (m) => toast(m, 'warn'),
    onServerResult: (r) => { if (r && !r.throttled) setState((s) => ({ ...s, violation_points: r.violation_points, is_locked: r.is_locked || s.is_locked })); },
  });

  // ---- editor wiring ----------------------------------------------------------------
  const beforeMount = (monaco) => { registerJellyFishTheme(monaco); registerPylanceIntelliSense(monaco); };
  const onMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    setupErrorLens(editor, monaco);
    setupAutoCloseTag(editor, monaco);
    const K = monaco.KeyMod.CtrlCmd;
    const selText = () => {
      const model = editor.getModel();
      const sel = editor.getSelection();
      if (!model || !sel) return '';
      if (sel.isEmpty()) return `${model.getLineContent(sel.startLineNumber)}\n`;
      return model.getValueInRange(sel);
    };
    editor.addCommand(K | monaco.KeyCode.KeyC, () => {
      const text = selText();
      clipRef.current = text;
      if (typeof window !== 'undefined') window.__uai_internal_clip = text;
    });
    editor.addCommand(K | monaco.KeyCode.KeyX, () => {
      const text = selText();
      clipRef.current = text;
      if (typeof window !== 'undefined') window.__uai_internal_clip = text;
      const sel = editor.getSelection();
      if (!sel) return;
      const range = sel.isEmpty() ? new monaco.Range(sel.startLineNumber, 1, sel.startLineNumber + 1, 1) : sel;
      editor.executeEdits('uai-cut', [{ range, text: '' }]);
    });
    editor.addCommand(K | monaco.KeyCode.KeyV, () => {
      if (!clipRef.current) return;
      internalEditRef.current = true;
      editor.executeEdits('uai-paste', editor.getSelections().map((s) => ({ range: s, text: clipRef.current, forceMoveMarkers: true })));
      setTimeout(() => { internalEditRef.current = false; }, 0);
    });
    editor.addCommand(K | monaco.KeyCode.KeyS, () => { saveAll().catch(() => {}); });
    editor.addCommand(K | monaco.KeyCode.Enter, () => termRef.current && termRef.current.run());
    editor.onDidChangeModelContent((e) => {
      if (e.isFlush) return;
      let typed = 0;
      for (const ch of e.changes) {
        const len = ch.text.length;
        if (len <= 2) typed += 1;
        if (len >= BULK_INSERT_CHARS && !e.isUndoing && !e.isRedoing && !internalEditRef.current) {
          studentApi.telemetry('BULK_INSERT', { detail: `${len} characters inserted at once in ${editor.getModel()?.uri.path}`, length: len }).catch(() => {});
        }
      }
      keystrokesRef.current += typed;
    });
  };

  const handleChange = (value) => {
    if (!activeFile || readOnly.includes(activeFile)) return;
    setContents((c) => ({ ...c, [activeFile]: value ?? '' }));
    setDirty((d) => ({ ...d, [activeFile]: true }));
    setSaveStatus('dirty');
  };

  const setDiagnostics = useCallback((diags, file) => {
    const monaco = monacoRef.current;
    if (!monaco) return;
    monaco.editor.getModels().forEach((m) => {
      const p = m.uri.path.replace(/^\//, '');
      if (p === file || p.endsWith(`/${file}`)) {
        monaco.editor.setModelMarkers(m, 'uai', (diags || []).map((d) => ({
          startLineNumber: d.line, startColumn: d.column || 1, endLineNumber: d.line, endColumn: 1000,
          message: d.message, severity: d.severity === 'warning' ? monaco.MarkerSeverity.Warning : monaco.MarkerSeverity.Error,
        })));
      }
    });
  }, []);

  // ---- file operations -------------------------------------------------------------------
  const allowed = state.slot?.allowed_languages || [];
  const openFile = (p) => { setActiveFile(p); setTabs((t) => (t.includes(p) ? t : [...t, p])); };
  const closeTab = (p, e) => {
    e.stopPropagation();
    setTabs((t) => {
      const n = t.filter((x) => x !== p);
      if (activeFile === p) setActiveFile(n[n.length - 1] || null);
      return n;
    });
  };
  const validName = (name) => {
    const n = (name || '').trim().replace(/\\/g, '/');
    if (!n || n.startsWith('/') || n.includes('..') || n.split('/').some((s) => s.startsWith('.') || !s)) return 'Invalid file name.';
    if (!/^[\w\-./ ]+$/.test(n)) return 'Use letters, digits, - _ . / only.';
    if (!n.includes('.')) return 'Add a file extension (e.g. .py, .cpp, .sql).';
    const lang = runLang(n);
    if (lang && allowed.length && !allowed.includes(lang)) return `${lang} is not permitted in this exam.`;
    if (contents[n] !== undefined) return 'A file with that name already exists.';
    return null;
  };
  const createFile = async () => {
    const err = validName(newName);
    if (err) { toast(err, 'error'); return; }
    const p = newName.trim();
    setContents((c) => ({ ...c, [p]: '' }));
    setFiles((f) => [...f, { file_path: p }].sort((a, b) => a.file_path.localeCompare(b.file_path)));
    setDirty((d) => ({ ...d, [p]: true }));
    setNewName(null);
    openFile(p);
    try {
      await studentApi.save([{ file_path: p, file_content: '' }]);
      setDirty((d) => {
        const n = { ...d };
        if (contentsRef.current[p] === '') delete n[p];
        return n;
      });
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  const deleteFile = async (p) => {
    if (readOnly.includes(p)) { toast('Question-paper files cannot be deleted.', 'error'); return; }
    if (!window.confirm(`Delete ${p}? This cannot be undone.`)) return;
    try {
      await studentApi.remove(p);
      const monaco = monacoRef.current;
      if (monaco) {
        const oldModel = monaco.editor.getModels().find((m) => m.uri.path.replace(/^\//, '') === p || m.uri.path.endsWith(`/${p}`));
        if (oldModel) oldModel.dispose();
      }
      setFiles((f) => f.filter((x) => x.file_path !== p));
      setContents((c) => { const n = { ...c }; delete n[p]; return n; });
      setDirty((d) => { const n = { ...d }; delete n[p]; return n; });
      setTabs((t) => t.filter((x) => x !== p));
      try {
        const backup = JSON.parse(draftStore.get(backupKey) || '{}');
        if (backup[p]) {
          delete backup[p];
          draftStore.set(backupKey, JSON.stringify(backup));
        }
      } catch { /* ignore */ }
      if (activeFile === p) setActiveFile(null);
    } catch (e) { toast(e.message, 'error'); }
  };
  const renameFile = async () => {
    const { from, to } = renaming;
    const err = to === from ? null : validName(to);
    if (err) { toast(err, 'error'); return; }
    if (to === from) { setRenaming(null); return; }
    try {
      await saveAll();
      await studentApi.rename(from, to.trim());
      const monaco = monacoRef.current;
      if (monaco) {
        const oldModel = monaco.editor.getModels().find((m) => m.uri.path.replace(/^\//, '') === from || m.uri.path.endsWith(`/${from}`));
        if (oldModel) oldModel.dispose();
      }
      setContents((c) => { const n = { ...c, [to.trim()]: c[from] }; delete n[from]; return n; });
      setDirty((d) => { const n = { ...d }; if (n[from]) { n[to.trim()] = true; delete n[from]; } return n; });
      setFiles((f) => f.map((x) => (x.file_path === from ? { file_path: to.trim() } : x)).sort((a, b) => a.file_path.localeCompare(b.file_path)));
      setTabs((t) => t.map((x) => (x === from ? to.trim() : x)));
      if (activeFile === from) setActiveFile(to.trim());
      setRenaming(null);
    } catch (e) { toast(e.message, 'error'); }
  };

  // ---- actions ---------------------------------------------------------------------------
  const runTests = async (id) => {
    await saveAll();
    const allDrafts = Object.keys(contentsRef.current).map((p) => ({
      file_path: p,
      file_content: contentsRef.current[p] ?? '',
    }));
    return studentApi.tests(id || null, allDrafts);
  };
  const reenterFs = async () => { try { await document.documentElement.requestFullscreen(); } catch { /* ignore */ } };
  const confirmAssistant = async (pw) => {
    if (assistant === 'SUBMIT') {
      const all = Object.keys(contentsRef.current).filter((p) => !readOnly.includes(p)).map((p) => ({ file_path: p, file_content: contentsRef.current[p] }));
      const res = await studentApi.submit(pw, all);
      draftStore.remove(backupKey);
      setAssistant(null);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      onSubmitted(res);
      return;
    }
    if (assistant === 'PAUSE') await saveAll().catch(() => {});
    const st = await studentApi.viva(assistant, pw);
    setState(st);
    setAssistant(null);
  };

  const unreadMsgs = messages.filter((m) => m.fresh).length;
  const lastToastedMsgIdRef = useRef(null);
  useEffect(() => {
    if (side === 'messages' && unreadMsgs) setMessages((ms) => ms.map((m) => ({ ...m, fresh: false })));
  }, [side, unreadMsgs, setMessages]);
  useEffect(() => {
    const freshList = messages.filter((m) => m.fresh);
    if (freshList.length > 0) {
      const latest = freshList[freshList.length - 1];
      if (latest.id !== lastToastedMsgIdRef.current) {
        lastToastedMsgIdRef.current = latest.id;
        toast(`Invigilator: ${latest.message}`, 'info');
      }
    }
  }, [messages, toast]);

  const isHtml = ['html', 'htm'].includes(ext(activeFile));
  const canRun = !!runLang(activeFile) && workable && !timeOver;
  const hasSql = (allowed.length === 0 || allowed.includes('sql'));
  const dirtyCount = Object.values(dirty).filter(Boolean).length;
  const vp = state.violation_points || 0;
  const vmax = state.max_violations || 10;

  const activities = useMemo(() => [
    ['files', Files, 'Explorer'], ['question', BookOpen, 'Question paper'], ['tests', FlaskConical, 'Test cases'],
    ...(hasSql ? [['db', Database, 'SQL database']] : []), ['messages', MessageSquare, 'Messages'],
  ], [hasSql]);

  return (
    <div className="ide">
      {/* ---------- top bar ---------- */}
      <header className="ide-top">
        <div className="ide-top-left">
          <UAILogo size={28} showText={false} />
          <div className="ide-exam">
            <b>{state.slot?.exam_lab_id}</b>
            <span>{state.slot?.subject_name || state.slot?.exam_title}</span>
          </div>
          <span className={`set-badge set-badge-${(state.assigned_set || 'SET_A').split('_')[1]?.toLowerCase()}`}>{state.assigned_set?.replace('_', ' ')}</span>
        </div>
        <div className={`ide-timer ${remaining < 600 ? 'warn pulse' : ''} ${state.is_paused ? 'paused' : ''}`} title="Time remaining (kept by the server)">
          <Clock size={16} /> {state.is_paused ? 'PAUSED ' : ''}{fmt(remaining)}
        </div>
        <div className="ide-top-right">
          <button className="stu-btn stu-btn-success sm" onClick={() => termRef.current && termRef.current.run()} disabled={!canRun || running} title={runLang(activeFile) ? 'Run (Ctrl+Enter)' : 'Open a runnable source file'}>
            <Play size={13} fill="#fff" /> {running ? 'Running…' : 'Run'}
          </button>
          {isHtml && <button className={`stu-btn sm ${showPreview ? 'stu-btn-primary' : 'stu-btn-ghost'}`} onClick={() => setShowPreview((v) => !v)}><Globe size={13} /> Preview</button>}
          <button className="stu-btn stu-btn-ghost sm" onClick={() => saveAll().catch(() => {})} disabled={!dirtyCount || !workable}><Save size={13} /> Save</button>
          <button className="stu-btn stu-btn-warning sm" onClick={() => setAssistant('PAUSE')} disabled={!workable}><Clock size={13} /> Pause for viva</button>
          <div className="ide-user"><b>{state.full_name}</b><span className="mono">{roll}</span></div>
          <button className="stu-btn stu-btn-ghost sm" onClick={reenterFs} title="Fullscreen"><Maximize2 size={14} /></button>
          <button className="stu-btn stu-btn-primary sm" onClick={() => setAssistant('SUBMIT')} disabled={state.status !== 'ACTIVE' || state.is_locked}><CheckCircle size={14} /> Submit</button>
        </div>
      </header>

      <div className="ide-main">
        {/* ---------- activity bar ---------- */}
        <nav className="ide-activity">
          {activities.map(([key, Icon, label]) => (
            <button key={key} className={side === key ? 'on' : ''} onClick={() => setSide(key)} title={label}>
              <Icon size={20} />
              {key === 'messages' && unreadMsgs > 0 && <i className="ide-badge">{unreadMsgs}</i>}
            </button>
          ))}
        </nav>

        {/* ---------- side panel ---------- */}
        <aside className="ide-side">
          {side === 'files' && (
            <div className="side-scroll">
              <div className="side-title-row">
                <span>WORKSPACE</span>
                {state.slot?.allow_file_create !== false && <button className="icon-btn" title="New file" onClick={() => setNewName('')} disabled={!workable}><FilePlus size={15} /></button>}
              </div>
              {newName !== null && (
                <div className="side-input"><input autoFocus placeholder="name.ext" value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') createFile(); if (e.key === 'Escape') setNewName(null); }} /><button onClick={createFile}>Add</button></div>
              )}
              {files.map((f) => {
                const p = f.file_path;
                if (renaming?.from === p) {
                  return <div key={p} className="side-input"><input autoFocus value={renaming.to} onChange={(e) => setRenaming({ from: p, to: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') renameFile(); if (e.key === 'Escape') setRenaming(null); }} /><button onClick={renameFile}>OK</button></div>;
                }
                return (
                  <div key={p} className={`file-row ${activeFile === p ? 'on' : ''}`} onClick={() => openFile(p)}>
                    {readOnly.includes(p) ? <Lock size={13} /> : <FileCode size={14} />}
                    <span className="mono">{p}</span>
                    {dirty[p] && <i className="dirty-dot" />}
                    {!readOnly.includes(p) && workable && (
                      <span className="file-actions">
                        <button title="Rename" onClick={(e) => { e.stopPropagation(); setRenaming({ from: p, to: p }); }}><Pencil size={12} /></button>
                        <button title="Delete" onClick={(e) => { e.stopPropagation(); deleteFile(p); }}><Trash2 size={12} /></button>
                      </span>
                    )}
                  </div>
                );
              })}
              <div className="side-hint">Ctrl+Enter run · Ctrl+S save · Ctrl+C / Ctrl+V work inside the editor only.</div>
            </div>
          )}
          {side === 'question' && <QuestionPanel paper={paper} />}
          {side === 'tests' && <TestsPanel paper={paper} onRunTests={runTests} disabled={!workable} />}
          {side === 'db' && <DatabasePanel dialect={state.slot?.sql_dialect} />}
          {side === 'messages' && <MessagesPanel messages={messages} />}
        </aside>

        {/* ---------- editor + terminal ---------- */}
        <section className="ide-center">
          <div className="ide-tabs">
            {tabs.map((t) => (
              <div key={t} className={`ide-tab ${activeFile === t ? 'on' : ''}`} onClick={() => setActiveFile(t)}>
                <FileCode size={13} /><span>{t}</span>{dirty[t] && <i className="dirty-dot" />}
                <button onClick={(e) => closeTab(t, e)}><X size={12} /></button>
              </div>
            ))}
          </div>
          <div className="ide-editor-row">
            <div className="ide-editor">
              {activeFile ? (
                <Editor
                  path={activeFile}
                  language={monacoLang(activeFile)}
                  value={contents[activeFile] ?? ''}
                  theme="jellyfish"
                  beforeMount={beforeMount}
                  onMount={onMount}
                  onChange={handleChange}
                  loading={<div className="side-empty"><div className="spinner" /></div>}
                  options={{
                    fontSize: 14, fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace", fontLigatures: true, minimap: { enabled: true },
                    bracketPairColorization: { enabled: true }, guides: { indentation: true, bracketPairs: true }, tabSize: 4, automaticLayout: true,
                    scrollBeyondLastLine: false, wordWrap: 'on', dragAndDrop: false, dropIntoEditor: { enabled: false }, contextmenu: false,
                    pasteAs: { enabled: false }, readOnly: !workable || readOnly.includes(activeFile), formatOnPaste: false, copyWithSyntaxHighlighting: false,
                  }}
                />
              ) : <div className="side-empty">Select a file from the explorer.</div>}
            </div>
            {showPreview && isHtml && (
              <div style={{ width: '45%' }}><WebviewPreview htmlContent={contents[activeFile] || ''} files={contents} onClose={() => setShowPreview(false)} /></div>
            )}
          </div>
          <div className="ide-terminal">
            <TerminalPanel ref={termRef} entryFile={runLang(activeFile) ? activeFile : null} onBeforeRun={() => saveAll()} onDiagnostics={setDiagnostics} onRunningChange={setRunning} disabled={!canRun} />
          </div>
        </section>
      </div>

      {/* ---------- status bar ---------- */}
      <footer className="ide-status">
        <span className={connected ? 'ok' : 'bad'}>{connected ? <Wifi size={13} /> : <WifiOff size={13} />} {connected ? 'Connected' : 'Reconnecting…'}</span>
        <span className={saveStatus === 'error' ? 'bad' : ''}><Save size={13} /> {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'error' ? 'Save failed — retrying' : dirtyCount ? `${dirtyCount} unsaved` : `Saved${lastSaved ? ` ${lastSaved.toLocaleTimeString()}` : ''}`}</span>
        <span className={agentOnline ? 'ok' : state.slot?.require_agent ? 'bad' : ''}>{agentOnline ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />} Agent {agentOnline ? 'online' : 'offline'}</span>
        <span className={vp === 0 ? 'ok' : vp >= vmax * 0.6 ? 'bad' : 'warn'}><ShieldAlert size={13} /> Violations {vp}/{vmax}</span>
        <span style={{ marginLeft: 'auto' }}>{monacoLang(activeFile).toUpperCase()}</span>
        <span>{state.slot?.faculty_in_charge}</span>
      </footer>

      <div className="toasts">{toasts.map((t) => <div key={t.id} className={`toast ${t.kind}`}>{t.text}</div>)}</div>

      <LockdownOverlay state={state} isFullscreen={isFullscreen} connected={connected} disconnectedSecs={disconnectedSecs} agentOnline={agentOnline} timeOver={timeOver} onReenterFullscreen={reenterFs} onResumeViva={() => setAssistant('RESUME')} />
      {assistant && <AssistantModal action={assistant} onConfirm={confirmAssistant} onClose={() => setAssistant(null)} />}
    </div>
  );
}

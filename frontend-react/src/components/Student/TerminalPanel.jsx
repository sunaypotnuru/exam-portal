import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { Play, Square, Trash2, Terminal as TerminalIcon } from 'lucide-react';
import { tokens, wsUrl, studentApi } from '../../services/api';

/**
 * Interactive terminal. Runs the active file on the server inside a real
 * pseudo-terminal (input(), scanf, prompts without newline all work). Falls
 * back to a REST run if the WebSocket cannot be opened.
 */
const TerminalPanel = forwardRef(function TerminalPanel({ entryFile, onBeforeRun, onDiagnostics, onRunningChange, disabled }, ref) {
  const hostRef = useRef(null);
  const termRef = useRef(null);
  const fitRef = useRef(null);
  const wsRef = useRef(null);
  const modeRef = useRef({ pty: true, line: '' });
  const [running, setRunning] = useState(false);

  const setRun = (v) => { setRunning(v); if (onRunningChange) onRunningChange(v); };

  useEffect(() => {
    const term = new Terminal({
      cursorBlink: true, fontSize: 13, convertEol: false, scrollback: 5000,
      fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
      theme: { background: '#070b14', foreground: '#e2e8f0', cursor: '#38bdf8', selectionBackground: 'rgba(56,189,248,.3)', red: '#f87171', green: '#4ade80', yellow: '#facc15', blue: '#60a5fa', magenta: '#c084fc', cyan: '#38bdf8' },
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(hostRef.current);
    setTimeout(() => { try { fit.fit(); } catch { /* ignore */ } }, 50);
    term.writeln('\x1b[1;36mUAI Lab Examinations — Execution Terminal\x1b[0m');
    term.writeln('\x1b[90mPress \x1b[0mRun\x1b[90m (Ctrl+Enter) to compile & run the active file. Type program input directly here.\x1b[0m\r\n');
    term.onData((data) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== 1) return;
      if (modeRef.current.pty) { ws.send(JSON.stringify({ type: 'stdin', data })); return; }
      // pipe mode (non-pty server): local line editing
      for (const ch of data) {
        if (ch === '\r') { term.write('\r\n'); ws.send(JSON.stringify({ type: 'stdin', data: `${modeRef.current.line}\n` })); modeRef.current.line = ''; }
        else if (ch === '\x7f' || ch === '\x08') { if (modeRef.current.line) { modeRef.current.line = modeRef.current.line.slice(0, -1); term.write('\b \b'); } }
        else if (ch === '\x03') { ws.send(JSON.stringify({ type: 'kill' })); }
        else if (ch === '\x04') {
          if (modeRef.current.line) {
            ws.send(JSON.stringify({ type: 'stdin', data: `${modeRef.current.line}\n` }));
            modeRef.current.line = '';
          }
          ws.send(JSON.stringify({ type: 'eof' }));
        }
        else if (ch === '\t') { modeRef.current.line += '\t'; term.write('    '); }
        else if (ch >= ' ') { modeRef.current.line += ch; term.write(ch); }
      }
    });
    termRef.current = term;
    fitRef.current = fit;
    const ro = new ResizeObserver(() => {
      try {
        fit.fit();
        const ws = wsRef.current;
        if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'resize', cols: term.cols, rows: term.rows }));
      } catch { /* ignore */ }
    });
    ro.observe(hostRef.current);
    return () => {
      ro.disconnect();
      term.dispose();
      try {
        if (wsRef.current) wsRef.current.close();
      } catch { /* ignore */ }
    };
  }, []);

  const restRun = async (term, file) => {
    const res = await studentApi.run(file, '');
    if (res.stdout) term.write(res.stdout.replace(/\r?\n/g, '\r\n'));
    if (res.stderr) term.write(`\x1b[31m${res.stderr.replace(/\r?\n/g, '\r\n')}\x1b[0m`);
    term.writeln(`\r\n\x1b[${res.exit_code === 0 ? '32' : '31'}m[Process exited with code ${res.exit_code}${res.duration != null ? ` in ${res.duration}s` : ''}]\x1b[0m`);
    if (onDiagnostics) onDiagnostics(res.diagnostics || [], file);
  };

  const run = async () => {
    const term = termRef.current;
    if (!term || !entryFile || running || disabled) return;
    setRun(true);
    try {
      if (onBeforeRun) await onBeforeRun();
    } catch (e) {
      term.writeln(`\r\n\x1b[31m[SAVE FAILED] ${e.message}\x1b[0m`);
      setRun(false);
      return;
    }
    term.writeln(`\r\n\x1b[33m▶ ${entryFile}\x1b[0m`);
    if (onDiagnostics) onDiagnostics([], entryFile);
    modeRef.current = { pty: true, line: '' };
    let opened = false;
    const ws = new WebSocket(wsUrl('/ws/run', { token: tokens.student() || '', entry_file: entryFile, cols: term.cols, rows: term.rows }));
    wsRef.current = ws;
    ws.onopen = () => { opened = true; term.focus(); };
    ws.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.type === 'stdout') term.write(m.data);
      else if (m.type === 'stderr') term.write(`\x1b[31m${m.data}\x1b[0m`);
      else if (m.type === 'status') term.writeln(`\x1b[90m${m.data}\x1b[0m`);
      else if (m.type === 'started') { modeRef.current.pty = !!m.pty; if (m.interactive === false) term.writeln('\x1b[90m(batch mode — whole file executed)\x1b[0m'); }
      else if (m.type === 'compile_error') {
        term.writeln('\x1b[1;31m✖ Compilation failed\x1b[0m');
        term.write(`\x1b[31m${(m.stderr || '').replace(/\r?\n/g, '\r\n')}\x1b[0m\r\n`);
        if (onDiagnostics) onDiagnostics(m.diagnostics || [], entryFile);
      } else if (m.type === 'exit') {
        term.writeln(`\r\n\x1b[${m.exit_code === 0 ? '32' : '31'}m[Process exited with code ${m.exit_code}${m.duration != null ? ` in ${m.duration}s` : ''}]\x1b[0m`);
        if (m.diagnostics && m.diagnostics.length && onDiagnostics) onDiagnostics(m.diagnostics, entryFile);
      } else if (m.type === 'error') term.writeln(`\r\n\x1b[31m${m.data}\x1b[0m`);
    };
    ws.onclose = () => { wsRef.current = null; setRun(false); };
    ws.onerror = async () => {
      if (!opened) {
        try { await restRun(term, entryFile); } catch (e) { term.writeln(`\x1b[31m${e.message}\x1b[0m`); }
        setRun(false);
      }
    };
  };

  const stop = () => { const ws = wsRef.current; if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'kill' })); };
  const clear = () => { if (termRef.current) termRef.current.clear(); };

  useImperativeHandle(ref, () => ({ run, stop, clear, write: (t) => { if (termRef.current) termRef.current.writeln(t); } }));

  return (
    <div className="term" data-allow-paste="true">
      <div className="term-head">
        <span><TerminalIcon size={14} color="#38bdf8" /> TERMINAL {entryFile ? <em>— {entryFile}</em> : null}</span>
        <div>
          {running
            ? <button className="stu-mini danger" onClick={stop}><Square size={12} /> Stop</button>
            : <button className="stu-mini success" onClick={run} disabled={!entryFile || disabled}><Play size={12} /> Run</button>}
          <button className="stu-mini" onClick={clear}><Trash2 size={12} /> Clear</button>
        </div>
      </div>
      <div ref={hostRef} className="term-body" data-allow-paste="true" />
    </div>
  );
});

export default TerminalPanel;

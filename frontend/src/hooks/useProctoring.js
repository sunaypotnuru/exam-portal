import { useEffect, useRef } from 'react';
import { studentApi, isMac } from '../services/api';
import { voiceAnnouncer } from '../services/voice';

/**
 * Browser-side anomaly detectors and anti-malpractice enforcement.
 * Every detected security event is securely reported to the server.
 */
export default function useProctoring({ enabled, onFullscreenChange, onServerResult, onBlocked }) {
  const cb = useRef({ onFullscreenChange, onServerResult, onBlocked });
  useEffect(() => {
    cb.current = { onFullscreenChange, onServerResult, onBlocked };
  });

  useEffect(() => {
    if (!enabled) return undefined;
    const last = {};
    const report = (type, detail, extra = {}) => {
      const now = Date.now();
      if (now - (last[type] || 0) < 1500) return;
      last[type] = now;
      studentApi.telemetry(type, { detail, ...extra, url: window.location.pathname })
        .then((r) => { if (cb.current.onServerResult) cb.current.onServerResult(r); })
        .catch(() => {});
    };
    const blocked = (msg) => { if (cb.current.onBlocked) cb.current.onBlocked(msg); };

    const onFs = () => {
      const fs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      if (cb.current.onFullscreenChange) cb.current.onFullscreenChange(fs);
      if (!fs) {
        voiceAnnouncer.announceFullscreenExit();
        report('FULLSCREEN_EXIT', 'Candidate left fullscreen mode');
      }
    };

    const onVis = () => {
      if (document.hidden) {
        voiceAnnouncer.announceTabSwitch();
        report('TAB_SWITCH', 'Exam tab hidden (tab switch / minimise / another window)');
      }
    };

    let blurTimer = null;
    const onBlur = () => {
      clearTimeout(blurTimer);
      blurTimer = setTimeout(() => {
        // If the browser window as a whole has focus, do not report blur
        if (document.hasFocus()) return;
        report('WINDOW_BLUR', 'Exam window lost focus');
      }, 400);
    };

    const onFocus = () => {
      clearTimeout(blurTimer);
    };

    // On macOS the Command key is the everyday modifier (Cmd+C / Cmd+S / Cmd+Z ...): it must neither be
    // reported as a "Windows key" press nor shadow the Ctrl-based rules, and Option+Arrow / Option+letter
    // are normal text-editing and typing combinations there.
    const MAC = isMac();
    const mod = (e) => e.ctrlKey || (MAC && e.metaKey);
    const ALT_BLOCKED = MAC ? ['Tab', 'F4'] : ['Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'F4', 'd', 'D'];
    const MOD_BLOCKED = MAC ? ['t', 'n', 'w', 'p', 'o', 'r', 'j', 'q', 'h', 'm', 'l', 'e', 'k', 'd', 'b'] : ['t', 'n', 'w', 'p', 'o', 'r', 'j', 'l', 'e', 'k', 'd', 'b'];
    const keyOf = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
    const combo = (e) => `${e.ctrlKey ? 'Ctrl+' : ''}${e.metaKey && MAC ? 'Cmd+' : ''}${e.altKey ? 'Alt+' : ''}${e.shiftKey ? 'Shift+' : ''}${e.key}`;

    const KEY_BLOCKS = [
      (e) => mod(e) && !e.altKey && !e.shiftKey && MOD_BLOCKED.includes(keyOf(e)),
      (e) => e.ctrlKey && e.key === 'Tab',
      (e) => e.altKey && ALT_BLOCKED.includes(e.key),
      (e) => e.ctrlKey && ['PageUp', 'PageDown'].includes(e.key),
      (e) => ['F1', 'F3', 'F5', 'F6', 'F7', 'F10', 'F11'].includes(e.key),
      (e) => mod(e) && e.shiftKey && ['n', 'p', 't', 'w', 'b', 'o', 'Delete'].includes(keyOf(e)),
    ];

    const onKey = (e) => {
      if (!MAC && (e.key === 'Meta' || e.metaKey)) {
        e.preventDefault();
        report('WINDOWS_KEY_ATTEMPT', 'Windows/Meta key pressed');
        return;
      }
      if (e.shiftKey && e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        report('TASK_MANAGER_ATTEMPT', 'Blocked Shift+Escape (Browser Task Manager)');
        blocked('Task Manager is disabled during the exam.');
        return;
      }
      if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
        e.preventDefault();
        e.stopPropagation();
        report('CONTEXT_MENU', 'Context menu key blocked');
        return;
      }
      const k = keyOf(e);
      const devtools = e.key === 'F12'
        || (e.ctrlKey && e.shiftKey && ['i', 'j', 'c', 'k'].includes(k))
        || (e.ctrlKey && k === 'u')
        || (MAC && e.metaKey && e.altKey && ['KeyI', 'KeyJ', 'KeyC', 'KeyU', 'KeyK'].includes(e.code))
        || (MAC && e.metaKey && e.shiftKey && ['KeyI', 'KeyJ', 'KeyC'].includes(e.code));
      if (devtools) {
        e.preventDefault();
        e.stopPropagation();
        report('DEVTOOLS_ATTEMPT', `Blocked ${combo(e)}`);
        blocked('Developer tools are disabled during the exam.');
        return;
      }
      if (mod(e) && k === 's') { e.preventDefault(); return; } // handled by editor save
      if (mod(e) && k === 'f' && !e.target.closest?.('.monaco-editor')) { e.preventDefault(); return; }
      if (mod(e) && k === 'h' && !e.target.closest?.('.monaco-editor')) { e.preventDefault(); return; } // prevent history outside editor
      if (KEY_BLOCKS.some((fn) => { try { return fn(e); } catch { return false; } })) {
        e.preventDefault();
        e.stopPropagation();
        report('TAB_SWITCH_ATTEMPT', `Blocked shortcut ${combo(e)}`);
      }
    };

    const onCopy = (e) => {
      // Legitimate copy targets: code editor, terminal, input fields, textareas, or explicitly permitted areas
      const isAllowed = !!e.target?.closest?.('.monaco-editor, input, textarea, [data-allow-copy="true"], .term');
      if (!isAllowed) {
        e.preventDefault();
        e.stopPropagation();
        report('COPY_BLOCKED', 'Copying question paper content is prohibited');
        blocked('Copying content outside the code editor is disabled.');
      }
    };

    const onDragStart = (e) => {
      // Prevent dragging text or elements
      const isEditor = !!e.target?.closest?.('.monaco-editor');
      if (!isEditor) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const onPaste = (e) => {
      // 1. Explicitly permitted areas (e.g. stdin input in terminal, assistant modals)
      if (e.target?.closest?.('[data-allow-paste="true"]')) return;

      // If Monaco's internal paste command is currently executing, prevent duplicate paste and don't report
      if (typeof window !== 'undefined' && window.__uai_pasting_internal) {
        e.preventDefault();
        return;
      }

      const pastedText = (e.clipboardData && e.clipboardData.getData('text')) || '';
      const internalClip = typeof window !== 'undefined' ? window.__uai_internal_clip : '';

      // 2. Allow if the pasted text matches the student's internal editor clipboard
      if (internalClip && pastedText === internalClip) {
        // Internal copy-paste within student's editor: allow Monaco to execute it cleanly
        return;
      }

      // 3. Otherwise, block external paste and report anomaly
      e.preventDefault();
      e.stopPropagation();
      voiceAnnouncer.announcePasteBlocked();
      const len = pastedText.length;
      report('PASTE_BLOCKED', `Blocked paste of ${len} characters from the system clipboard`, { length: len });
      blocked('Pasting external content is not allowed. Copy/paste works inside your own code editor only.');
    };

    const onDrop = (e) => {
      e.preventDefault();
      e.stopPropagation();
      report('DROP_BLOCKED', 'Drag-and-drop of external content blocked');
      blocked('Drag and drop is disabled during the exam.');
    };

    const onDragOver = (e) => e.preventDefault();

    const onContext = (e) => {
      e.preventDefault();
      e.stopPropagation();
      report('CONTEXT_MENU', 'Right-click context menu attempt blocked');
    };

    const onPrint = () => report('PRINT_ATTEMPT', 'Print dialog requested');
    const onBeforeUnload = (e) => {
      report('PAGE_UNLOAD', 'Tried to close or reload the exam page');
      e.preventDefault();
      e.returnValue = '';
      return '';
    };
    const onOffline = () => report('NETWORK_OFFLINE', 'Browser reported network offline');
    const onOnline = () => report('NETWORK_ONLINE', 'Browser back online');
    const onLeave = (e) => {
      if (!e.relatedTarget && e.clientY <= 0) report('MOUSE_LEFT_WINDOW', 'Mouse left the exam window');
    };

    // Docked DevTools / screen-extension heuristics
    let devOpen = false;
    let multiMon = false;
    const poll = setInterval(() => {
      const w = window.outerWidth - window.innerWidth;
      const h = window.outerHeight - window.innerHeight;
      const open = w > 240 || h > 240;
      if (open && !devOpen) report('DEVTOOLS_OPEN', `Viewport shrunk by ${w}x${h}px — developer tools likely docked`);
      devOpen = open;
      const extended = !!(window.screen && window.screen.isExtended);
      if (extended && !multiMon) report('MULTIPLE_MONITORS', 'Browser reports an extended (multi-monitor) desktop');
      multiMon = extended;
    }, 3000);

    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('paste', onPaste, true);
    window.addEventListener('copy', onCopy, true);
    window.addEventListener('cut', onCopy, true);
    window.addEventListener('drop', onDrop, true);
    window.addEventListener('dragover', onDragOver, true);
    window.addEventListener('dragstart', onDragStart, true);
    window.addEventListener('contextmenu', onContext, true);
    window.addEventListener('beforeprint', onPrint);
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    document.addEventListener('mouseleave', onLeave);

    return () => {
      clearInterval(poll);
      clearTimeout(blurTimer);
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('paste', onPaste, true);
      window.removeEventListener('copy', onCopy, true);
      window.removeEventListener('cut', onCopy, true);
      window.removeEventListener('drop', onDrop, true);
      window.removeEventListener('dragover', onDragOver, true);
      window.removeEventListener('dragstart', onDragStart, true);
      window.removeEventListener('contextmenu', onContext, true);
      window.removeEventListener('beforeprint', onPrint);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled]);
}

import React, { useEffect, useState } from 'react';
import {
  CheckCircle, Clock, Lock, Play, Shield, ShieldAlert, Wifi, WifiOff, LogOut,
  ChevronDown, ChevronUp, FileArchive, Terminal, HelpCircle, Loader2, Sun, Moon,
} from 'lucide-react';
import ExamLogo from '../Common/ExamLogo';
import { useBranding } from '../../hooks/useBranding';
import { studentApi, detectPlatform, detectVirtualMachine, PLATFORM_META } from '../../services/api';
import { voiceAnnouncer } from '../../services/voice';

const AGENT_BLURB = {
  windows: 'The launcher locks Windows system shortcuts (Alt+Tab, WinKey, TaskMgr), terminates prohibited apps, and isolates your browser.',
  macos: 'The launcher locks macOS shortcuts (Cmd+Tab, Mission Control, screenshots), closes prohibited apps, and isolates your browser. It needs the Accessibility permission.',
  linux: 'The launcher grabs the keyboard (Super, Alt+Tab, Ctrl+Alt+Fn…), closes prohibited apps, and isolates your browser. It needs sudo rights.',
};

/** Step-by-step instructions per operating system. */
const stepsFor = (os, roll, isDark) => ({
  windows: [
    <><b>Download and Extract:</b> Click <b>Download .zip</b> above. Once downloaded, right-click the zip file and choose <b>Extract All…</b> (do not run directly from inside the archive). Uses the bundled standalone executable with <b>Google Chrome only</b> (Edge, Opera, Brave, and Firefox are blocked).</>,
    <><b>Run as Administrator:</b> Open the extracted folder, right-click <code>UAI_Exam_Kiosk_{roll}.bat</code> and select <b>Run as administrator</b>.</>,
    <><b>Windows SmartScreen:</b> If a blue popup says <i>"Windows protected your PC"</i>, click <b><u>More info</u></b> then click <b>Run anyway</b>.</>,
    <><b>Workstation Lock:</b> The kiosk agent will start, verify connectivity, and the badge above will turn <b style={{ color: isDark ? '#4ade80' : '#15803d' }}>AGENT CONNECTED</b>. You can then click the button below to start the examination.</>,
  ],
  macos: [
    <><b>Download and Extract:</b> Click <b>Download .zip</b> above and double-click the zip to extract it. Includes the <code>universal2</code> macOS binary (Apple Silicon M1–M4 &amp; Intel, macOS 12–26) and requires <b>Google Chrome only</b> (Safari, Edge, Opera, Brave, Firefox, and Chromium are blocked).</>,
    <><b>Run in Terminal (Downloads folder, no <code>sudo</code> needed upfront):</b> After extracting the zip in Downloads, run <code>cd ~/Downloads/UAI_Exam_Kiosk*/ &amp;&amp; bash ./launch_exam_kiosk.sh</code> (or right-click <code>UAI_Exam_Kiosk_{roll}.command</code> → <b>Open</b>). Enter your Mac password only when prompted inside the script. To restore manually anytime, run <code>cd ~/Downloads/UAI_Exam_Kiosk*/ &amp;&amp; bash ./restore_workstation.sh --force</code>.</>,
    <><b>Grant permissions:</b> In <b>System Settings → Privacy &amp; Security</b> enable <b>Terminal</b> and <b>exam_proctor_agent</b> under <b>Accessibility</b> and <b>Input Monitoring</b>, and allow <b>Camera</b> for <b>Google Chrome</b> (plus <b>Local Network</b> on macOS 15+ so LAN server fetches work smoothly).</>,
    <><b>Workstation Lock:</b> When the badge above turns <b style={{ color: isDark ? '#4ade80' : '#15803d' }}>AGENT CONNECTED</b>, click the button below to start the examination.</>,
  ],
  linux: [
    <><b>Download and Extract:</b> Click <b>Download .zip</b> above and extract it. Includes the compiled Linux binary and requires <b>Google Chrome only</b> (Chromium, Firefox, Brave, Edge, and Opera are blocked; recommended tools: <code>sudo apt install xdotool xsel</code>).</>,
    <><b>Run the launcher:</b> Open a terminal in the extracted folder and run <code>bash ./launch_exam_kiosk.sh</code> (or <code>bash ./UAI_Exam_Kiosk_{roll}.sh</code>). Enter your password when prompted — only system policy hooks elevate, keeping the browser unprivileged.</>,
    <><b>Session type:</b> Use an <b>Xorg</b> login for full window-focus enforcement. On Wayland the keyboard lock still works, but focus checks are unavailable.</>,
    <><b>Workstation Lock:</b> When the badge above turns <b style={{ color: isDark ? '#4ade80' : '#15803d' }}>AGENT CONNECTED</b>, click the button below to start the examination.</>,
  ],
}[os]);

const RULES = [
  ['Fullscreen lockdown', 'The exam runs in fullscreen. Leaving fullscreen, switching tabs or windows is logged instantly.'],
  ['No external content', 'Pasting (Ctrl+V / Win+V), dropping files, and developer tools are disabled and reported.'],
  ['Server-controlled timer', 'Your time is kept by the server. Reloading the page does not reset it; work auto-submits when time ends.'],
  ['Autosave', 'Your files are saved to the server every few seconds and on every run.'],
  ['Single session', 'Logging in from another computer or window closes this session and alerts the invigilator.'],
  ['Viva & submission', 'Pausing for viva and the final submission need your lab assistant’s password.'],
];

export default function PreExamBriefing({ state, agentOnline, agentSanitized = true, connected, onStarted, onLogout }) {
  useBranding();
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(null); // 'zip' | 'bat' | null
  const [showInstructions, setShowInstructions] = useState(true);
  const [error, setError] = useState('');
  const slot = state.slot || {};
  const needAgent = !!slot.require_agent;
  const detected = detectPlatform();
  const unsupportedDevice = detected === 'unsupported';
  const [os, setOs] = useState(unsupportedDevice ? 'windows' : detected);
  const launcherExt = PLATFORM_META[os]?.ext || 'bat';
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('uai_theme');
      if (stored === 'dark' || stored === 'light') return stored;
    }
    return 'light';
  });

  const isDark = theme === 'dark';

  useEffect(() => {
    try { localStorage.setItem('uai_theme', theme); } catch { /* ignore */ }
    if (typeof document !== 'undefined') {
      document.body.classList.remove('theme-dark', 'theme-light', 'theme-contrast');
      document.body.classList.add(`theme-${theme}`);
      document.documentElement.setAttribute('data-theme', theme);
    }
  }, [theme]);

  const cycleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleDownload = async (type) => {
    setError('');
    setDownloading(type);
    try {
      await studentApi.downloadKioskFile(type, os);
    } catch (e) {
      setError(`Download failed: ${e.message}. You can try downloading directly via the link below.`);
      // Fallback: open direct URL
      const fallbackUrl = type === 'zip' ? studentApi.kioskZipUrl(os) : studentApi.kioskUrl(os);
      const osZipSuffix = os === 'windows' ? '' : `_${os}`;
      const a = document.createElement('a');
      a.href = fallbackUrl;
      a.download = `UAI_Exam_Kiosk_${state.roll_number}${type === 'zip' ? `${osZipSuffix}.zip` : `.${launcherExt}`}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setDownloading(null);
    }
  };

  const begin = async () => {
    setError('');
    setBusy(true);
    try {
      const el = document.documentElement;
      const requestFs = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!document.fullscreenElement && requestFs) {
        // Never let a browser that stalls the fullscreen promise block the exam start; the lockdown overlay re-requests it.
        await Promise.race([
          Promise.resolve(requestFs.call(el)).catch(() => {}),
          new Promise((resolve) => setTimeout(resolve, 1500)),
        ]);
      }
      voiceAnnouncer.unlockAudio();
      const st = await studentApi.start(detectVirtualMachine());
      voiceAnnouncer.announceExamStart(slot.exam_title || 'examination');
      onStarted(st);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stu-center stu-briefing-bg" style={{ overflowY: 'auto' }}>
      <div className="stu-card" style={{ width: '100%', maxWidth: 780 }}>
        <div className="stu-brief-head">
          <ExamLogo size={36} showText isLight={!isDark} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="stu-btn stu-btn-ghost sm"
              onClick={cycleTheme}
              title={`Current theme: ${isDark ? 'Dark' : 'Light'}. Click to toggle.`}
              style={{ fontSize: '0.74rem', padding: '4px 8px' }}
            >
              {isDark ? <Moon size={13} color="#60a5fa" /> : <Sun size={13} color="#f59e0b" />}
              {' '}{isDark ? 'Dark' : 'Light'}
            </button>
            <span className="stu-chip"><Shield size={14} /> LOCKDOWN PORTAL</span>
          </div>
        </div>

        <h2 style={{ fontSize: '1.35rem', margin: '4px 0 2px' }}>{slot.exam_title}</h2>
        <div className="stu-muted" style={{ marginBottom: 16 }}>
          {slot.subject_code ? `${slot.subject_code} · ` : ''}{slot.subject_name} {slot.faculty_in_charge ? `· Faculty in charge: ${slot.faculty_in_charge}` : ''}
        </div>

        <div className="stu-grid4">
          <div><span>Candidate</span><b>{state.full_name}</b></div>
          <div><span>Roll number</span><b className="mono" style={{ color: isDark ? '#38bdf8' : '#0284c7' }}>{state.roll_number}</b></div>
          <div><span>Question set</span><b style={{ color: isDark ? '#34d399' : '#059669' }}>{state.assigned_set?.replace('_', ' ')}</b></div>
          <div><span>Duration</span><b style={{ color: isDark ? '#fbbf24' : '#b45309' }}><Clock size={13} /> {Math.round((state.timing?.total_seconds || (slot.duration_mins ? slot.duration_mins * 60 : 0)) / 60)} min</b></div>
        </div>

        {slot.instructions && <div className="stu-instructions">{slot.instructions}</div>}

        <h4 className="stu-h4">Examination rules</h4>
        <div className="stu-rules">
          {RULES.map(([t, d]) => (
            <div key={t}><CheckCircle size={15} color="#10b981" /><span><b>{t}:</b> {d}</span></div>
          ))}
        </div>

        <div className={`stu-agent ${agentOnline ? 'ok' : needAgent ? 'bad' : ''}`}>
          <div style={{ flex: 1 }}>
            <div className="stu-agent-title">
              <Lock size={15} /> Security Agent &amp; Kiosk Launcher
              {agentOnline ? (
                <span className="stu-pill ok"><Shield size={12} /> AGENT CONNECTED</span>
              ) : needAgent ? (
                <span className="stu-pill bad"><ShieldAlert size={12} /> REQUIRED — NOT RUNNING</span>
              ) : (
                <span className="stu-pill">OPTIONAL</span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }} role="tablist" aria-label="Operating system">
              {Object.entries(PLATFORM_META).map(([id, meta]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={os === id}
                  className={`stu-btn sm ${os === id ? 'stu-btn-primary' : 'stu-btn-ghost'}`}
                  onClick={() => setOs(id)}
                >
                  {meta.label}{detected === id ? ' (this device)' : ''}
                </button>
              ))}
            </div>
            <div className="stu-muted" style={{ fontSize: '.78rem', marginTop: 6 }}>
              {AGENT_BLURB[os]}
            </div>
            {unsupportedDevice && (
              <div className="stu-muted" style={{ fontSize: '.78rem', marginTop: 6, color: '#f87171' }}>
                Phones, tablets, and Chromebooks are strictly prohibited. Examinations must be taken on an authorized Windows, macOS, or Linux computer.
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className="stu-btn stu-btn-primary"
              disabled={downloading !== null}
              onClick={() => handleDownload('zip')}
              title="Recommended to bypass antivirus and SmartScreen download blocks"
            >
              {downloading === 'zip' ? <Loader2 size={14} className="spin" /> : <FileArchive size={14} />}
              {downloading === 'zip' ? 'Downloading…' : 'Download .zip (Recommended)'}
            </button>
            <button
              type="button"
              className="stu-btn stu-btn-ghost"
              disabled={downloading !== null}
              onClick={() => handleDownload('bat')}
              title="Direct launcher script"
            >
              {downloading === 'bat' ? <Loader2 size={14} className="spin" /> : <Terminal size={14} />}
              {downloading === 'bat' ? 'Downloading…' : `Download .${launcherExt}`}
            </button>
          </div>
        </div>

        {/* Step-by-step launcher instructions */}
        <div className="stu-steps-box">
          <button
            type="button"
            onClick={() => setShowInstructions((v) => !v)}
            aria-expanded={showInstructions}
            style={{ width: '100%', background: 'none', border: 'none', padding: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', userSelect: 'none', textAlign: 'left' }}
          >
            <span style={{ fontSize: '.84rem', fontWeight: 600, color: isDark ? '#38bdf8' : '#0284c7', display: 'flex', alignItems: 'center', gap: 6 }}>
              <HelpCircle size={15} /> Step-by-Step Instructions: How to Run the Kiosk Launcher
            </span>
            {showInstructions ? <ChevronUp size={16} color={isDark ? '#94a3b8' : '#64748b'} /> : <ChevronDown size={16} color={isDark ? '#94a3b8' : '#64748b'} />}
          </button>

          {showInstructions && (
            <div style={{ marginTop: 10, fontSize: '.78rem', lineHeight: '1.5' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '8px 12px', alignItems: 'start' }}>
                {stepsFor(os, state.roll_number, isDark).map((step, i) => (
                  <React.Fragment key={i}>
                    <span style={{ background: '#0284c7', color: '#fff', borderRadius: '50%', width: 18, height: 18, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '.7rem', fontWeight: 'bold' }}>{i + 1}</span>
                    <div>{step}</div>
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
        </div>

        {error && <div className="stu-alert"><ShieldAlert size={18} /><span>{error}</span></div>}

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 14 }}>
          <button className="stu-btn stu-btn-ghost" onClick={onLogout} title="Sign out"><LogOut size={15} /></button>
          <span className="stu-muted" style={{ fontSize: '.75rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            {connected ? <><Wifi size={14} color="#10b981" /> Connected to exam server</> : <><WifiOff size={14} color="#f87171" /> Connecting…</>}
          </span>
          <button className="stu-btn stu-btn-primary stu-btn-lg" style={{ flex: 1 }} disabled={busy || (needAgent && !agentOnline) || (needAgent && !agentSanitized)} onClick={begin}>
            <Play size={16} fill="#fff" /> {needAgent && !agentOnline ? 'WAITING FOR SECURITY AGENT…' : needAgent && !agentSanitized ? 'TERMINATING BACKGROUND APPS…' : busy ? 'STARTING…' : 'ENTER LOCKDOWN & BEGIN EXAMINATION'}
          </button>
        </div>
      </div>
    </div>
  );
}

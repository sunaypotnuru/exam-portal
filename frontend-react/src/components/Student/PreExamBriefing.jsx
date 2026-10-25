import React, { useState } from 'react';
import { CheckCircle, Clock, Download, Lock, Play, Shield, ShieldAlert, Wifi, WifiOff, LogOut } from 'lucide-react';
import UAILogo from '../Common/UAILogo';
import { studentApi } from '../../services/api';
import { voiceAnnouncer } from '../../services/voice';

const RULES = [
  ['Fullscreen lockdown', 'The exam runs in fullscreen. Leaving fullscreen, switching tabs or windows is logged instantly.'],
  ['No external content', 'Pasting, dropping files and opening developer tools are blocked and reported. Copy/paste works only inside your own editor.'],
  ['Server-controlled timer', 'Your time is kept by the server. Reloading the page does not reset it; work auto-submits when time ends.'],
  ['Autosave', 'Your files are saved to the server every few seconds and on every run.'],
  ['Single session', 'Logging in from another computer or window closes this session and alerts the invigilator.'],
  ['Viva & submission', 'Pausing for viva and the final submission need your lab assistant’s password.'],
];

export default function PreExamBriefing({ state, agentOnline, connected, onStarted, onLogout }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const slot = state.slot || {};
  const needAgent = !!slot.require_agent;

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
      const st = await studentApi.start();
      voiceAnnouncer.announceExamStart(slot.exam_title || 'examination');
      onStarted(st);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stu-center stu-login-bg" style={{ overflowY: 'auto' }}>
      <div className="stu-card" style={{ width: '100%', maxWidth: 760 }}>
        <div className="stu-brief-head">
          <UAILogo size={36} showText />
          <span className="stu-chip"><Shield size={14} /> LOCKDOWN PORTAL</span>
        </div>

        <h2 style={{ fontSize: '1.35rem', margin: '4px 0 2px' }}>{slot.exam_title}</h2>
        <div className="stu-muted" style={{ marginBottom: 16 }}>{slot.subject_code ? `${slot.subject_code} · ` : ''}{slot.subject_name} {slot.faculty_in_charge ? `· Faculty in charge: ${slot.faculty_in_charge}` : ''}</div>

        <div className="stu-grid4">
          <div><span>Candidate</span><b>{state.full_name}</b></div>
          <div><span>Roll number</span><b className="mono" style={{ color: '#38bdf8' }}>{state.roll_number}</b></div>
          <div><span>Question set</span><b style={{ color: '#34d399' }}>{state.assigned_set?.replace('_', ' ')}</b></div>
          <div><span>Duration</span><b style={{ color: '#fbbf24' }}><Clock size={13} /> {Math.round((state.timing?.total_seconds || (slot.duration_mins ? slot.duration_mins * 60 : 0)) / 60)} min</b></div>
        </div>

        {slot.instructions && <div className="stu-instructions">{slot.instructions}</div>}

        <h4 className="stu-h4">Examination rules</h4>
        <div className="stu-rules">
          {RULES.map(([t, d]) => (
            <div key={t}><CheckCircle size={15} color="#10b981" /><span><b>{t}:</b> {d}</span></div>
          ))}
        </div>

        <div className={`stu-agent ${agentOnline ? 'ok' : needAgent ? 'bad' : ''}`}>
          <div>
            <div className="stu-agent-title"><Lock size={15} /> Windows security agent &amp; kiosk launcher
              {agentOnline ? <span className="stu-pill ok">AGENT CONNECTED</span> : needAgent ? <span className="stu-pill bad">REQUIRED — NOT RUNNING</span> : <span className="stu-pill">optional</span>}
            </div>
            <div className="stu-muted" style={{ fontSize: '.75rem', marginTop: 4 }}>
              Run the launcher as Administrator: it locks the keyboard shortcuts, closes prohibited apps, and reopens this exam in kiosk mode.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <a className="stu-btn stu-btn-primary" href={studentApi.kioskZipUrl()} download title="Recommended to bypass antivirus download blocks"><Download size={14} /> Download .zip (Recommended)</a>
            <a className="stu-btn stu-btn-ghost" href={studentApi.kioskUrl()} download><Download size={14} /> Download .bat</a>
          </div>
        </div>

        {error && <div className="stu-alert"><ShieldAlert size={18} /><span>{error}</span></div>}

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button className="stu-btn stu-btn-ghost" onClick={onLogout} title="Sign out"><LogOut size={15} /></button>
          <span className="stu-muted" style={{ fontSize: '.75rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            {connected ? <><Wifi size={14} color="#10b981" /> Connected to exam server</> : <><WifiOff size={14} color="#f87171" /> Connecting…</>}
          </span>
          <button className="stu-btn stu-btn-primary stu-btn-lg" style={{ flex: 1 }} disabled={busy || (needAgent && !agentOnline)} onClick={begin}>
            <Play size={16} fill="#fff" /> {needAgent && !agentOnline ? 'WAITING FOR SECURITY AGENT…' : busy ? 'STARTING…' : 'ENTER LOCKDOWN & BEGIN EXAMINATION'}
          </button>
        </div>
      </div>
    </div>
  );
}

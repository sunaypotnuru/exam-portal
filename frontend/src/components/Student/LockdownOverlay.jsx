import React, { useEffect } from 'react';
import ExamLogo from '../Common/ExamLogo';
import { AlertOctagon, Clock, Key, Maximize2, PhoneCall, ShieldAlert, WifiOff, Hourglass } from 'lucide-react';

const InstitutionHeader = ({ state }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, marginBottom: 12 }}>
    <ExamLogo size={44} showText={true} />
    <div style={{ fontSize: 16, fontWeight: 700, color: '#f8fafc', marginTop: 6, letterSpacing: '0.01em' }}>
      {state.slot?.institution_name || 'Universal AI University'}
    </div>
    <div style={{ fontSize: 13, fontWeight: 600, color: '#93c5fd' }}>
      {state.slot?.exam_title || state.slot?.exam_lab_id || 'Online Examination System'}
    </div>
  </div>
);

/** Full-screen blocking overlays. Order = priority. */
export default function LockdownOverlay({ state, isFullscreen, connected, disconnectedSecs, agentOnline, timeOver, onReenterFullscreen, onResumeViva }) {
  useEffect(() => {
    if (!state?.is_locked) return undefined;
    const block = (e) => {
      // Do not block typing inside form fields (e.g. submit password, lock password dialogs)
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', block, true);
    window.addEventListener('contextmenu', block, true);
    window.addEventListener('copy', block, true);
    window.addEventListener('cut', block, true);
    window.addEventListener('paste', block, true);
    window.addEventListener('selectstart', block, true);
    return () => {
      window.removeEventListener('keydown', block, true);
      window.removeEventListener('contextmenu', block, true);
      window.removeEventListener('copy', block, true);
      window.removeEventListener('cut', block, true);
      window.removeEventListener('paste', block, true);
      window.removeEventListener('selectstart', block, true);
    };
  }, [state?.is_locked]);

  // When not in fullscreen, auto-request on ANY user interaction (click/touch/key)
  useEffect(() => {
    if (isFullscreen) return undefined;
    onReenterFullscreen?.();
    const tryFs = () => {
      onReenterFullscreen?.();
    };
    window.addEventListener('click', tryFs, { capture: true });
    window.addEventListener('pointerdown', tryFs, { capture: true });
    window.addEventListener('keydown', tryFs, { capture: true });
    return () => {
      window.removeEventListener('click', tryFs, { capture: true });
      window.removeEventListener('pointerdown', tryFs, { capture: true });
      window.removeEventListener('keydown', tryFs, { capture: true });
    };
  }, [isFullscreen, onReenterFullscreen]);

  if (state.is_locked) {
    return (
      <div className="ovl ovl-red">
        <div className="ovl-card">
          <InstitutionHeader state={state} />
          <AlertOctagon size={60} color="#fca5a5" style={{ margin: '10px 0' }} />
          <h1>WORKSTATION LOCKED</h1>
          <p>{state.lock_reason || 'Your exam has been locked by the invigilator.'}</p>
          <div className="ovl-note"><PhoneCall size={17} /> Raise your hand and wait for the invigilator. Your work is saved; the lock is lifted remotely.</div>
        </div>
      </div>
    );
  }
  if (timeOver) {
    return (
      <div className="ovl">
        <div className="ovl-card">
          <InstitutionHeader state={state} />
          <Hourglass size={54} color="#fbbf24" style={{ margin: '10px 0' }} />
          <h2>Time is over</h2>
          <p>Your work has been saved and is being sealed automatically. Please stay seated.</p>
          <div className="spinner" style={{ margin: '12px auto 0' }} />
        </div>
      </div>
    );
  }
  if (state.is_paused) {
    return (
      <div className="ovl ovl-amber">
        <div className="ovl-card" style={{ borderColor: '#d97706' }}>
          <InstitutionHeader state={state} />
          <Clock size={46} color="#f59e0b" style={{ margin: '10px 0' }} />
          <h2 style={{ color: '#fef3c7' }}>VIVA VOCE IN PROGRESS</h2>
          <span className="ovl-pill">Examination timer paused</span>
          <p>Your workspace is locked while you attend the viva. The lab assistant enters the viva password to resume.</p>
          <button className="stu-btn stu-btn-primary" onClick={onResumeViva}><Key size={16} /> Resume examination</button>
        </div>
      </div>
    );
  }
  if (state.slot?.require_agent && !agentOnline) {
    return (
      <div className="ovl ovl-red">
        <div className="ovl-card">
          <InstitutionHeader state={state} />
          <ShieldAlert size={54} color="#fca5a5" style={{ margin: '10px 0' }} />
          <h2>Security agent not running</h2>
          <p>The security agent on this workstation stopped responding. This has been reported. Re-run the kiosk launcher or call the invigilator.</p>
        </div>
      </div>
    );
  }
  if (!connected && disconnectedSecs > 12) {
    return (
      <div className="ovl">
        <div className="ovl-card">
          <InstitutionHeader state={state} />
          <WifiOff size={50} color="#f87171" style={{ margin: '10px 0' }} />
          <h2>Connection to the exam server lost</h2>
          <p>Reconnecting automatically… Do not close this window. Unsaved changes are kept in this browser and will be uploaded when the connection returns.</p>
          <div className="spinner" style={{ margin: '12px auto 0' }} />
        </div>
      </div>
    );
  }
  if (!isFullscreen) {
    return (
      <div className="ovl" onClick={onReenterFullscreen} style={{ cursor: 'pointer' }}>
        <div className="ovl-card" style={{ borderColor: '#f59e0b' }} onClick={(e) => { e.stopPropagation(); onReenterFullscreen?.(); }}>
          <InstitutionHeader state={state} />
          <ShieldAlert size={52} color="#f59e0b" style={{ margin: '10px 0' }} />
          <h2>FULLSCREEN REQUIRED</h2>
          <p>The exam must run in fullscreen. Returning to fullscreen automatically or click anywhere to continue.</p>
          <button className="stu-btn stu-btn-warning" onClick={onReenterFullscreen}><Maximize2 size={18} /> Re-enter fullscreen</button>
        </div>
      </div>
    );
  }
  return null;
}

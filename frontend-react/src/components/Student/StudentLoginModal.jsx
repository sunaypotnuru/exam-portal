import React, { useState } from 'react';
import { Key, User, Hash, Lock, AlertCircle, ArrowRight } from 'lucide-react';
import UAILogo from '../Common/UAILogo';
import { voiceAnnouncer } from '../../services/voice';
import { studentApi } from '../../services/api';

/** Stable, privacy-light device fingerprint (detects a change of machine/browser mid-exam). */
export function deviceFingerprint() {
  const parts = [
    navigator.userAgent, navigator.language, navigator.platform, navigator.hardwareConcurrency,
    screen.width, screen.height, screen.colorDepth, Intl.DateTimeFormat().resolvedOptions().timeZone,
  ].join('|');
  let h = 0x811c9dc5;
  for (let i = 0; i < parts.length; i += 1) { h ^= parts.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return `fp${h.toString(16)}${parts.length.toString(16)}`;
}

function requestFullscreen() {
  try {
    const el = document.documentElement;
    const fn = el.requestFullscreen || el.webkitRequestFullscreen;
    if (fn && !document.fullscreenElement) fn.call(el).catch?.(() => {});
  } catch { /* ignore */ }
}

export default function StudentLoginModal({ onLoginSuccess }) {
  const params = new URLSearchParams(window.location.search);
  const [examLabId, setExamLabId] = useState(params.get('lab') || '');
  const [entryPassword, setEntryPassword] = useState('');
  const [rollNumber, setRollNumber] = useState(params.get('roll') || '');
  const [candidatePassword, setCandidatePassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    voiceAnnouncer.unlockAudio();
    requestFullscreen();
    try {
      const data = await studentApi.login({
        exam_lab_id: examLabId.trim().toUpperCase(),
        entry_password: entryPassword.trim(),
        roll_number: rollNumber.trim().toUpperCase(),
        password: candidatePassword.trim(),
        fingerprint: deviceFingerprint(),
      });
      onLoginSuccess(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const field = (label, icon, value, setter, opts = {}) => (
    <label className="stu-field">
      <span>{label}</span>
      <div className="stu-input-wrap">
        {icon}
        <input value={value} onChange={(e) => setter(e.target.value)} required autoComplete="off" spellCheck={false} {...opts} />
      </div>
    </label>
  );

  return (
    <div className="stu-center stu-login-bg">
      <div className="stu-card" style={{ width: '100%', maxWidth: 460 }}>
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}><UAILogo size={46} showText /></div>
          <p className="stu-muted" style={{ fontSize: '.85rem' }}>Enter the credentials provided by your in-room invigilator to unlock your laboratory examination workstation.</p>
        </div>
        {error && <div className="stu-alert"><AlertCircle size={18} /><span>{error}</span></div>}
        <form onSubmit={handleSubmit} className="stu-form">
          {field('1. Exam Lab ID', <Hash size={16} />, examLabId, setExamLabId, { placeholder: 'e.g. UAIEXAM-2026-CS101', className: 'mono' })}
          {field('2. Exam Entry Password', <Key size={16} />, entryPassword, setEntryPassword, { type: 'password', placeholder: 'Announced by the invigilator' })}
          {field('3. Roll Number / UAI ID', <User size={16} />, rollNumber, setRollNumber, { placeholder: 'e.g. UAI05BT12500', className: 'mono' })}
          {field('4. Your Password', <Lock size={16} />, candidatePassword, setCandidatePassword, { type: 'password', placeholder: 'Candidate password' })}
          <button type="submit" disabled={loading} className="stu-btn stu-btn-primary stu-btn-lg">
            {loading ? 'Verifying…' : (<><span>Enter Secure Exam Kiosk</span><ArrowRight size={18} /></>)}
          </button>
        </form>
        <p className="stu-muted" style={{ marginTop: 18, fontSize: '.72rem', textAlign: 'center' }}>
          Fullscreen, focus, clipboard and device activity are monitored and reported to the invigilator in real time.
        </p>
      </div>
    </div>
  );
}

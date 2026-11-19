import React, { useState } from 'react';
import { Key, User, Hash, Lock, AlertCircle, ArrowRight, Sun, Moon, Contrast } from 'lucide-react';
import ExamLogo from '../Common/ExamLogo';
import { useBranding } from '../../hooks/useBranding';
import { voiceAnnouncer } from '../../services/voice';
import { studentApi, deviceFingerprint } from '../../services/api';

function requestFullscreen() {
  try {
    const el = document.documentElement;
    const fn = el.requestFullscreen || el.webkitRequestFullscreen;
    if (fn && !document.fullscreenElement) fn.call(el).catch?.(() => {});
  } catch { /* ignore */ }
}

export default function StudentLoginModal({ onLoginSuccess }) {
  const { branding } = useBranding();
  const params = new URLSearchParams(window.location.search);
  const [examLabId, setExamLabId] = useState(params.get('lab') || params.get('exam_lab_id') || '');
  const [entryPassword, setEntryPassword] = useState('');
  const [rollNumber, setRollNumber] = useState(params.get('roll') || params.get('roll_number') || '');
  const [candidatePassword, setCandidatePassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('uai_theme') || 'light';
    }
    return 'light';
  });

  const cycleTheme = () => {
    const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'contrast' : 'light';
    setTheme(next);
    try { localStorage.setItem('uai_theme', next); } catch { /* ignore */ }
    if (typeof document !== 'undefined') {
      document.body.classList.remove('theme-dark', 'theme-light', 'theme-contrast');
      document.body.classList.add(`theme-${next}`);
      document.documentElement.setAttribute('data-theme', next);
    }
  };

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
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 2 }}>
          <button
            type="button"
            className="stu-btn stu-btn-ghost sm"
            onClick={cycleTheme}
            title={`Current theme: ${theme === 'dark' ? 'JellyFish Dark' : theme === 'contrast' ? 'High Contrast' : 'Daylight'}. Click to toggle.`}
            style={{ fontSize: '0.74rem', padding: '3px 9px' }}
          >
            {theme === 'dark' ? <Moon size={13} color="#a78bfa" /> : theme === 'contrast' ? <Contrast size={13} color="#38bdf8" /> : <Sun size={13} color="#f59e0b" />}
            {' '}{theme === 'dark' ? 'JellyFish' : theme === 'contrast' ? 'Contrast' : 'Daylight'}
          </button>
        </div>
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}><ExamLogo size={46} showText /></div>
          <p className="stu-muted" style={{ fontSize: '.85rem' }}>Enter the credentials provided by your in-room invigilator to unlock your laboratory examination workstation.</p>
        </div>
        {error && <div className="stu-alert"><AlertCircle size={18} /><span>{error}</span></div>}
        <form onSubmit={handleSubmit} className="stu-form">
          {field('1. Exam Lab ID', <Hash size={16} />, examLabId, setExamLabId, { placeholder: 'e.g. EXAM-2026-CS101', className: 'mono' })}
          {field('2. Exam Entry Password', <Key size={16} />, entryPassword, setEntryPassword, { type: 'password', placeholder: 'Announced by the invigilator' })}
          {field('3. Roll Number / Student ID', <User size={16} />, rollNumber, setRollNumber, { placeholder: 'e.g. 2026CS101 / Roll Number', className: 'mono' })}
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

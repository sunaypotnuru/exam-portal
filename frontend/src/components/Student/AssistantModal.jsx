import React, { useState } from 'react';
import { Key, AlertTriangle, Eye, EyeOff } from 'lucide-react';

const COPY = {
  PAUSE: ['Pause for viva voce', 'The lab assistant enters the slot’s VIVA password to pause this workstation. The exam timer stops while paused.', 'Pause exam'],
  RESUME: ['Resume after viva', 'The lab assistant enters the VIVA password to unlock the workstation and resume the timer.', 'Resume exam'],
  SUBMIT: ['Final Examination Submission', 'The invigilator inspects this workstation and enters the FINISH password. Your workspace files will be cryptographically sealed (HMAC-SHA256) and cannot be changed afterwards.', 'Seal & submit exam'],
};

export default function AssistantModal({ action, onConfirm, onClose, examSummary }) {
  const [pw, setPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(action !== 'SUBMIT');
  const [title, text, cta] = COPY[action] || COPY.PAUSE;

  const submit = async (e) => {
    e.preventDefault();
    if (action === 'SUBMIT' && !confirmed) {
      setErr('Please check the confirmation box before submitting.');
      return;
    }
    setErr('');
    setBusy(true);
    try {
      await onConfirm(pw);
    } catch (ex) {
      setErr(ex.message || 'Invalid password');
      setBusy(false);
    }
  };

  const total = examSummary?.total ?? 1;
  const attempted = examSummary?.attempted ?? (action === 'SUBMIT' ? 1 : 0);
  const unattempted = Math.max(0, total - attempted);
  const review = examSummary?.review ?? 0;

  return (
    <div className="ovl" style={{ zIndex: 10050, background: 'rgba(2,6,23,.82)' }}>
      <form className="ovl-card" style={{ maxWidth: action === 'SUBMIT' ? 520 : 440, textAlign: 'left' }} onSubmit={submit} data-allow-paste="true">
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
          <div className={`assist-icon ${action === 'SUBMIT' ? 'blue' : 'amber'}`}><Key size={20} /></div>
          <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{title}</h3>
        </div>
        <p style={{ fontSize: '.85rem', color: '#94a3b8', lineHeight: 1.5 }}>{text}</p>

        {action === 'SUBMIT' && examSummary && (
          <div style={{ margin: '14px 0 10px', background: '#0a101f', border: '1px solid #1e293b', borderRadius: '8px', padding: '12px' }}>
            <div style={{ fontSize: '.8rem', fontWeight: 700, color: '#38bdf8', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Exam Completion Summary
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', textAlign: 'center' }}>
              <div style={{ background: '#064e3b', border: '1px solid #059669', borderRadius: '6px', padding: '8px 4px' }}>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#4ade80' }}>{attempted}</div>
                <div style={{ fontSize: '.7rem', color: '#a7f3d0' }}>Attempted</div>
              </div>
              <div style={{ background: unattempted > 0 ? '#451a03' : '#1e293b', border: `1px solid ${unattempted > 0 ? '#d97706' : '#334155'}`, borderRadius: '6px', padding: '8px 4px' }}>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: unattempted > 0 ? '#fbbf24' : '#94a3b8' }}>{unattempted}</div>
                <div style={{ fontSize: '.7rem', color: unattempted > 0 ? '#fde68a' : '#cbd5e1' }}>Unattempted</div>
              </div>
              <div style={{ background: '#2e1065', border: '1px solid #7c3aed', borderRadius: '6px', padding: '8px 4px' }}>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#c084fc' }}>{review}</div>
                <div style={{ fontSize: '.7rem', color: '#ddd6fe' }}>Marked Review</div>
              </div>
            </div>

            {unattempted > 0 && (
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '10px', padding: '8px 10px', background: '#78350f', borderRadius: '6px', fontSize: '.78rem', color: '#fef3c7' }}>
                <AlertTriangle size={16} color="#fbbf24" style={{ flexShrink: 0 }} />
                <span>You have <b>{unattempted}</b> unanswered question(s). You may still submit, but unanswered questions receive 0 marks.</span>
              </div>
            )}
          </div>
        )}

        {err && <div className="stu-alert" style={{ marginTop: 10 }}>{err}</div>}

        {action === 'SUBMIT' && (
          <label style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', margin: '12px 0', fontSize: '.8rem', color: '#cbd5e1', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              style={{ marginTop: '2px' }}
            />
            <span>I confirm that I am ready to conclude and cryptographically seal my examination. I understand this action cannot be undone.</span>
          </label>
        )}

        <label className="stu-field" style={{ marginTop: 14 }}>
          <span>{action === 'SUBMIT' ? 'Invigilator finish password *' : 'Lab assistant viva password *'}</span>
          <div className="stu-input-wrap" style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Key size={16} />
            <input
              type={showPw ? 'text' : 'password'}
              autoFocus
              required
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder="Enter password…"
              style={{ flex: 1, paddingRight: '36px' }}
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? 'Hide password' : 'Show password'}
              title={showPw ? 'Hide password' : 'Show password'}
              style={{
                position: 'absolute',
                right: '8px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '4px',
              }}
            >
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
          <button type="button" className="stu-btn stu-btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className={`stu-btn ${action === 'SUBMIT' ? 'stu-btn-primary' : 'stu-btn-warning'}`} disabled={busy || (action === 'SUBMIT' && !confirmed)}>{busy ? 'Verifying…' : cta}</button>
        </div>
      </form>
    </div>
  );
}

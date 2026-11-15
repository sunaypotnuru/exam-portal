import React, { useState } from 'react';
import { Key } from 'lucide-react';

const COPY = {
  PAUSE: ['Pause for viva voce', 'The lab assistant enters the slot’s VIVA password to pause this workstation. The exam timer stops while paused.', 'Pause exam'],
  RESUME: ['Resume after viva', 'The lab assistant enters the VIVA password to unlock the workstation and resume the timer.', 'Resume exam'],
  SUBMIT: ['Final submission', 'The invigilator inspects this workstation and enters the FINISH password. Your files are sealed and cannot be changed afterwards.', 'Seal & submit'],
};

export default function AssistantModal({ action, onConfirm, onClose }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [title, text, cta] = COPY[action] || COPY.PAUSE;

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      await onConfirm(pw);
    } catch (ex) {
      setErr(ex.message || 'Invalid password');
      setBusy(false);
    }
  };

  return (
    <div className="ovl" style={{ zIndex: 10050, background: 'rgba(2,6,23,.82)' }}>
      <form className="ovl-card" style={{ maxWidth: 440, textAlign: 'left' }} onSubmit={submit} data-allow-paste="true">
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
          <div className={`assist-icon ${action === 'SUBMIT' ? 'blue' : 'amber'}`}><Key size={20} /></div>
          <h3 style={{ margin: 0 }}>{title}</h3>
        </div>
        <p style={{ fontSize: '.85rem' }}>{text}</p>
        {err && <div className="stu-alert" style={{ marginTop: 10 }}>{err}</div>}
        <label className="stu-field" style={{ marginTop: 14 }}>
          <span>{action === 'SUBMIT' ? 'Finish password' : 'Viva password'}</span>
          <div className="stu-input-wrap"><Key size={16} /><input type="password" autoFocus required value={pw} onChange={(e) => setPw(e.target.value)} /></div>
        </label>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
          <button type="button" className="stu-btn stu-btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className={`stu-btn ${action === 'SUBMIT' ? 'stu-btn-primary' : 'stu-btn-warning'}`} disabled={busy}>{busy ? 'Verifying…' : cta}</button>
        </div>
      </form>
    </div>
  );
}

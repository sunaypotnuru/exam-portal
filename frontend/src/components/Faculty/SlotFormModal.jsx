import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Modal, Field, Toggle } from './common';
import { YEARS, LANGUAGE_OPTIONS, useToast } from './facultyUtils';
import { facultyApi } from '../../services/api';

// MEDIUM-002 FIX: Use Web Crypto API for cryptographically secure password generation
const randomPw = (prefix) => {
  const array = new Uint8Array(8);
  crypto.getRandomValues(array);
  return prefix + Array.from(array, b => b.toString(36).padStart(2, '0')).join('').slice(0, 8);
};

export default function SlotFormModal({ slot, user, onClose, onSaved }) {
  const editing = !!slot;
  const live = slot?.status === 'LAUNCHED';
  const toast = useToast();
  const [subjects, setSubjects] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [availableUsers, setAvailableUsers] = useState([]);
  const [f, setF] = useState(() => ({
    exam_lab_id: slot?.exam_lab_id || `UAIEXAM-${new Date().getFullYear()}-`,
    exam_title: slot?.exam_title || '',
    subject_id: slot?.subject_id || '',
    subject_code: slot?.subject_code || '',
    subject_name: slot?.subject_name || '',
    faculty_in_charge: slot?.faculty_in_charge || user?.full_name || '',
    faculty_email: slot?.faculty_email || user?.email || '',
    target_year: slot?.target_year || '3rd Year',
    department: slot?.department || 'Computer Science & AI',
    room: slot?.room || '',
    instructions: slot?.instructions || '',
    entry_password: slot?.entry_password || randomPw('entry-'),
    viva_password: slot?.viva_password || randomPw('viva-'),
    finish_password: slot?.finish_password || randomPw('finish-'),
    duration_mins: slot?.duration_mins || 180,
    num_sets: slot?.num_sets || 4,
    allowed_languages: slot?.allowed_languages || [],
    sql_dialect: slot?.sql_dialect || 'mysql',
    require_agent: slot?.require_agent ?? true,
    auto_lock: slot?.auto_lock ?? true,
    max_violations: slot?.max_violations || 10,
    allow_file_create: slot?.allow_file_create ?? true,
    allow_code_completion: slot?.allow_code_completion ?? true,
    assigned_invigilators: slot?.assigned_invigilators || [],
    late_entry_mins: slot?.late_entry_mins || 0,
    scheduled_start: slot?.scheduled_start ? slot.scheduled_start.slice(0, 16) : '',
    auto_enroll: false,
  }));
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v && v.target ? (v.target.type === 'number' ? Number(v.target.value) : v.target.value) : v }));

  useEffect(() => {
    facultyApi.subjects().then((r) => setSubjects(r.subjects || [])).catch(() => {});
    facultyApi.users().then((r) => setAvailableUsers(r.users || [])).catch(() => {});
  }, []);

  const pickSubject = (id) => {
    const s = subjects.find((x) => x.id === id);
    setF((x) => ({
      ...x, subject_id: id, subject_code: s?.subject_code || '', subject_name: s?.subject_name || '',
      exam_title: x.exam_title || (s ? `${s.subject_name} — Laboratory Examination` : ''),
      exam_lab_id: x.exam_lab_id.endsWith('-') && s ? `${x.exam_lab_id}${s.subject_code}` : x.exam_lab_id,
      allowed_languages: s && /dbms|database/i.test(s.subject_name) && !x.allowed_languages.length ? ['sql', 'python'] : x.allowed_languages,
    }));
  };
  const toggleLang = (id) => setF((x) => ({ ...x, allowed_languages: x.allowed_languages.includes(id) ? x.allowed_languages.filter((l) => l !== id) : [...x.allowed_languages, id] }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!f.faculty_in_charge.trim()) { setError('Faculty in charge is required.'); return; }
    setBusy(true);
    try {
      let schedStart = null;
      if (f.scheduled_start) {
        const d = new Date(f.scheduled_start);
        if (!isNaN(d.getTime())) schedStart = d.toISOString();
      }
      const body = { ...f, scheduled_start: schedStart };
      let res;
      if (editing) {
        delete body.exam_lab_id; delete body.auto_enroll;
        const payload = live
          ? Object.fromEntries(['faculty_in_charge', 'room', 'instructions', 'max_violations', 'auto_lock', 'require_agent', 'late_entry_mins', 'allow_code_completion', 'assigned_invigilators'].map((k) => [k, body[k]]))
          : body;
        res = await facultyApi.updateSlot(slot.id, payload);
        toast('Exam slot updated.', 'success');
        onSaved(res.slot || res);
      } else {
        res = await facultyApi.createSlot(body);
        toast(`Created ${res.slot.exam_lab_id}${res.enrolled ? ` — ${res.enrolled} students enrolled & distributed across sets` : ''}.`, 'success', 7000);
        onSaved(res.slot);
      }
    } catch (ex) {
      setError(ex.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={editing ? `Edit ${slot.exam_lab_id}` : 'Create examination slot'} subtitle={live ? 'Exam is LIVE — only operational settings can be changed.' : 'Every slot appears in the slot list with its subject and faculty in charge.'} onClose={onClose} width={860}
      footer={<><button className="f-btn" onClick={onClose} type="button">Cancel</button><button className="f-btn f-btn-primary" form="slot-form" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create slot'}</button></>}>
      <form id="slot-form" onSubmit={submit}>
        {error && <div className="f-alert">{error}</div>}
        <div className="f-section-title">Exam identity</div>
        <div className="f-grid3">
          <Field label="Exam Lab ID *" hint="Students type this to log in."><input required disabled={editing} value={f.exam_lab_id} onChange={(e) => set('exam_lab_id')(e.target.value.toUpperCase())} className="mono" /></Field>
          <Field label="Subject *">
            <select required value={f.subject_id} onChange={(e) => pickSubject(e.target.value)} disabled={live}>
              <option value="">Select subject…</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.subject_code} — {s.subject_name}</option>)}
            </select>
          </Field>
          <Field label="Target year">
            <select value={f.target_year} onChange={set('target_year')} disabled={live}>{YEARS.map((y) => <option key={y}>{y}</option>)}<option value="ALL">All years</option></select>
          </Field>
          <Field label="Exam title *" span={2}><input required value={f.exam_title} onChange={set('exam_title')} disabled={live} /></Field>
          <Field label="Room / Lab"><input value={f.room} onChange={set('room')} placeholder="e.g. Lab 3, Block B" /></Field>
          <Field label="Faculty in charge *" hint="Shown on the slot list and student screens."><input required value={f.faculty_in_charge} onChange={set('faculty_in_charge')} /></Field>
          <Field label="Faculty email"><input type="email" value={f.faculty_email} onChange={set('faculty_email')} /></Field>
          <Field label="Department"><input value={f.department} onChange={set('department')} disabled={live} /></Field>
        </div>

        <div className="f-section-title">Timing & papers</div>
        <div className="f-grid4">
          <Field label="Duration (minutes)"><input type="number" min={5} max={1440} value={f.duration_mins} onChange={set('duration_mins')} disabled={live} /></Field>
          <Field label="Question sets"><input type="number" min={1} max={8} value={f.num_sets} onChange={set('num_sets')} disabled={live} /></Field>
          <Field label="Late entry window (min)" hint="0 = no limit"><input type="number" min={0} value={f.late_entry_mins} onChange={set('late_entry_mins')} /></Field>
          <Field label="Scheduled start (optional)"><input type="datetime-local" value={f.scheduled_start} onChange={set('scheduled_start')} disabled={live} /></Field>
        </div>

        <div className="f-section-title">Passwords</div>
        <div className="f-grid3">
          {[['entry_password', 'Entry password', 'Announced in the room to unlock login', 'entry-'], ['viva_password', 'Viva password', 'Lab assistant: pause / resume for viva', 'viva-'], ['finish_password', 'Finish password', 'Invigilator: authorise final submission', 'finish-']].map(([k, l, h, p]) => (
            <Field key={k} label={l} hint={h}>
              <div className="f-input-btn"><input required minLength={4} value={f[k]} onChange={set(k)} className="mono" disabled={live} />{!live && <button type="button" onClick={() => set(k)(randomPw(p))} title="Generate"><RefreshCw size={13} /></button>}</div>
            </Field>
          ))}
        </div>

        <div className="f-section-title">Languages & SQL lab</div>
        <div className="f-chips">
          {LANGUAGE_OPTIONS.map(([id, label]) => (
            <button type="button" key={id} disabled={live} className={`f-chip ${f.allowed_languages.includes(id) ? 'on' : ''}`} onClick={() => toggleLang(id)}>{label}</button>
          ))}
          <span className="f-muted" style={{ fontSize: '.75rem' }}>{f.allowed_languages.length ? `${f.allowed_languages.length} selected` : 'None selected = all languages allowed'}</span>
        </div>
        <div className="f-grid3" style={{ marginTop: 10 }}>
          <Field label="SQL engine for .sql files" hint="Each student gets a private database">
            <select value={f.sql_dialect} onChange={set('sql_dialect')} disabled={live}>
              <option value="mysql">MySQL (MariaDB 11 LTS)</option><option value="postgresql">PostgreSQL 16</option><option value="sqlite">SQLite 3</option>
            </select>
          </Field>
          <Field label="Auto-lock threshold (violation points)"><input type="number" min={1} max={1000} value={f.max_violations} onChange={set('max_violations')} /></Field>
        </div>

        <div className="f-section-title">Security & Editor Policy</div>
        <div className="f-grid2">
          <Toggle checked={f.require_agent} onChange={set('require_agent')} label="Require security agent (Windows / macOS / Linux)" hint="Students cannot start (and are blocked mid-exam) unless the kiosk agent is running." />
          <Toggle checked={f.auto_lock} onChange={set('auto_lock')} label="Auto-lock on threshold" hint="Lock a workstation automatically when its violation points reach the threshold." />
          <Toggle checked={f.allow_code_completion} onChange={set('allow_code_completion')} label="Enable IDE Autocomplete & IntelliSense" hint="Enables VS Code-style suggestions, standard library autocomplete, and parameter hints. Turn OFF for a plain unassisted exam." />
          <Toggle checked={f.allow_file_create} onChange={set('allow_file_create')} label="Students may create files" hint="Disable to restrict students to the provided starter files." />
          {!editing && <Toggle checked={f.auto_enroll} onChange={set('auto_enroll')} label="Auto-enroll target year" hint="Enroll every directory student of the target year and distribute them round-robin across sets." />}
        </div>
        <div className="f-section-title">Assigned Invigilators (Proctors)</div>
        <div style={{ marginBottom: 12 }}>
          <div className="f-chips">
            {availableUsers
              .filter((u) => u.role === 'INVIGILATOR' || u.role === 'FACULTY')
              .map((u) => {
                const selected = (f.assigned_invigilators || []).includes(u.email);
                return (
                  <button
                    type="button"
                    key={u.email}
                    className={`f-chip ${selected ? 'on' : ''}`}
                    onClick={() => {
                      const current = f.assigned_invigilators || [];
                      const next = selected ? current.filter((x) => x !== u.email) : [...current, u.email];
                      setF((x) => ({ ...x, assigned_invigilators: next }));
                    }}
                    title={u.email}
                  >
                    {u.full_name} ({u.role})
                  </button>
                );
              })}
            {availableUsers.filter((u) => u.role === 'INVIGILATOR' || u.role === 'FACULTY').length === 0 && (
              <span className="f-muted" style={{ fontSize: '.8rem' }}>No other faculty or invigilators registered yet.</span>
            )}
          </div>
          <span className="f-muted" style={{ fontSize: '.75rem', marginTop: 4, display: 'block' }}>
            {f.assigned_invigilators?.length
              ? `${f.assigned_invigilators.length} invigilator(s) assigned — they will see this exam in their portal.`
              : 'Select invigilators who have duty in this examination room.'}
          </span>
        </div>

        <Field label="Instructions shown to students"><textarea rows={3} value={f.instructions} onChange={set('instructions')} placeholder="e.g. Answer all questions. Save often. Raise your hand for viva." /></Field>
      </form>
    </Modal>
  );
}

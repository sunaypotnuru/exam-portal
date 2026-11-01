import React, { useState } from 'react';
import { UserPlus, Users, Shuffle, Trash2, Search, FileSpreadsheet } from 'lucide-react';
import { CandidateStatus, SetBadge, Empty, Modal, Field } from '../../common';
import { useAsync, useToast, YEARS } from '../../facultyUtils';
import { facultyApi } from '../../../../services/api';
import { useLiveEvent } from '../../../../hooks/useFacultySocket';

export default function CandidatesTab({ slot, editor, user }) {
  const toast = useToast();
  const isEditor = editor ?? (user?.role !== 'INVIGILATOR');
  const { data, reload } = useAsync(() => facultyApi.candidates(slot.id), [slot.id]);
  const [view, setView] = useState('sets');
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState({ roll_number: '', full_name: '', password: '', assigned_set: '' });
  const [enroll, setEnroll] = useState({ year: slot.target_year || '3rd Year', rolls: '' });
  const cands = (data?.candidates || []).filter((c) => {
    if (q && !`${c.roll_number} ${c.full_name}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (statusFilter === 'ALL') return true;
    const isPresent = c.status !== 'REGISTERED' || Number(c.login_count) > 0;
    if (statusFilter === 'PRESENT') return isPresent;
    if (statusFilter === 'ABSENT') return !isPresent;
    return c.status === statusFilter;
  });
  const codes = (slot.set_codes && slot.set_codes.length) ? slot.set_codes : Array.from({ length: slot.num_sets || 1 }, (_, i) => `SET_${String.fromCharCode(65 + i)}`);
  const locked = slot.status === 'COMPLETED';

  useLiveEvent((m) => {
    if (m.slot_id === slot.id && ['candidate_changed', 'submission', 'submission_removed', 'presence'].includes(m.event)) {
      reload();
    }
  }, [slot.id]);

  const act = async (fn, msg) => { try { const r = await fn(); toast(typeof msg === 'function' ? msg(r) : msg, 'success'); setDialog(null); reload(); } catch (e) { toast(e.message, 'error', 7000); } };
  const reassign = (c, s) => act(() => facultyApi.cand(slot.id, c.roll_number, 'set', { assigned_set: s }), `${c.roll_number} → ${s.replace('_', ' ')}`);
  const remove = (c) => window.confirm(`Remove ${c.roll_number} from this exam?`) && act(() => facultyApi.removeCandidate(slot.id, c.roll_number), 'Candidate removed');

  const exportAttendanceCsv = () => {
    const list = data?.candidates || [];
    if (!list.length) {
      toast('No candidates enrolled to export.', 'info');
      return;
    }
    const esc = (v) => {
      let s = String(v ?? '');
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const headers = ['Roll Number', 'Full Name', 'Paper Set', 'Status', 'Attendance', 'Login Count', 'Violation Points', 'Draft Files'];
    const rows = [headers.join(',')];
    list.forEach((c) => {
      const isPresent = c.status !== 'REGISTERED' || Number(c.login_count) > 0;
      rows.push([
        esc(c.roll_number),
        esc(c.full_name),
        esc(c.assigned_set),
        esc(c.status),
        isPresent ? '"PRESENT"' : '"ABSENT"',
        c.login_count ?? 0,
        c.violation_points ?? 0,
        c.total_draft_files ?? 0,
      ].join(','));
    });
    const blob = new Blob([rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_${slot.exam_lab_id || slot.id}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast('Attendance CSV exported successfully.', 'success');
  };

  return (
    <div>
      <div className="f-toolbar">
        <div className="f-toolbar-left">
          <div className="f-segment"><button className={view === 'sets' ? 'on' : ''} onClick={() => setView('sets')}>By paper set</button><button className={view === 'table' ? 'on' : ''} onClick={() => setView('table')}>Table</button></div>
          <span className="f-muted">{data?.candidates?.length || 0} enrolled</span>
        </div>
        <div className="f-toolbar-right">
          {isEditor && !locked && <>
            <button className="f-btn sm" onClick={() => setDialog('enroll')}><Users size={14} /> Enroll from directory</button>
            <button className="f-btn sm" onClick={() => setDialog('add')}><UserPlus size={14} /> Add candidate</button>
            <button className="f-btn sm" onClick={() => act(() => facultyApi.shuffle(slot.id, 'random'), (r) => `Shuffled — ${r.changed} candidate(s) moved (only those not started)`)}><Shuffle size={14} /> Shuffle sets</button>
          </>}
          <button className="f-btn sm" onClick={exportAttendanceCsv} title="Download Attendance CSV sheet"><FileSpreadsheet size={14} /> Attendance CSV</button>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '12px', background: 'var(--f-card-bg)', color: 'var(--f-text)', border: '1px solid var(--f-border)' }}>
            <option value="ALL">All Statuses</option>
            <option value="PRESENT">Present only</option>
            <option value="ABSENT">Absent only</option>
            <option value="SUBMITTED">Submitted only</option>
            <option value="IN_PROGRESS">In Progress only</option>
            <option value="REGISTERED">Not logged in</option>
          </select>
          <div className="f-search"><Search size={15} /><input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
      </div>

      {cands.length === 0 ? <Empty text="No candidates enrolled yet. Use “Enroll from directory” or “Add candidate”." /> : view === 'sets' ? (
        <div className="f-set-columns" style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.min(codes.length, 4))}, minmax(220px, 1fr))` }}>
          {codes.map((code) => {
            const inSet = cands.filter((c) => c.assigned_set === code);
            return (
              <div key={code} className="f-set-col">
                <div className="f-set-col-head"><SetBadge set={code} /> <b>{code.replace('_', ' ')}</b><span>{inSet.length}</span></div>
                {inSet.map((c) => (
                  <div key={c.roll_number} className="f-set-item">
                    <div><b className="mono">{c.roll_number}</b><div className="f-sub">{c.full_name}</div></div>
                    {isEditor && c.status === 'REGISTERED' && !locked ? (
                      <select value={c.assigned_set} onChange={(e) => reassign(c, e.target.value)}>{codes.map((s) => <option key={s} value={s}>{s.split('_')[1]}</option>)}</select>
                    ) : <CandidateStatus c={c} />}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="f-table-wrap">
          <table className="f-table">
            <thead><tr><th>Roll number</th><th>Name</th><th>Set</th><th>Status</th><th>Logins</th><th>Violation pts</th><th>Files</th><th /></tr></thead>
            <tbody>
              {cands.map((c) => (
                <tr key={c.roll_number}>
                  <td className="mono"><b>{c.roll_number}</b></td><td>{c.full_name}</td>
                  <td>{isEditor && c.status === 'REGISTERED' && !locked ? <select value={c.assigned_set} onChange={(e) => reassign(c, e.target.value)}>{codes.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select> : <SetBadge set={c.assigned_set} />}</td>
                  <td><CandidateStatus c={c} /></td><td>{c.login_count}</td><td>{c.violation_points}</td><td>{c.total_draft_files}</td>
                  <td>{isEditor && c.status === 'REGISTERED' && <button className="f-icon-btn danger" title="Remove" onClick={() => remove(c)}><Trash2 size={14} /></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialog === 'add' && (
        <Modal title="Add candidate" subtitle="Students in the directory only need their roll number; their directory password is reused." onClose={() => setDialog(null)} width={560}
          footer={<><button className="f-btn" onClick={() => setDialog(null)}>Cancel</button><button className="f-btn f-btn-primary" onClick={() => act(() => facultyApi.addCandidate(slot.id, form), `${form.roll_number.toUpperCase()} added`)}>Add</button></>}>
          <div className="f-grid2">
            <Field label="Roll number *"><input className="mono" value={form.roll_number} onChange={(e) => setForm({ ...form, roll_number: e.target.value.toUpperCase() })} /></Field>
            <Field label="Full name"><input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
            <Field label="Password" hint="Required if not in the directory"><input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
            <Field label="Paper set"><select value={form.assigned_set} onChange={(e) => setForm({ ...form, assigned_set: e.target.value })}><option value="">Auto (least loaded)</option>{codes.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></Field>
          </div>
        </Modal>
      )}
      {dialog === 'enroll' && (
        <Modal title="Enroll from student directory" subtitle="Already-enrolled students are skipped; new ones are distributed round-robin across sets." onClose={() => setDialog(null)} width={560}
          footer={<><button className="f-btn" onClick={() => setDialog(null)}>Cancel</button><button className="f-btn f-btn-primary" onClick={() => act(() => facultyApi.enroll(slot.id, enroll.rolls.trim() ? { roll_numbers: enroll.rolls.split(/[\s,;]+/).filter(Boolean) } : { year: enroll.year }), (r) => `${r.enrolled} student(s) enrolled`)}>Enroll</button></>}>
          <Field label="Academic year"><select value={enroll.year} onChange={(e) => setEnroll({ ...enroll, year: e.target.value })}>{YEARS.map((y) => <option key={y}>{y}</option>)}<option value="ALL">All years</option></select></Field>
          <Field label="…or specific roll numbers" hint="Comma / space / newline separated. Overrides the year."><textarea rows={4} className="mono" value={enroll.rolls} onChange={(e) => setEnroll({ ...enroll, rolls: e.target.value })} /></Field>
        </Modal>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import { UserPlus, Upload, Download, Trash2, KeyRound, Search, ClipboardList } from 'lucide-react';
import { Empty, Modal, Field } from '../common';
import { useAsync, useToast, YEARS } from '../facultyUtils';
import { facultyApi, downloadUrl } from '../../../services/api';

export default function StudentsPage({ user }) {
  const toast = useToast();
  const [year, setYear] = useState('3rd Year');
  const { data, reload, loading } = useAsync(() => facultyApi.students(year), [year]);
  const [q, setQ] = useState('');
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState({ roll_number: '', full_name: '', section: '', email: '', password: 'exam2026', department: 'Computer Science & AI' });
  const [bulk, setBulk] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const editor = user?.role !== 'INVIGILATOR';
  const rows = (data?.students || []).filter((s) => !q || `${s.roll_number} ${s.full_name} ${s.section} ${s.email}`.toLowerCase().includes(q.toLowerCase()));

  const act = async (fn, msg) => { setBusy(true); try { const r = await fn(); toast(typeof msg === 'function' ? msg(r) : msg, 'success', 6000); setDialog(null); reload(); } catch (e) { toast(e.message, 'error', 7000); } finally { setBusy(false); } };
  const addOne = () => act(() => facultyApi.addStudent({ ...form, year: year === 'ALL' ? '1st Year' : year }), `${form.roll_number} saved`);
  const addBulk = () => {
    const students = bulk.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const [roll_number, full_name, password, section] = l.split(/[,\t]/).map((x) => (x || '').trim());
      return { roll_number, full_name: full_name || roll_number, password: password || 'exam2026', section, year: year === 'ALL' ? '1st Year' : year };
    });
    return act(() => facultyApi.bulkStudents(students), (r) => `${r.enrolled_count} saved${r.errors?.length ? `, ${r.errors.length} error(s)` : ''}`);
  };
  const upload = () => act(() => facultyApi.uploadStudents(file, year === 'ALL' ? '1st Year' : year), (r) => `Imported ${r.enrolled_count} student(s)${r.errors?.length ? ` · ${r.errors.length} row error(s)` : ''}`);
  const resetPw = (s) => { const pw = window.prompt(`New password for ${s.roll_number}:`, 'exam2026'); if (pw) act(() => facultyApi.studentPassword(s.roll_number, pw), 'Password updated (also for un-submitted exam enrolments)'); };
  const del = (s) => window.confirm(`Remove ${s.roll_number} from the directory? (existing exam records are kept)`) && act(() => facultyApi.deleteStudent(s.roll_number), 'Removed');

  return (
    <div className="f-page">
      <div className="f-page-head">
        <div><h1>Student Directory</h1><p>Master list of students by academic year. Slots auto-enroll students of their target year.</p></div>
        {editor && <div className="f-btn-row">
          <a className="f-btn" href={downloadUrl('/faculty/students/template')}><Download size={15} /> Excel template</a>
          <button className="f-btn" onClick={() => setDialog('upload')}><Upload size={15} /> Import Excel / CSV</button>
          <button className="f-btn" onClick={() => setDialog('bulk')}><ClipboardList size={15} /> Paste list</button>
          <button className="f-btn f-btn-primary" onClick={() => setDialog('add')}><UserPlus size={15} /> Add student</button>
        </div>}
      </div>
      <div className="f-toolbar">
        <div className="f-segment">{[...YEARS, 'ALL'].map((y) => <button key={y} className={year === y ? 'on' : ''} onClick={() => setYear(y)}>{y === 'ALL' ? 'All years' : y}</button>)}</div>
        <div className="f-toolbar-right"><span className="f-muted">{rows.length} student(s)</span><div className="f-search"><Search size={15} /><input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      </div>
      <section className="f-card">
        {loading && !data ? <div className="f-center-pad"><div className="spinner" /></div> : rows.length === 0 ? <Empty text="No students in this year yet." /> : (
          <div className="f-table-wrap">
            <table className="f-table">
              <thead><tr><th>Roll number</th><th>Name</th><th>Year</th><th>Section</th><th>Department</th><th>Email</th><th /></tr></thead>
              <tbody>{rows.map((s) => (
                <tr key={s.roll_number}>
                  <td className="mono"><b>{s.roll_number}</b></td><td>{s.full_name}</td><td>{s.year}</td><td>{s.section || '—'}</td><td>{s.department}</td><td>{s.email || '—'}</td>
                  <td className="nowrap">{editor && <><button className="f-icon-btn" title="Reset password" onClick={() => resetPw(s)}><KeyRound size={14} /></button><button className="f-icon-btn danger" title="Remove" onClick={() => del(s)}><Trash2 size={14} /></button></>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>

      {dialog === 'add' && (
        <Modal title={`Add student — ${year === 'ALL' ? '1st Year' : year}`} onClose={() => setDialog(null)} width={600}
          footer={<><button className="f-btn" onClick={() => setDialog(null)}>Cancel</button><button className="f-btn f-btn-primary" disabled={busy || !form.roll_number} onClick={addOne}>Save</button></>}>
          <div className="f-grid2">
            <Field label="Roll number *"><input className="mono" value={form.roll_number} onChange={(e) => setForm({ ...form, roll_number: e.target.value.toUpperCase() })} /></Field>
            <Field label="Full name *"><input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
            <Field label="Section"><input value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} /></Field>
            <Field label="Email"><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Password"><input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
            <Field label="Department"><input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
      {dialog === 'bulk' && (
        <Modal title={`Paste students — ${year === 'ALL' ? '1st Year' : year}`} subtitle="One per line: roll number, name, password, section (password & section optional)." onClose={() => setDialog(null)} width={640}
          footer={<><button className="f-btn" onClick={() => setDialog(null)}>Cancel</button><button className="f-btn f-btn-primary" disabled={busy || !bulk.trim()} onClick={addBulk}>Save all</button></>}>
          <textarea className="f-textarea mono" rows={12} value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={'UAI05BT12501, Aarav Sharma, exam2026, A\nUAI05BT12502, Diya Patel'} />
        </Modal>
      )}
      {dialog === 'upload' && (
        <Modal title="Import from Excel / CSV" subtitle="Columns detected automatically: Roll Number, Full Name, Year, Department, Section, Email, Password." onClose={() => setDialog(null)} width={560}
          footer={<><button className="f-btn" onClick={() => setDialog(null)}>Cancel</button><button className="f-btn f-btn-primary" disabled={busy || !file} onClick={upload}>{busy ? 'Importing…' : 'Import'}</button></>}>
          <input type="file" accept=".xlsx,.csv" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          <p className="f-muted" style={{ marginTop: 10, fontSize: '.8rem' }}>Rows without a Year column go into <b>{year === 'ALL' ? '1st Year' : year}</b>. Existing roll numbers are updated.</p>
        </Modal>
      )}
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { UserPlus, Upload, Download, Trash2, KeyRound, Search, ClipboardList, Edit2, FileSpreadsheet } from 'lucide-react';
import { Empty, Modal, Field, FacultyConfirmModal, executeWithConfirm } from '../common';
import { useAsync, useToast, getStoredAcademicYears, getStoredDepartments } from '../facultyUtils';
import { facultyApi, downloadUrl } from '../../../services/api';

export default function StudentsPage({ user }) {
  const toast = useToast();
  const [academicYears, setAcademicYears] = useState(getStoredAcademicYears);
  const [departmentsList, setDepartmentsList] = useState(getStoredDepartments);
  const [year, setYear] = useState('ALL');
  const { data, reload, loading } = useAsync(() => facultyApi.students(year), [year]);
  const [q, setQ] = useState('');
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState({ roll_number: '', full_name: '', section: '', email: '', password: 'exam2026', department: '', year: '' });
  const [editingStudent, setEditingStudent] = useState(null);
  const [bulk, setBulk] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null);
  const editor = user?.role !== 'INVIGILATOR';
  const rows = (data?.students || []).filter((s) => !q || `${s.roll_number} ${s.full_name} ${s.section} ${s.email}`.toLowerCase().includes(q.toLowerCase()));

  useEffect(() => {
    facultyApi.academicYears().then((r) => {
      if (r?.years?.length) {
        setAcademicYears(r.years);
        try { localStorage.setItem('uai_academic_years', JSON.stringify(r.years)); } catch {}
      }
    }).catch(() => {});
    facultyApi.departments?.().then((r) => {
      if (r?.departments?.length) {
        setDepartmentsList(r.departments);
        try { localStorage.setItem('uai_faculty_departments', JSON.stringify(r.departments)); } catch {}
      }
    }).catch(() => {});
  }, []);

  const currentDefaultYear = year === 'ALL' ? (academicYears[0] || '1st Year') : year;
  const currentDefaultDept = departmentsList[0] || 'Computer Science & AI';

  const act = async (fn, msg) => {
    setBusy(true);
    try {
      const r = await fn();
      setDialog(null);
      setEditingStudent(null);
      reload();
      try {
        toast(typeof msg === 'function' ? msg(r) : msg, 'success', 6000);
      } catch { /* ignore toast error */ }
    } catch (e) {
      try {
        toast(e.message, 'error', 7000);
      } catch {
        console.error(e);
      }
    } finally {
      setBusy(false);
    }
  };
  const addOne = () => act(() => facultyApi.addStudent({
    ...form,
    year: form.year || currentDefaultYear,
    department: form.department || currentDefaultDept,
  }), `${form.roll_number} saved`);

  const editOne = () => act(() => facultyApi.addStudent({ ...editingStudent }), `${editingStudent.roll_number} updated`);

  const addBulk = () => {
    const students = bulk.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const [roll_number, full_name, password, section, dept, yr] = l.split(/[,\t]/).map((x) => (x || '').trim());
      return {
        roll_number,
        full_name: full_name || roll_number,
        password: password || 'exam2026',
        section,
        department: dept || currentDefaultDept,
        year: yr || currentDefaultYear,
      };
    });
    return act(() => facultyApi.bulkStudents(students), (r) => `${r.enrolled_count} saved${r.errors?.length ? `, ${r.errors.length} error(s)` : ''}`);
  };
  const upload = () => act(() => facultyApi.uploadStudents(file, currentDefaultYear), (r) => `Imported ${r.enrolled_count} student(s)${r.errors?.length ? ` · ${r.errors.length} row error(s)` : ''}`);
  const resetPw = (s) => { const pw = window.prompt(`New password for ${s.roll_number}:`, 'exam2026'); if (pw) act(() => facultyApi.studentPassword(s.roll_number, pw), 'Password updated (also for un-submitted exam enrolments)'); };
  const del = (s) => {
    executeWithConfirm({
      title: 'Delete Student',
      message: (
        <div>
          <p style={{ margin: '0 0 8px' }}>
            Are you sure you want to permanently remove student <strong>{s.roll_number}</strong> ({s.full_name || 'Student'}) from the directory?
          </p>
          <p style={{ margin: 0, fontSize: '.82rem', color: '#64748b' }}>
            Note: Existing historical exam records and submitted papers will remain intact.
          </p>
        </div>
      ),
      confirmText: 'Delete Student',
      storageKey: 'uai_skip_delete_student',
      setConfirmModal,
      onConfirm: () => act(() => facultyApi.deleteStudent(s.roll_number), 'Student removed from directory'),
    });
  };

  const exportDirectoryCsv = () => {
    if (!rows.length) {
      toast('No students found to export', 'info');
      return;
    }
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = ['Roll Number', 'Full Name', 'Year', 'Section', 'Department', 'Email'];
    const csvContent = [headers.join(',')];
    rows.forEach((s) => {
      csvContent.push([
        esc(s.roll_number),
        esc(s.full_name),
        esc(s.year),
        esc(s.section),
        esc(s.department),
        esc(s.email),
      ].join(','));
    });
    const blob = new Blob([csvContent.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `students_${year.toLowerCase().replace(/\s+/g, '_')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast('Student directory exported to CSV', 'success');
  };

  return (
    <div className="f-page">
      <div className="f-page-head">
        <div><h1>Student Directory</h1><p>Master list of students by academic year. Slots auto-enroll students of their target year.</p></div>
        {editor && <div className="f-btn-row">
          <a className="f-btn" href={downloadUrl('/faculty/students/template')}><Download size={15} /> Excel template</a>
          <button className="f-btn" onClick={exportDirectoryCsv} title="Export current student list as CSV"><FileSpreadsheet size={15} /> Export CSV</button>
          <button className="f-btn" onClick={() => setDialog('upload')}><Upload size={15} /> Import Excel / CSV</button>
          <button className="f-btn" onClick={() => setDialog('bulk')}><ClipboardList size={15} /> Paste list</button>
          <button className="f-btn f-btn-primary" onClick={() => setDialog('add')}><UserPlus size={15} /> Add student</button>
        </div>}
      </div>
      <div className="f-toolbar">
        <div className="f-segment">{[...academicYears, 'ALL'].map((y) => <button key={y} className={year === y ? 'on' : ''} onClick={() => setYear(y)}>{y === 'ALL' ? 'All years' : y}</button>)}</div>
        <div className="f-toolbar-right"><span className="f-muted">{rows.length} student(s)</span><div className="f-search"><Search size={15} /><input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      </div>
      <section className="f-card">
        {loading && !data ? <div className="f-center-pad"><div className="spinner" /></div> : rows.length === 0 ? <Empty text={year === 'ALL' ? 'No students in directory yet.' : `No students in ${year} yet.`} /> : (
          <div className="f-table-wrap">
            <table className="f-table">
              <thead><tr><th>Roll number</th><th>Name</th><th>Year</th><th>Section</th><th>Department</th><th>Email</th><th /></tr></thead>
              <tbody>{rows.map((s) => (
                <tr key={s.roll_number}>
                  <td className="mono"><b>{s.roll_number}</b></td><td>{s.full_name}</td><td>{s.year}</td><td>{s.section || '—'}</td><td>{s.department}</td><td>{s.email || '—'}</td>
                  <td className="nowrap">{editor && (
                    <>
                      <button className="f-icon-btn" title="Edit student" onClick={() => { setEditingStudent({ ...s }); setDialog('edit'); }}><Edit2 size={14} /></button>
                      <button className="f-icon-btn" title="Reset password" onClick={() => resetPw(s)}><KeyRound size={14} /></button>
                      <button className="f-icon-btn danger" title="Remove" onClick={() => del(s)}><Trash2 size={14} /></button>
                    </>
                  )}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>

      {dialog === 'add' && (
        <Modal title={`Add student ${year === 'ALL' ? '' : `— ${year}`}`} onClose={() => setDialog(null)} width={600}
          footer={<><button className="f-btn" onClick={() => setDialog(null)}>Cancel</button><button className="f-btn f-btn-primary" disabled={busy || !form.roll_number} onClick={addOne}>Save</button></>}>
          <div className="f-grid2">
            <Field label="Roll number *"><input className="mono" value={form.roll_number} onChange={(e) => setForm({ ...form, roll_number: e.target.value.toUpperCase() })} /></Field>
            <Field label="Full name *"><input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
            <Field label="Section"><input value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} /></Field>
            <Field label="Academic Year">
              <select value={form.year || currentDefaultYear} onChange={(e) => setForm({ ...form, year: e.target.value })}>
                {academicYears.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </Field>
            <Field label="Department">
              <select value={form.department || currentDefaultDept} onChange={(e) => setForm({ ...form, department: e.target.value })}>
                {departmentsList.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
            <Field label="Email"><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Password"><input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          </div>
        </Modal>
      )}

      {dialog === 'edit' && editingStudent && (
        <Modal title={`Edit student — ${editingStudent.roll_number}`} onClose={() => { setDialog(null); setEditingStudent(null); }} width={600}
          footer={<><button className="f-btn" onClick={() => { setDialog(null); setEditingStudent(null); }}>Cancel</button><button className="f-btn f-btn-primary" disabled={busy} onClick={editOne}>Save Changes</button></>}>
          <div className="f-grid2">
            <Field label="Roll number"><input className="mono" disabled value={editingStudent.roll_number} /></Field>
            <Field label="Full name *"><input value={editingStudent.full_name} onChange={(e) => setEditingStudent({ ...editingStudent, full_name: e.target.value })} /></Field>
            <Field label="Section"><input value={editingStudent.section || ''} onChange={(e) => setEditingStudent({ ...editingStudent, section: e.target.value })} /></Field>
            <Field label="Academic Year">
              <select value={editingStudent.year || currentDefaultYear} onChange={(e) => setEditingStudent({ ...editingStudent, year: e.target.value })}>
                {editingStudent.year && !academicYears.includes(editingStudent.year) && (
                  <option value={editingStudent.year}>{editingStudent.year}</option>
                )}
                {academicYears.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </Field>
            <Field label="Department">
              <select value={editingStudent.department || currentDefaultDept} onChange={(e) => setEditingStudent({ ...editingStudent, department: e.target.value })}>
                {editingStudent.department && !departmentsList.includes(editingStudent.department) && (
                  <option value={editingStudent.department}>{editingStudent.department}</option>
                )}
                {departmentsList.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
            <Field label="Email"><input value={editingStudent.email || ''} onChange={(e) => setEditingStudent({ ...editingStudent, email: e.target.value })} /></Field>
          </div>
        </Modal>
      )}

      {dialog === 'bulk' && (
        <Modal title={`Paste students ${year === 'ALL' ? '' : `— ${year}`}`} subtitle="One per line: roll number, name, password, section (password & section optional)." onClose={() => setDialog(null)} width={640}
          footer={<><button className="f-btn" onClick={() => setDialog(null)}>Cancel</button><button className="f-btn f-btn-primary" disabled={busy || !bulk.trim()} onClick={addBulk}>Save all</button></>}>
          <textarea className="f-textarea mono" rows={12} value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={'2026CS101, Aarav Sharma, exam2026, A\n2026CS102, Diya Patel'} />
        </Modal>
      )}
      {dialog === 'upload' && (
        <Modal title="Import from Excel / CSV" subtitle="Columns detected automatically: Roll Number, Full Name, Year, Department, Section, Email, Password." onClose={() => setDialog(null)} width={560}
          footer={<><button className="f-btn" onClick={() => setDialog(null)}>Cancel</button><button className="f-btn f-btn-primary" disabled={busy || !file} onClick={upload}>{busy ? 'Importing…' : 'Import'}</button></>}>
          <input type="file" accept=".xlsx,.csv" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          <p className="f-muted" style={{ marginTop: 10, fontSize: '.8rem' }}>Rows without a Year column go into <b>{currentDefaultYear}</b>. Existing roll numbers are updated.</p>
        </Modal>
      )}

      {confirmModal && (
        <FacultyConfirmModal {...confirmModal} onClose={() => setConfirmModal(null)} />
      )}
    </div>
  );
}

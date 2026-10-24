import React, { useState } from 'react';
import { Plus, Trash2, BookMarked } from 'lucide-react';
import { Empty, Field } from '../common';
import { useAsync, useToast } from '../facultyUtils';
import { facultyApi } from '../../../services/api';

export default function SubjectsPage({ user }) {
  const toast = useToast();
  const { data, setData } = useAsync(() => facultyApi.subjects(), []);
  const [f, setF] = useState({ subject_code: '', subject_name: '', department: 'Computer Science & AI' });
  const editor = user?.role !== 'INVIGILATOR';
  const add = async (e) => {
    e.preventDefault();
    try { setData(await facultyApi.addSubject(f)); toast('Subject saved', 'success'); setF({ ...f, subject_code: '', subject_name: '' }); } catch (ex) { toast(ex.message, 'error'); }
  };
  const del = async (s) => { if (!window.confirm(`Delete ${s.subject_code}? Existing slots keep their subject name.`)) return; try { setData(await facultyApi.deleteSubject(s.id)); } catch (e) { toast(e.message, 'error'); } };
  return (
    <div className="f-page">
      <div className="f-page-head"><div><h1>Laboratory Subjects</h1><p>Subjects offered for lab examinations. Picked when creating an exam slot.</p></div></div>
      <div className="f-two-col wide-left">
        <section className="f-card">
          {(data?.subjects || []).length === 0 ? <Empty icon={BookMarked} text="No subjects yet." /> : (
            <table className="f-table">
              <thead><tr><th>Code</th><th>Subject</th><th>Department</th><th /></tr></thead>
              <tbody>{(data?.subjects || []).map((s) => (
                <tr key={s.id}><td className="mono"><b>{s.subject_code}</b></td><td>{s.subject_name}</td><td>{s.department}</td><td>{editor && <button className="f-icon-btn danger" onClick={() => del(s)}><Trash2 size={14} /></button>}</td></tr>
              ))}</tbody>
            </table>
          )}
        </section>
        {editor && (
          <form className="f-card" onSubmit={add}>
            <div className="f-card-head"><h3><Plus size={16} /> Add / update subject</h3></div>
            <Field label="Subject code"><input required className="mono" value={f.subject_code} onChange={(e) => setF({ ...f, subject_code: e.target.value.toUpperCase() })} placeholder="CS305" /></Field>
            <Field label="Subject name"><input required value={f.subject_name} onChange={(e) => setF({ ...f, subject_name: e.target.value })} placeholder="Computer Networks Laboratory" /></Field>
            <Field label="Department"><input value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></Field>
            <button className="f-btn f-btn-primary f-btn-block">Save subject</button>
          </form>
        )}
      </div>
    </div>
  );
}

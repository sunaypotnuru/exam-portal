import React, { useState } from 'react';
import Editor from '@monaco-editor/react';
import { Save, Plus, Trash2, Lock, FlaskConical, FilePlus, CheckCircle2, XCircle, Upload, FileText } from 'lucide-react';
import { SetBadge, Field, Empty, FacultyConfirmModal, executeWithConfirm } from '../../common';
import { useAsync, useToast } from '../../facultyUtils';
import { facultyApi } from '../../../../services/api';

const lang = (p) => ({ py: 'python', c: 'c', cpp: 'cpp', java: 'java', js: 'javascript', ts: 'typescript', go: 'go', rs: 'rust', php: 'php', rb: 'ruby', sql: 'sql', html: 'html', css: 'css', sh: 'shell', r: 'r', json: 'json' }[(p || '').split('.').pop().toLowerCase()] || 'plaintext');
const MATCH = [['exact', 'Exact (trailing spaces ignored)'], ['ignore_whitespace', 'Ignore all whitespace'], ['ignore_case', 'Ignore case'], ['contains', 'Output contains'], ['regex', 'Regular expression']];

function PaperSetEditor({ slot, active, initialSet, frozen, testsOnly, onSaved, onReload, onDirtyChange }) {
  const toast = useToast();
  const [draft, setDraft] = useState(() => ({
    title: initialSet?.title || '',
    description: initialSet?.description || '',
    files: (initialSet?.files || []).map((f) => ({ ...f })),
    test_cases: (initialSet?.test_cases || []).map((t) => ({ ...t })),
  }));
  const [file, setFile] = useState(() => initialSet?.files?.[0]?.file_path || null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dry, setDry] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);

  const upd = (patch) => {
    setDraft((d) => ({ ...d, ...patch }));
    setDirty(true);
    if (onDirtyChange) onDirtyChange(true);
  };
  const updFile = (path, patch) => upd({ files: draft.files.map((f) => (f.file_path === path ? { ...f, ...patch } : f)) });
  const updTest = (i, patch) => upd({ test_cases: draft.test_cases.map((t, j) => (j === i ? { ...t, ...patch } : t)) });
  const addFile = () => {
    const name = window.prompt('Starter file name (e.g. solution.py, Main.java, queries.sql):');
    if (!name) return;
    if (draft.files.some((f) => f.file_path === name)) { toast('File exists', 'error'); return; }
    upd({ files: [...draft.files, { file_path: name.trim(), file_content: '', read_only: false }] });
    setFile(name.trim());
  };
  const removeFile = (p) => {
    executeWithConfirm({
      title: 'Remove Starter File',
      message: `Are you sure you want to remove starter file "${p}" from this question set?`,
      confirmText: 'Remove File',
      storageKey: 'uai_skip_delete_paper_file',
      setConfirmModal,
      onConfirm: () => {
        upd({ files: draft.files.filter((f) => f.file_path !== p) });
        setFile(null);
      },
    });
  };
  const handleUploadResource = (e) => {
    const uploadedFiles = Array.from(e.target.files || []);
    if (!uploadedFiles.length) return;

    let processed = 0;
    const newFiles = [...draft.files];

    uploadedFiles.forEach((f) => {
      const reader = new FileReader();
      const name = f.name;
      const ext = name.split('.').pop()?.toLowerCase() || '';
      const isBinary = ['pdf', 'doc', 'docx', 'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'zip', 'gz', 'tar', 'xlsx', 'xls', 'parquet'].includes(ext);
      const isData = ['csv', 'tsv', 'json', 'txt', 'sql', 'dat', 'parquet', 'pdf', 'doc', 'docx', 'md'].includes(ext);

      reader.onload = (event) => {
        const content = event.target?.result || '';
        const existingIdx = newFiles.findIndex((x) => x.file_path === name);
        if (existingIdx >= 0) {
          newFiles[existingIdx] = { file_path: name, file_content: content, read_only: isData };
        } else {
          newFiles.push({ file_path: name, file_content: content, read_only: isData });
        }
        processed++;
        if (processed === uploadedFiles.length) {
          upd({ files: newFiles });
          setFile(name);
          toast(`Uploaded ${uploadedFiles.length} file(s) into paper set`, 'success');
        }
      };

      if (isBinary) {
        reader.readAsDataURL(f);
      } else {
        reader.readAsText(f);
      }
    });
    e.target.value = '';
  };
  const addTest = () => upd({ test_cases: [...draft.test_cases, { id: `t${Date.now().toString(36)}`, name: `Test ${draft.test_cases.length + 1}`, entry_file: draft.files[0]?.file_path || '', stdin: '', expected_output: '', match: 'exact', hidden: false, marks: 5 }] });

  const save = async () => {
    setBusy(true);
    try {
      await facultyApi.savePaper(slot.id, active, testsOnly ? { test_cases: draft.test_cases } : draft);
      toast(`${active.replace('_', ' ')} saved`, 'success');
      setDirty(false);
      if (onDirtyChange) onDirtyChange(false);
      onReload();
      if (onSaved) onSaved();
    } catch (e) { toast(e.message, 'error', 7000); } finally { setBusy(false); }
  };
  const dryRun = async () => {
    setBusy(true);
    try {
      if (dirty && !frozen) await facultyApi.savePaper(slot.id, active, testsOnly ? { test_cases: draft.test_cases } : draft);
      setDirty(false);
      if (onDirtyChange) onDirtyChange(false);
      setDry(await facultyApi.testPaper(slot.id, active, draft.files));
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };

  const cur = draft?.files?.find((f) => f.file_path === file);
  const totalMarks = (draft?.test_cases || []).reduce((s, t) => s + Number(t.marks || 0), 0);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 12 }}>
        <button className="f-btn sm" onClick={dryRun} disabled={busy || !draft?.test_cases?.length}><FlaskConical size={14} /> Dry-run tests on starter code</button>
        {!frozen && <button className="f-btn sm f-btn-primary" onClick={save} disabled={busy || !dirty}><Save size={14} /> {dirty ? 'Save set' : 'Saved'}</button>}
      </div>

      <div className="f-paper">
        <section className="f-card">
          <Field label="Title"><input value={draft.title} disabled={frozen || testsOnly} onChange={(e) => upd({ title: e.target.value })} /></Field>
          <Field label="Questions / instructions (shown to students of this set)"><textarea rows={9} value={draft.description} disabled={frozen || testsOnly} onChange={(e) => upd({ description: e.target.value })} /></Field>
        </section>

        <section className="f-card">
          <div className="f-card-head">
            <h3>Starter files & Datasets</h3>
            {!frozen && !testsOnly && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button className="f-btn sm" onClick={addFile}><FilePlus size={14} /> Add file</button>
                <label className="f-btn sm" style={{ cursor: 'pointer', margin: 0, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Upload size={14} /> Upload Dataset / PDF Document
                  <input type="file" multiple accept=".pdf,.doc,.docx,.csv,.tsv,.json,.txt,.sql,.dat,.png,.jpg,.jpeg,.zip" style={{ display: 'none' }} onChange={handleUploadResource} />
                </label>
              </div>
            )}
          </div>
          <div className="f-code-view" style={{ height: 380 }}>
            <div className="f-code-files">
              {draft.files.map((f) => (
                <button key={f.file_path} className={file === f.file_path ? 'on' : ''} onClick={() => setFile(f.file_path)}>
                  <span className="mono">{f.file_path}</span>
                  <small>{f.read_only ? 'read-only' : 'editable by student'}</small>
                </button>
              ))}
            </div>
            <div className="f-code-editor">
              {cur ? (
                <>
                  <div className="f-timeline">
                    <label className="f-check"><input type="checkbox" disabled={frozen || testsOnly} checked={!!cur.read_only} onChange={(e) => updFile(cur.file_path, { read_only: e.target.checked })} /> Read-only for students (data / header files)</label>
                    {!frozen && !testsOnly && <button className="f-icon-btn danger" onClick={() => removeFile(cur.file_path)}><Trash2 size={14} /></button>}
                  </div>
                  {cur.file_path.toLowerCase().endsWith('.pdf') ? (
                    <div style={{ padding: 24, textAlign: 'center', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                      <FileText size={44} color="#ef4444" style={{ marginBottom: 12 }} />
                      <h4 style={{ margin: '0 0 6px' }}>PDF Document: {cur.file_path}</h4>
                      <p className="f-muted" style={{ margin: '0 0 16px', fontSize: '0.85rem' }}>
                        Binary document stored securely. Students can view and reference this PDF in their interactive viewer during the exam.
                      </p>
                      {cur.file_content?.startsWith('data:application/pdf') && (
                        <iframe src={cur.file_content} style={{ width: '100%', height: 240, border: '1px solid #cbd5e1', borderRadius: 6 }} title="PDF Preview" />
                      )}
                    </div>
                  ) : (
                    <Editor height="100%"
                      theme="vs"
                      path={`paper/${slot.id}/${active}/${cur.file_path}`} language={lang(cur.file_path)} value={cur.file_content}
                      onChange={(v) => !(frozen || testsOnly) && updFile(cur.file_path, { file_content: v || '' })}
                      options={{ readOnly: frozen || testsOnly, minimap: { enabled: false }, fontSize: 13, automaticLayout: true, scrollBeyondLastLine: false }} />
                  )}
                </>
              ) : <Empty text="No starter file selected." />}
            </div>
          </div>
        </section>

        <section className="f-card">
          <div className="f-card-head"><h3>Auto-graded test cases <span className="f-muted">· {totalMarks} marks</span></h3>{!frozen && <button className="f-btn sm" onClick={addTest}><Plus size={14} /> Add test</button>}</div>
          <p className="f-muted" style={{ fontSize: '.8rem', marginBottom: 10 }}>Visible tests can be run by students; hidden tests are only evaluated by the server (after submission or with “Evaluate”).</p>
          {draft.test_cases.length === 0 ? <Empty text="No test cases — submissions will be graded manually." /> : draft.test_cases.map((t, i) => {
            const r = dry?.results?.find((x) => x.id === t.id);
            return (
              <div key={t.id} className={`f-test-edit ${r ? (r.passed ? 'pass' : 'fail') : ''}`}>
                <div className="f-grid4">
                  <Field label="Name"><input value={t.name} disabled={frozen} onChange={(e) => updTest(i, { name: e.target.value })} /></Field>
                  <Field label="Entry file"><select value={t.entry_file} disabled={frozen} onChange={(e) => updTest(i, { entry_file: e.target.value })}>{draft.files.map((f) => <option key={f.file_path}>{f.file_path}</option>)}</select></Field>
                  <Field label="Comparison"><select value={t.match} disabled={frozen} onChange={(e) => updTest(i, { match: e.target.value })}>{MATCH.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
                  <div className="f-inline" style={{ alignItems: 'flex-end', gap: 10 }}>
                    <Field label="Marks"><input type="number" min={0} value={t.marks} disabled={frozen} onChange={(e) => updTest(i, { marks: Number(e.target.value) })} style={{ width: 80 }} /></Field>
                    <label className="f-check"><input type="checkbox" checked={!!t.hidden} disabled={frozen} onChange={(e) => updTest(i, { hidden: e.target.checked })} /> Hidden</label>
                    {!frozen && <button className="f-icon-btn danger" onClick={() => upd({ test_cases: draft.test_cases.filter((_, j) => j !== i) })}><Trash2 size={14} /></button>}
                  </div>
                </div>
                <div className="f-grid2">
                  <Field label="Standard input"><textarea rows={3} className="mono" value={t.stdin} disabled={frozen} onChange={(e) => updTest(i, { stdin: e.target.value })} /></Field>
                  <Field label="Expected output"><textarea rows={3} className="mono" value={t.expected_output} disabled={frozen} onChange={(e) => updTest(i, { expected_output: e.target.value })} /></Field>
                </div>
                {r && <div className="f-dry">{r.passed ? <CheckCircle2 size={14} color="#059669" /> : <XCircle size={14} color="#dc2626" />} Starter code: {r.passed ? 'passes (consider whether the starter gives the answer away)' : 'fails (expected for a skeleton)'} · output: <code>{(r.actual_output || r.stderr || '').slice(0, 160)}</code></div>}
              </div>
            );
          })}
          {testsOnly && <button className="f-btn f-btn-primary" onClick={save} disabled={busy || !dirty} style={{ marginTop: 10 }}><Save size={14} /> Save test cases</button>}
        </section>
      </div>
      {confirmModal && (
        <FacultyConfirmModal {...confirmModal} onClose={() => setConfirmModal(null)} />
      )}
    </div>
  );
}

function MCQPaperSetEditor({ slot, active, initialSet, frozen, onSaved, onReload, onDirtyChange }) {
  const toast = useToast();
  const [draft, setDraft] = useState(() => ({
    title: initialSet?.title || `MCQ Paper — ${active.replace('_', ' ')}`,
    description: initialSet?.description || 'Objective multiple-choice question paper.',
    questions: (initialSet?.questions || []).map((q, idx) => ({
      id: q.id || `q${idx + 1}`,
      question: q.question || q.title || '',
      code_snippet: q.code_snippet || '',
      options: (q.options && q.options.length)
        ? q.options.map((o) => ({ id: o.id || 'A', text: o.text || '' }))
        : [
            { id: 'A', text: '' },
            { id: 'B', text: '' },
            { id: 'C', text: '' },
            { id: 'D', text: '' },
          ],
      correct_option: q.correct_option || 'A',
      points: Number(q.points || q.marks || 1),
      negative_points: Number(q.negative_points || 0),
    })),
  }));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null);

  const upd = (patch) => {
    setDraft((d) => ({ ...d, ...patch }));
    setDirty(true);
    if (onDirtyChange) onDirtyChange(true);
  };

  const updQ = (idx, patch) => {
    const nextQ = draft.questions.map((q, i) => (i === idx ? { ...q, ...patch } : q));
    upd({ questions: nextQ });
  };

  const updOpt = (qIdx, optIdx, text) => {
    const q = draft.questions[qIdx];
    const nextOpts = q.options.map((o, i) => (i === optIdx ? { ...o, text } : o));
    updQ(qIdx, { options: nextOpts });
  };

  const addQuestion = () => {
    const newQ = {
      id: `q${Date.now().toString(36)}`,
      question: '',
      code_snippet: '',
      options: [
        { id: 'A', text: '' },
        { id: 'B', text: '' },
        { id: 'C', text: '' },
        { id: 'D', text: '' },
      ],
      correct_option: 'A',
      points: 2,
      negative_points: 0.5,
    };
    upd({ questions: [...draft.questions, newQ] });
  };

  const removeQuestion = (idx) => {
    executeWithConfirm({
      title: 'Remove MCQ Question',
      message: `Are you sure you want to remove question #${idx + 1} from this MCQ paper?`,
      confirmText: 'Remove Question',
      storageKey: 'uai_skip_delete_mcq_question',
      setConfirmModal,
      onConfirm: () => {
        upd({ questions: draft.questions.filter((_, i) => i !== idx) });
      },
    });
  };

  const save = async () => {
    setBusy(true);
    try {
      await facultyApi.savePaper(slot.id, active, {
        title: draft.title,
        description: draft.description,
        files: [],
        test_cases: [],
        questions: draft.questions,
      });
      toast(`${active.replace('_', ' ')} MCQ paper saved`, 'success');
      setDirty(false);
      if (onDirtyChange) onDirtyChange(false);
      onReload();
      if (onSaved) onSaved();
    } catch (e) {
      toast(e.message, 'error', 7000);
    } finally {
      setBusy(false);
    }
  };

  const totalMarks = draft.questions.reduce((s, q) => s + Number(q.points || 0), 0);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ fontSize: '.9rem', color: 'var(--muted, #9ca3af)' }}>
          <b>{draft.questions.length}</b> Questions · <b>{totalMarks}</b> Total Marks
          {slot.negative_marking && <span style={{ marginLeft: 8, color: '#f59e0b' }}>(Negative marking enabled)</span>}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {!frozen && (
            <button className="f-btn sm" onClick={addQuestion} disabled={busy}>
              <Plus size={14} /> Add Question
            </button>
          )}
          {!frozen && (
            <button className="f-btn sm f-btn-primary" onClick={save} disabled={busy || !dirty}>
              <Save size={14} /> {dirty ? 'Save Questions' : 'Saved'}
            </button>
          )}
        </div>
      </div>

      <div className="f-paper" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <section className="f-card">
          <Field label="Paper Title">
            <input value={draft.title} disabled={frozen} onChange={(e) => upd({ title: e.target.value })} />
          </Field>
          <Field label="Instructions shown to candidates">
            <textarea rows={3} value={draft.description} disabled={frozen} onChange={(e) => upd({ description: e.target.value })} />
          </Field>
        </section>

        {draft.questions.map((q, qIdx) => (
          <section key={q.id || qIdx} className="f-card" style={{ borderLeft: '4px solid var(--primary, #3b82f6)' }}>
            <div className="f-card-head" style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="badge badge-launched" style={{ fontSize: '.8rem' }}>Question {qIdx + 1}</span>
                <span className="mono" style={{ color: 'var(--muted, #9ca3af)', fontSize: '.75rem' }}>ID: {q.id}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: '.8rem', color: 'var(--muted, #9ca3af)' }}>Points:</label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={q.points}
                    disabled={frozen}
                    style={{ width: 64, padding: '4px 6px', fontSize: '.85rem' }}
                    onChange={(e) => updQ(qIdx, { points: Number(e.target.value) })}
                  />
                </div>
                {!frozen && (
                  <button className="f-icon-btn danger" onClick={() => removeQuestion(qIdx)} title="Delete question">
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            </div>

            <Field label="Question Statement *">
              <textarea
                rows={3}
                required
                value={q.question}
                disabled={frozen}
                placeholder="Enter the question text here…"
                onChange={(e) => updQ(qIdx, { question: e.target.value })}
              />
            </Field>

            <Field label="Code snippet / context (optional)">
              <textarea
                rows={3}
                className="mono"
                value={q.code_snippet}
                disabled={frozen}
                placeholder="Optional code block to accompany question…"
                onChange={(e) => updQ(qIdx, { code_snippet: e.target.value })}
              />
            </Field>

            <div style={{ marginTop: 12 }}>
              <label style={{ fontSize: '.82rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                Answer Options & Correct Key:
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {q.options.map((opt, optIdx) => (
                  <div key={opt.id || optIdx} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: frozen ? 'default' : 'pointer' }}>
                      <input
                        type="radio"
                        name={`correct_${q.id || qIdx}`}
                        checked={q.correct_option === opt.id}
                        disabled={frozen}
                        onChange={() => updQ(qIdx, { correct_option: opt.id })}
                      />
                      <span className="mono" style={{ fontWeight: 700, minWidth: 20 }}>{opt.id}.</span>
                    </label>
                    <input
                      value={opt.text}
                      disabled={frozen}
                      placeholder={`Option ${opt.id} text…`}
                      style={{ flex: 1 }}
                      onChange={(e) => updOpt(qIdx, optIdx, e.target.value)}
                    />
                    {q.correct_option === opt.id && (
                      <span style={{ fontSize: '.75rem', color: '#10b981', fontWeight: 600 }}>✓ Correct</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        ))}

        {draft.questions.length === 0 && (
          <Empty text="No questions added yet. Click 'Add Question' above to create one." />
        )}
      </div>
      {confirmModal && (
        <FacultyConfirmModal {...confirmModal} onClose={() => setConfirmModal(null)} />
      )}
    </div>
  );
}

export default function PapersTab({ slot, editor, onSaved }) {
  const { data, reload } = useAsync(() => facultyApi.papers(slot.id), [slot.id]);
  const [active, setActive] = useState(slot.set_codes?.[0] || 'SET_A');
  const [isDirty, setIsDirty] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null);
  const frozen = slot.status === 'LAUNCHED' || !editor;
  const testsOnly = slot.status === 'COMPLETED' && editor;

  if (!data) return <div className="f-center-pad"><div className="spinner" /></div>;

  const currentSet = (data?.question_sets || []).find((q) => q.set_code === active) || (data?.question_sets || [])[0];

  const handleSelectSet = (s) => {
    if (s === active) return;
    if (isDirty) {
      setConfirmModal({
        title: 'Discard Unsaved Changes?',
        message: 'You have unsaved changes in this question set. Discard changes and switch sets?',
        confirmText: 'Discard Changes',
        confirmStyle: 'warning',
        onConfirm: () => {
          setIsDirty(false);
          setActive(s);
        },
      });
      return;
    }
    setActive(s);
  };

  return (
    <div>
      {!editor && <div className="f-info"><Lock size={15} /> Question papers and test cases are read-only for invigilators.</div>}
      {frozen && editor && slot.status === 'LAUNCHED' && <div className="f-info"><Lock size={15} /> The exam is LIVE — question papers are frozen to protect integrity.</div>}
      {testsOnly && <div className="f-info">Exam completed — only test cases can be edited (then use “Evaluate all” in Results).</div>}
      <div className="f-set-tabs">
        {(slot.set_codes || []).map((s) => <button key={s} className={active === s ? 'on' : ''} onClick={() => handleSelectSet(s)}><SetBadge set={s} /> {s.replace('_', ' ')}</button>)}
      </div>

      {!currentSet ? <Empty text="Set not found." /> : (
        slot.exam_type === 'MCQ' ? (
          <MCQPaperSetEditor
            key={`${slot.id}-${active}`}
            slot={slot}
            active={active}
            initialSet={currentSet}
            frozen={frozen}
            onSaved={onSaved}
            onReload={reload}
            onDirtyChange={setIsDirty}
          />
        ) : (
          <PaperSetEditor
            key={`${slot.id}-${active}`}
            slot={slot}
            active={active}
            initialSet={currentSet}
            frozen={frozen}
            testsOnly={testsOnly}
            onSaved={onSaved}
            onReload={reload}
            onDirtyChange={setIsDirty}
          />
        )
      )}
      {confirmModal && (
        <FacultyConfirmModal {...confirmModal} onClose={() => setConfirmModal(null)} />
      )}
    </div>
  );
}

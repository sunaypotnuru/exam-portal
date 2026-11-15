import React, { useMemo, useState } from 'react';
import { Plus, Search, CalendarClock, Users, AlertTriangle, CheckCircle2, Radio, UserCheck, Clock, MapPin } from 'lucide-react';
import { StatusBadge, Empty } from '../common';
import { useAsync, fmtDateTime, useDebounced } from '../facultyUtils';
import SlotFormModal from '../SlotFormModal';
import { facultyApi } from '../../../services/api';
import { useLiveEvent } from '../../../hooks/useFacultySocket';

const FILTERS = [['ALL', 'All slots'], ['LAUNCHED', 'Live'], ['DRAFT', 'Draft'], ['COMPLETED', 'Completed']];

export default function SlotsPage({ go, user }) {
  const { data, loading, error, reload } = useAsync(() => facultyApi.slots(), [], { interval: 20000 });
  const [filter, setFilter] = useState('ALL');
  const [q, setQ] = useState('');
  const [year, setYear] = useState('ALL');
  const [creating, setCreating] = useState(false);
  const refresh = useDebounced(reload, 1200);
  useLiveEvent((m) => { if (['slot_changed', 'candidate_changed', 'submission', 'telemetry'].includes(m.event)) refresh(); });

  const slots = data?.slots;
  const years = useMemo(() => Array.from(new Set((slots || []).map((s) => s.target_year).filter(Boolean))).sort(), [slots]);
  const slotList = slots || [];
  const shown = slotList.filter((s) => (filter === 'ALL' || s.status === filter) && (year === 'ALL' || s.target_year === year) && (!q || `${s.exam_lab_id} ${s.exam_title} ${s.subject_name} ${s.subject_code} ${s.faculty_in_charge} ${s.room}`.toLowerCase().includes(q.toLowerCase())));
  const counts = Object.fromEntries(FILTERS.map(([k]) => [k, k === 'ALL' ? slotList.length : slotList.filter((s) => s.status === k).length]));

  return (
    <div className="f-page">
      <div className="f-page-head">
        <div>
          <h1>{user?.role === 'INVIGILATOR' ? 'My Exam Duties' : 'Exam Slots'}</h1>
          <p>{user?.role === 'INVIGILATOR' ? 'All laboratory examinations assigned to you. Open a slot to monitor candidates live.' : 'All laboratory examinations with their subject and faculty in charge. Open a slot to monitor it live.'}</p>
        </div>
        {user?.role !== 'INVIGILATOR' && <button className="f-btn f-btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> Create exam slot</button>}
      </div>

      <div className="f-toolbar">
        <div className="f-segment">
          {FILTERS.map(([k, l]) => <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l} <i>{counts[k]}</i></button>)}
        </div>
        <div className="f-toolbar-right">
          <select value={year} onChange={(e) => setYear(e.target.value)}><option value="ALL">All years</option>{years.map((y) => <option key={y}>{y}</option>)}</select>
          <div className="f-search"><Search size={15} /><input placeholder="Search subject, faculty, lab ID…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
      </div>

      {error && <div className="f-alert">{error}</div>}
      {loading && !data ? <div className="f-center-pad"><div className="spinner" /></div> : shown.length === 0 ? (
        <Empty icon={CalendarClock} text={slotList.length ? 'No slots match the filters.' : 'No exam slots yet. Create the first one.'}>
          {!slotList.length && user?.role !== 'INVIGILATOR' && <button className="f-btn f-btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> Create exam slot</button>}
        </Empty>
      ) : (
        <div className="f-slot-grid">
          {shown.map((s) => {
            const total = Number(s.total_candidates || 0);
            const submitted = Number(s.submitted_candidates || 0);
            const pct = total ? Math.round((submitted / total) * 100) : 0;
            return (
              <button key={s.id} className={`f-slot-card status-${s.status.toLowerCase()}`} onClick={() => go('slots', s.id, s.status === 'DRAFT' ? 'papers' : 'monitor')}>
                <div className="f-slot-top">
                  <span className="f-slot-code">{s.subject_code || 'SUBJECT'}</span>
                  <StatusBadge status={s.status} />
                  {s.status === 'LAUNCHED' && <span className="f-live-dot"><Radio size={12} /> LIVE</span>}
                </div>
                <div className="f-slot-subject">{s.subject_name || 'Subject not set'}</div>
                <div className="f-slot-title">{s.exam_title}</div>
                <div className="f-slot-meta">
                  <span className="mono">{s.exam_lab_id}</span>
                </div>
                <div className="f-slot-faculty"><UserCheck size={14} /> <span>In charge:</span> <b>{s.faculty_in_charge || '—'}</b></div>
                <div className="f-slot-facts">
                  <span><Users size={13} /> {total} enrolled</span>
                  <span><Clock size={13} /> {s.duration_mins} min</span>
                  {s.target_year && <span>{s.target_year}</span>}
                  {s.room && <span><MapPin size={13} /> {s.room}</span>}
                </div>
                <div className="f-slot-progress"><i style={{ width: `${pct}%` }} /></div>
                <div className="f-slot-foot">
                  <span><CheckCircle2 size={13} color="#059669" /> {submitted}/{total} submitted</span>
                  {s.status === 'LAUNCHED' && <span><Radio size={13} color="#2563eb" /> {s.active_candidates} writing</span>}
                  <span className={Number(s.total_violations) ? 'warn' : ''}><AlertTriangle size={13} /> {s.total_violations} anomalies</span>
                </div>
                <div className="f-slot-date">{s.status === 'LAUNCHED' ? `Launched ${fmtDateTime(s.launched_at)}` : s.status === 'COMPLETED' ? `Completed ${fmtDateTime(s.completed_at)}` : `Created ${fmtDateTime(s.created_at)}`}</div>
              </button>
            );
          })}
        </div>
      )}
      {creating && <SlotFormModal user={user} onClose={() => setCreating(false)} onSaved={(slot) => { setCreating(false); reload(); go('slots', slot.id, 'papers'); }} />}
    </div>
  );
}

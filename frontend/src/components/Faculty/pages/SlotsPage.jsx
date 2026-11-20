import React, { useMemo, useState } from 'react';
import {
  Plus, Search, CalendarClock, Users, AlertTriangle, CheckCircle2,
  Radio, UserCheck, Clock, MapPin, Copy, Trash2, ArrowRight,
} from 'lucide-react';
import { StatusBadge, Empty } from '../common';
import { useAsync, fmtDateTime, useDebounced, useToast } from '../facultyUtils';
import SlotFormModal from '../SlotFormModal';
import DeleteSlotModal from '../DeleteSlotModal';
import { facultyApi } from '../../../services/api';
import { useLiveEvent } from '../../../hooks/useFacultySocket';

const FILTERS = [['ALL', 'All slots'], ['LAUNCHED', 'Live'], ['DRAFT', 'Draft'], ['COMPLETED', 'Completed']];

export default function SlotsPage({ go, user }) {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => facultyApi.slots(), [], { interval: 20000 });
  const [filter, setFilter] = useState('ALL');
  const [q, setQ] = useState('');
  const [year, setYear] = useState('ALL');
  const [creating, setCreating] = useState(false);
  const [deletingSlot, setDeletingSlot] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const refresh = useDebounced(reload, 1200);
  useLiveEvent((m) => { if (['slot_changed', 'candidate_changed', 'submission', 'telemetry'].includes(m.event)) refresh(); });

  const isInvigilator = user?.role === 'INVIGILATOR';
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const userEmail = (user?.email || '').toLowerCase();

  const slots = data?.slots;
  const rawList = slots || [];
  const slotList = isInvigilator
    ? rawList.filter((s) => (s.assigned_invigilators || []).map((x) => String(x).trim().toLowerCase()).includes(userEmail))
    : rawList;

  const years = useMemo(() => Array.from(new Set(slotList.map((s) => s.target_year).filter(Boolean))).sort(), [slotList]);
  const shown = slotList.filter((s) => (filter === 'ALL' || s.status === filter) && (year === 'ALL' || s.target_year === year) && (!q || `${s.exam_lab_id} ${s.exam_title} ${s.subject_name} ${s.subject_code} ${s.faculty_in_charge} ${s.room}`.toLowerCase().includes(q.toLowerCase())));
  const counts = Object.fromEntries(FILTERS.map(([k]) => [k, k === 'ALL' ? slotList.length : slotList.filter((s) => s.status === k).length]));

  const handleCloneSlot = async (e, s) => {
    e.stopPropagation();
    try {
      const clonedTitle = `${s.exam_title || s.subject_name} (Copy)`;
      const newLabId = `${s.exam_lab_id || 'LAB'}_COPY_${Date.now().toString().slice(-4)}`;
      const payload = {
        subject_id: s.subject_id,
        exam_lab_id: newLabId,
        exam_title: clonedTitle,
        duration_mins: s.duration_mins,
        late_entry_mins: s.late_entry_mins,
        target_year: s.target_year,
        room: s.room,
        allowed_languages: s.allowed_languages || [],
        require_agent: s.require_agent,
        allow_code_completion: s.allow_code_completion,
        allow_file_create: s.allow_file_create,
        assigned_invigilators: s.assigned_invigilators || [],
        num_sets: s.num_sets || 1,
        set_codes: s.set_codes || ['SET_A'],
      };
      const res = await facultyApi.createSlot(payload);
      toast(`Slot cloned as "${newLabId}"`, 'success');
      reload();
      if (res?.slot?.id) {
        go('slots', res.slot.id, 'papers');
      }
    } catch (err) {
      toast(`Clone failed: ${err.message}`, 'error');
    }
  };

  const handleDeleteSlot = async (slotToDelete) => {
    const target = (slotToDelete && slotToDelete.id) ? slotToDelete : deletingSlot;
    if (!target?.id) return;
    setDeleteBusy(true);
    try {
      await facultyApi.deleteSlot(target.id);
      toast('Exam slot deleted successfully', 'success');
      setDeletingSlot(null);
      reload();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="f-page">
      <div className="f-page-head">
        <div>
          <h1>{isInvigilator ? 'My Exam Duties' : isSuperAdmin ? 'All Exam Slots (System Overview)' : 'My Exam Slots'}</h1>
          <p>
            {isInvigilator
              ? 'All laboratory examinations assigned to you for proctoring. Open a slot to monitor candidates live.'
              : isSuperAdmin
              ? 'Full institutional overview of all laboratory examination slots across all departments.'
              : 'All laboratory examinations under your supervision. Manage question sets, enroll candidates, and monitor live.'}
          </p>
        </div>
        {!isInvigilator && <button className="f-btn f-btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> Create exam slot</button>}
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
        <Empty icon={CalendarClock} text={slotList.length ? 'No slots match the filters.' : isInvigilator ? 'No exam duties assigned to you yet.' : 'No exam slots yet. Create the first one.'}>
          {!slotList.length && !isInvigilator && <button className="f-btn f-btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> Create exam slot</button>}
        </Empty>
      ) : (
        <div className="f-slot-grid">
          {shown.map((s) => {
            const total = Number(s.total_candidates || 0);
            const submitted = Number(s.submitted_candidates || 0);
            const pct = total ? Math.round((submitted / total) * 100) : 0;
            return (
              <div
                key={s.id}
                className={`f-slot-card status-${s.status.toLowerCase()}`}
                onClick={() => go('slots', s.id, (!isInvigilator && s.status === 'DRAFT') ? 'papers' : 'monitor')}
                style={{ cursor: 'pointer' }}
              >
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

                {/* Card Action Row */}
                <div style={{ display: 'flex', gap: '8px', marginTop: '12px', borderTop: '1px solid var(--f-border)', paddingTop: '10px' }} onClick={(e) => e.stopPropagation()}>
                  <button
                    className="f-btn sm f-btn-primary"
                    style={{ flex: 1 }}
                    onClick={() => go('slots', s.id, (!isInvigilator && s.status === 'DRAFT') ? 'papers' : 'monitor')}
                  >
                    Enter Slot <ArrowRight size={13} />
                  </button>
                  {!isInvigilator && (
                    <button
                      className="f-btn sm"
                      title="Clone this slot configuration"
                      onClick={(e) => handleCloneSlot(e, s)}
                    >
                      <Copy size={13} /> Clone
                    </button>
                  )}
                  {!isInvigilator && s.status !== 'LAUNCHED' && (
                    <button
                      className="f-btn sm f-btn-ghost-danger"
                      title="Delete Slot"
                      onClick={(e) => { e.stopPropagation(); setDeletingSlot(s); }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {creating && <SlotFormModal user={user} onClose={() => setCreating(false)} onSaved={(slot, enrolled) => { setCreating(false); reload(); go('slots', slot.id, enrolled ? 'candidates' : 'papers'); }} />}
      {deletingSlot && (
        <DeleteSlotModal
          slot={deletingSlot}
          busy={deleteBusy}
          onClose={() => setDeletingSlot(null)}
          onConfirmDelete={handleDeleteSlot}
        />
      )}
    </div>
  );
}

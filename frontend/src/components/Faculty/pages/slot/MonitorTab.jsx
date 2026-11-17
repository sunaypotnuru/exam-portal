import React, { useEffect, useMemo, useState } from 'react';
import { Search, Megaphone, TimerReset, Lock, Unlock, ShieldCheck, ShieldOff, Wifi, WifiOff, AlertTriangle, Users, Radio, CheckCircle2, UserX } from 'lucide-react';
import { CandidateStatus, SetBadge, Stat, Empty, Modal } from '../../common';
import { useAsync, useToast, fmtClock, timeAgo, useDebounced } from '../../facultyUtils';
import CandidateDrawer from '../../CandidateDrawer';
import { facultyApi } from '../../../../services/api';
import { useLiveEvent } from '../../../../hooks/useFacultySocket';

const risk = (c) => (c.is_locked ? 1000 : 0) + (c.critical_violations || 0) * 50 + (c.violation_points || 0) * 5 + (c.status === 'ACTIVE' && !c.online ? 100 : 0);

export default function MonitorTab({ slot, focusRoll, go, editor, user }) {
  const toast = useToast();
  const { data, reload, loading } = useAsync(() => facultyApi.candidates(slot.id), [slot.id], { interval: 10000 });
  const [fetchedAt, setFetchedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('ALL');
  const [set, setSet] = useState('ALL');
  const [sort, setSort] = useState('risk');
  const [open, setOpen] = useState(null);
  const activeRoll = open ?? focusRoll ?? null;
  const [broadcast, setBroadcast] = useState(false);
  const [msg, setMsg] = useState('');
  const [extendAll, setExtendAll] = useState(false);
  const [mins, setMins] = useState(10);
  const [flash, setFlash] = useState({});
  const [deltas, setDeltas] = useState({});

  const refresh = useDebounced(async () => {
    await reload();
    setDeltas({});
    setFetchedAt(Date.now());
  }, 1200);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useLiveEvent((m) => {
    if (m.slot_id !== slot.id) return;

    if (m.event === 'presence' && m.roll_number) {
      setDeltas((prev) => ({
        ...prev,
        [m.roll_number]: {
          ...(prev[m.roll_number] || {}),
          online: m.online !== undefined ? m.online : prev[m.roll_number]?.online,
          agent_online: m.agent_online !== undefined ? m.agent_online : prev[m.roll_number]?.agent_online,
          last_activity_secs: m.online ? 0 : prev[m.roll_number]?.last_activity_secs,
        },
      }));
    } else if (m.event === 'telemetry' && m.telemetry) {
      const r = m.telemetry.roll_number;
      if (m.telemetry.points > 0) {
        setFlash((f) => ({ ...f, [r]: Date.now() }));
      }
      const pts = Number(m.telemetry.points || 0);
      const isCrit = m.telemetry.severity === 'CRITICAL';
      setDeltas((prev) => {
        const cur = prev[r] || {};
        return {
          ...prev,
          [r]: {
            ...cur,
            violation_points: (cur.violation_points !== undefined ? cur.violation_points : 0) + pts,
            critical_violations: (cur.critical_violations !== undefined ? cur.critical_violations : 0) + (isCrit ? 1 : 0),
            total_violations: (cur.total_violations !== undefined ? cur.total_violations : 0) + 1,
            is_locked: m.telemetry.locked !== undefined ? m.telemetry.locked : cur.is_locked,
            last_event_at: m.telemetry.timestamp || new Date().toISOString(),
          },
        };
      });
    } else if (m.event === 'draft_saved' && m.roll_number) {
      setDeltas((prev) => ({
        ...prev,
        [m.roll_number]: {
          ...(prev[m.roll_number] || {}),
          last_activity_secs: 0,
          total_draft_files: m.files?.length || prev[m.roll_number]?.total_draft_files,
        },
      }));
    } else if (m.event === 'submission' && m.roll_number) {
      setDeltas((prev) => ({
        ...prev,
        [m.roll_number]: {
          ...(prev[m.roll_number] || {}),
          status: 'SUBMITTED',
          has_submitted: true,
          submit_mode: m.mode || 'MANUAL',
          submission_time: new Date().toISOString(),
        },
      }));
    } else if (m.event === 'submission_removed' && m.roll_number) {
      setDeltas((prev) => ({
        ...prev,
        [m.roll_number]: {
          ...(prev[m.roll_number] || {}),
          status: 'ACTIVE',
          has_submitted: false,
          submission_time: null,
        },
      }));
    } else if (m.event === 'candidate_changed' && m.roll_number) {
      setDeltas((prev) => ({
        ...prev,
        [m.roll_number]: {
          ...(prev[m.roll_number] || {}),
          ...(m.status ? { status: m.status } : {}),
          ...(m.is_locked !== undefined ? { is_locked: m.is_locked } : {}),
          ...(m.is_paused !== undefined ? { is_paused: m.is_paused } : {}),
        },
      }));
    }

    if (['telemetry', 'presence', 'candidate_changed', 'submission', 'submission_removed', 'evaluation', 'draft_saved'].includes(m.event)) {
      refresh();
    }
  }, [slot.id]);

  const cands = useMemo(() => {
    const serverList = data?.candidates || [];
    if (!Object.keys(deltas).length) return serverList;
    return serverList.map((c) => {
      const d = deltas[c.roll_number];
      return d ? { ...c, ...d } : c;
    });
  }, [data?.candidates, deltas]);
  const elapsed = (now - fetchedAt) / 1000;
  const list = useMemo(() => {
    const f = cands.filter((c) => {
      if (set !== 'ALL' && c.assigned_set !== set) return false;
      if (status === 'ONLINE' && !c.online) return false;
      if (status === 'OFFLINE' && !(c.status === 'ACTIVE' && !c.online)) return false;
      if (status === 'LOCKED' && !c.is_locked) return false;
      if (status === 'FLAGGED' && !(c.violation_points > 0)) return false;
      if (['REGISTERED', 'ACTIVE', 'SUBMITTED'].includes(status) && c.status !== status) return false;
      return !q || `${c.roll_number} ${c.full_name}`.toLowerCase().includes(q.toLowerCase());
    });
    return f.sort((a, b) => (sort === 'risk' ? risk(b) - risk(a) || a.roll_number.localeCompare(b.roll_number) : sort === 'time' ? (a.timing?.remaining_seconds ?? 1e9) - (b.timing?.remaining_seconds ?? 1e9) : a.roll_number.localeCompare(b.roll_number)));
  }, [cands, q, status, set, sort]);

  const counts = {
    total: cands.length, writing: cands.filter((c) => c.status === 'ACTIVE').length, online: cands.filter((c) => c.online).length,
    offline: cands.filter((c) => c.status === 'ACTIVE' && !c.online).length, submitted: cands.filter((c) => c.status === 'SUBMITTED').length,
    locked: cands.filter((c) => c.is_locked).length, absent: cands.filter((c) => c.status === 'REGISTERED').length,
  };

  const quick = async (c, action, body) => {
    try { await facultyApi.cand(slot.id, c.roll_number, action, body); toast(`${c.roll_number}: ${action} done`, 'success'); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  const sendBroadcast = async () => {
    try { await facultyApi.broadcast(slot.id, msg); toast('Message sent to all candidates.', 'success'); setBroadcast(false); setMsg(''); } catch (e) { toast(e.message, 'error'); }
  };
  const doExtendAll = async () => {
    try { const r = await facultyApi.extendAll(slot.id, Number(mins)); toast(`Time changed by ${mins} min for ${r.updated} candidate(s).`, 'success'); setExtendAll(false); reload(); } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <div>
      <div className="f-stats compact">
        <Stat icon={Users} label="Enrolled" value={counts.total} tone="slate" />
        <Stat icon={Radio} label="Writing" value={counts.writing} tone="blue" />
        <Stat icon={Wifi} label="Online now" value={counts.online} tone="green" />
        <Stat icon={WifiOff} label="Disconnected" value={counts.offline} tone="red" />
        <Stat icon={CheckCircle2} label="Submitted" value={counts.submitted} tone="violet" />
        <Stat icon={Lock} label="Locked" value={counts.locked} tone="amber" />
        <Stat icon={UserX} label="Not started" value={counts.absent} tone="slate" />
      </div>

      <div className="f-toolbar">
        <div className="f-toolbar-left">
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="ALL">All candidates</option><option value="ACTIVE">Writing</option><option value="ONLINE">Online</option><option value="OFFLINE">Disconnected</option>
            <option value="FLAGGED">With violations</option><option value="LOCKED">Locked</option><option value="REGISTERED">Not started</option><option value="SUBMITTED">Submitted</option>
          </select>
          <select value={set} onChange={(e) => setSet(e.target.value)}><option value="ALL">All sets</option>{(slot.set_codes || []).map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select>
          <select value={sort} onChange={(e) => setSort(e.target.value)}><option value="risk">Sort: highest risk</option><option value="roll">Sort: roll number</option><option value="time">Sort: least time left</option></select>
        </div>
        <div className="f-toolbar-right">
          {slot.status === 'LAUNCHED' && <>
            <button className="f-btn sm" onClick={() => setBroadcast(true)}><Megaphone size={14} /> Message all</button>
            <button className="f-btn sm" onClick={() => setExtendAll(true)}><TimerReset size={14} /> Time for all</button>
          </>}
          <div className="f-search"><Search size={15} /><input placeholder="Roll or name…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
      </div>

      {loading && !data ? <div className="f-center-pad"><div className="spinner" /></div> : list.length === 0 ? <Empty text="No candidates match." /> : (
        <div className="f-cand-grid">
          {list.map((c) => {
            const remaining = c.timing?.started ? Math.max(0, (c.timing.remaining_seconds || 0) - (c.is_paused ? 0 : elapsed)) : null;
            const hot = flash[c.roll_number] && now - flash[c.roll_number] < 4000;
            const offline = c.status === 'ACTIVE' && !c.online;
            return (
              <div key={c.roll_number} className={`f-cand ${c.is_locked ? 'locked' : ''} ${offline ? 'offline' : ''} ${hot ? 'flash' : ''} ${c.status === 'SUBMITTED' ? 'done' : ''}`} onClick={() => setOpen(c.roll_number)}>
                <div className="f-cand-top">
                  <span className={`dot ${c.online ? 'dot-on' : c.status === 'ACTIVE' ? 'dot-off' : 'dot-idle'}`} title={c.online ? 'Browser connected' : 'Browser not connected'} />
                  <b className="mono">{c.roll_number}</b>
                  <SetBadge set={c.assigned_set} />
                  <span title={c.agent_online ? 'Security agent online' : 'Agent offline'} className={`f-agent ${c.agent_online ? 'on' : slot.require_agent && c.status === 'ACTIVE' ? 'bad' : ''}`}>{c.agent_online ? <ShieldCheck size={14} /> : <ShieldOff size={14} />}</span>
                </div>
                <div className="f-cand-name">{c.full_name}</div>
                <div className="f-cand-mid">
                  <CandidateStatus c={c} />
                  {remaining != null && c.status === 'ACTIVE' && <span className={`f-cand-time ${remaining < 600 ? 'low' : ''}`}>{fmtClock(remaining)}</span>}
                  {c.status === 'SUBMITTED' && c.score != null && <span className="f-cand-time">{c.score}/{c.max_score}</span>}
                </div>
                <div className="f-cand-foot">
                  <span className={c.violation_points > 0 ? (c.critical_violations > 0 ? 'crit' : 'warn') : ''}><AlertTriangle size={12} /> {c.violation_points || 0} pts · {c.total_violations || 0} ev</span>
                  <span>{c.last_seen_at ? timeAgo(c.last_seen_at) : '—'}</span>
                </div>
                {slot.status === 'LAUNCHED' && c.status === 'ACTIVE' && (
                  <div className="f-cand-actions" onClick={(e) => e.stopPropagation()}>
                    {c.is_locked
                      ? <button className="f-icon-btn" title="Unlock" onClick={() => quick(c, 'unlock')}><Unlock size={14} /></button>
                      : <button className="f-icon-btn danger" title="Lock" onClick={() => quick(c, 'lock', { reason: 'Locked by invigilator' })}><Lock size={14} /></button>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {activeRoll && <CandidateDrawer slot={slot} roll={activeRoll} onClose={() => { setOpen(null); if (focusRoll) go('slots', slot.id, 'monitor'); }} onChanged={reload} editor={editor} user={user} />}
      {broadcast && (
        <Modal title="Message every candidate" subtitle="Appears instantly on all screens in this exam and is read aloud." onClose={() => setBroadcast(false)} width={520}
          footer={<><button className="f-btn" onClick={() => setBroadcast(false)}>Cancel</button><button className="f-btn f-btn-primary" disabled={!msg.trim()} onClick={sendBroadcast}><Megaphone size={14} /> Send</button></>}>
          <textarea className="f-textarea" rows={4} autoFocus value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="e.g. Q2: assume the input array is non-empty." />
        </Modal>
      )}
      {extendAll && (
        <Modal title="Change time for all candidates" subtitle="Applies to every candidate who has not submitted. Use a negative number to reduce." onClose={() => setExtendAll(false)} width={460}
          footer={<><button className="f-btn" onClick={() => setExtendAll(false)}>Cancel</button><button className="f-btn f-btn-primary" onClick={doExtendAll}>Apply</button></>}>
          <div className="f-inline"><input type="number" className="f-input" value={mins} onChange={(e) => setMins(e.target.value)} style={{ width: 120 }} /> minutes</div>
        </Modal>
      )}
    </div>
  );
}

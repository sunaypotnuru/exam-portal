import React, { useEffect, useMemo, useState } from 'react';
import AnomalyTable from '../AnomalyTable';
import { useAsync, useToast } from '../facultyUtils';
import { facultyApi } from '../../../services/api';
import { useLiveEvent } from '../../../hooks/useFacultySocket';

/** Global real-time anomaly radar across every exam slot. */
export default function AnomaliesPage({ go }) {
  const toast = useToast();
  const { data, error, loading } = useAsync(() => facultyApi.telemetry({ limit: 1500 }), []);
  const { data: slotsData } = useAsync(() => facultyApi.slots(), []);
  const [liveEvents, setLiveEvents] = useState([]);

  useEffect(() => {
    try {
      localStorage.setItem('uai_last_seen_anomalies', String(Date.now()));
    } catch {
      /* ignore */
    }
  }, []);

  const slotMap = useMemo(() => Object.fromEntries((slotsData?.slots || []).map((s) => [s.id, s])), [slotsData]);

  useLiveEvent((m) => {
    if (m.event === 'telemetry' && m.telemetry) {
      const s = slotMap[m.telemetry.slot_id] || {};
      setLiveEvents((r) => [{ ...m.telemetry, exam_lab_id: s.exam_lab_id, subject_name: s.subject_name }, ...r].slice(0, 1500));
    }
  }, [slotMap]);

  const rows = useMemo(() => {
    const initial = data?.telemetry || [];
    if (!liveEvents.length) return initial;
    const seen = new Set();
    return [...liveEvents, ...initial].filter((t) => {
      const id = t.id || `${t.timestamp}-${t.roll_number}-${t.event_type}`;
      return seen.has(id) ? false : seen.add(id);
    });
  }, [data, liveEvents]);

  const lock = async (t) => {
    const s = slotMap[t.slot_id];
    if (s && s.status !== 'LAUNCHED') {
      toast('Cannot lock candidate: slot is not currently LIVE.', 'warn');
      return;
    }
    const reason = window.prompt(`Lock ${t.roll_number}? Reason (shown to the student):`, `Locked for ${t.details?.label || t.event_type}`);
    if (reason === null) return;
    try { await facultyApi.cand(t.slot_id, t.roll_number, 'lock', { reason }); toast(`${t.roll_number} locked.`, 'success'); } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <div className="f-page">
      <div className="f-page-head"><div><h1>Live Anomaly Radar</h1><p>Every security event from all exam slots, streamed in real time from browsers, OS agents and the server.</p></div></div>
      {error && <div className="f-alert">{error}</div>}
      <section className="f-card">
        {loading && !data ? <div className="f-center-pad"><div className="spinner" /></div> : (
          <AnomalyTable rows={rows} showSlot onLock={lock} onView={(t) => go('slots', t.slot_id, 'monitor', t.roll_number)} />
        )}
      </section>
    </div>
  );
}

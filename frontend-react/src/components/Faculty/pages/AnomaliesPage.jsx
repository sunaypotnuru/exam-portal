import React, { useEffect, useState } from 'react';
import AnomalyTable from '../AnomalyTable';
import { useAsync, useToast } from '../common';
import { facultyApi } from '../../../services/api';
import { useLiveEvent } from '../../../hooks/useFacultySocket';

/** Global real-time anomaly radar across every exam slot. */
export default function AnomaliesPage({ go }) {
  const toast = useToast();
  const { data, error, loading } = useAsync(() => facultyApi.telemetry({ limit: 1500 }), []);
  const { data: slotsData } = useAsync(() => facultyApi.slots(), []);
  const [rows, setRows] = useState([]);
  useEffect(() => { if (data) setRows(data.telemetry || []); }, [data]);
  const slotMap = Object.fromEntries((slotsData?.slots || []).map((s) => [s.id, s]));
  useLiveEvent((m) => {
    if (m.event === 'telemetry' && m.telemetry) {
      const s = slotMap[m.telemetry.slot_id] || {};
      setRows((r) => [{ ...m.telemetry, exam_lab_id: s.exam_lab_id, subject_name: s.subject_name }, ...r].slice(0, 3000));
    }
  }, [slotsData]);

  const lock = async (t) => {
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

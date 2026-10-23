import React, { useEffect, useState } from 'react';
import AnomalyTable from '../../AnomalyTable';
import { useAsync, useToast } from '../../common';
import { facultyApi } from '../../../../services/api';
import { useLiveEvent } from '../../../../hooks/useFacultySocket';

export default function SlotAnomaliesTab({ slot, go }) {
  const toast = useToast();
  const { data } = useAsync(() => facultyApi.slotTelemetry(slot.id, { limit: 3000 }), [slot.id]);
  const [rows, setRows] = useState([]);
  useEffect(() => { if (data) setRows(data.telemetry || []); }, [data]);
  useLiveEvent((m) => { if (m.event === 'telemetry' && m.slot_id === slot.id && m.telemetry) setRows((r) => [m.telemetry, ...r]); }, [slot.id]);
  const lock = async (t) => {
    const reason = window.prompt(`Lock ${t.roll_number}? Reason shown to the student:`, `Locked for ${t.details?.label || t.event_type}`);
    if (reason === null) return;
    try { await facultyApi.cand(slot.id, t.roll_number, 'lock', { reason }); toast(`${t.roll_number} locked`, 'success'); } catch (e) { toast(e.message, 'error'); }
  };
  if (!data) return <div className="f-center-pad"><div className="spinner" /></div>;
  return <section className="f-card"><AnomalyTable rows={rows} onLock={slot.status === 'LAUNCHED' ? lock : null} onView={(t) => go('slots', slot.id, 'monitor', t.roll_number)} /></section>;
}

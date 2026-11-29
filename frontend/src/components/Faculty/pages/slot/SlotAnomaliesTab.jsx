import React, { useMemo, useState } from 'react';
import AnomalyTable from '../../AnomalyTable';
import { useAsync, useToast } from '../../facultyUtils';
import { facultyApi } from '../../../../services/api';
import { useLiveEvent } from '../../../../hooks/useFacultySocket';

export default function SlotAnomaliesTab({ slot, go }) {
  const toast = useToast();
  const { data } = useAsync(() => facultyApi.slotTelemetry(slot.id, { limit: 3000 }), [slot.id]);
  const [liveEvents, setLiveEvents] = useState([]);

  useLiveEvent((m) => {
    if (m.event === 'telemetry' && m.slot_id === slot.id && m.telemetry) {
      setLiveEvents((r) => [{ ...m.telemetry, _slot_id: m.slot_id }, ...r]);
    }
  }, [slot.id]);

  const rows = useMemo(() => {
    const initial = data?.telemetry || [];
    const scopedLive = liveEvents.filter((e) => (e._slot_id || e.slot_id) === slot.id);
    if (!scopedLive.length) return initial;
    const seen = new Set();
    return [...scopedLive, ...initial].filter((t) => {
      const id = t.id || `${t.timestamp}-${t.roll_number}-${t.event_type}`;
      return seen.has(id) ? false : seen.add(id);
    });
  }, [data, liveEvents, slot.id]);

  const lock = async (t) => {
    const reason = window.prompt(`Lock ${t.roll_number}? Reason shown to the student:`, `Locked for ${t.details?.label || t.event_type}`);
    if (reason === null) return;
    try { await facultyApi.cand(slot.id, t.roll_number, 'lock', { reason }); toast(`${t.roll_number} locked`, 'success'); } catch (e) { toast(e.message, 'error'); }
  };
  if (!data) return <div className="f-center-pad"><div className="spinner" /></div>;
  return <section className="f-card"><AnomalyTable rows={rows} onLock={slot.status === 'LAUNCHED' ? lock : null} onView={(t) => go('slots', slot.id, 'monitor', t.roll_number)} /></section>;
}

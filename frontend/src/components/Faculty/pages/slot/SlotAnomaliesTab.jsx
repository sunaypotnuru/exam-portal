import React, { useMemo, useState } from 'react';
import AnomalyTable from '../../AnomalyTable';
import { Modal } from '../../common';
import { useAsync, useToast } from '../../facultyUtils';
import { facultyApi } from '../../../../services/api';
import { useLiveEvent } from '../../../../hooks/useFacultySocket';

export default function SlotAnomaliesTab({ slot, go }) {
  const toast = useToast();
  const { data } = useAsync(() => facultyApi.slotTelemetry(slot.id, { limit: 3000 }), [slot.id]);
  const [liveEvents, setLiveEvents] = useState([]);
  const [lockTarget, setLockTarget] = useState(null);
  const [lockReason, setLockReason] = useState('');
  const [locking, setLocking] = useState(false);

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

  const lock = (t) => {
    setLockReason(`Locked for ${t.details?.label || t.event_type}`);
    setLockTarget(t);
  };
  const confirmLock = async () => {
    if (!lockTarget) return;
    setLocking(true);
    try {
      await facultyApi.cand(slot.id, lockTarget.roll_number, 'lock', { reason: lockReason.trim() || 'Locked by invigilator' });
      toast(`${lockTarget.roll_number} locked`, 'success');
      setLockTarget(null);
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setLocking(false);
    }
  };
  if (!data) return <div className="f-center-pad"><div className="spinner" /></div>;
  return (
    <>
      <section className="f-card"><AnomalyTable rows={rows} onLock={slot.status === 'LAUNCHED' ? lock : null} onView={(t) => go('slots', slot.id, 'monitor', t.roll_number)} /></section>
      {lockTarget && (
        <Modal
          title={`Lock ${lockTarget.roll_number}?`}
          onClose={() => !locking && setLockTarget(null)}
          width={460}
          footer={
            <>
              <button className="f-btn" onClick={() => setLockTarget(null)} disabled={locking}>Cancel</button>
              <button className="f-btn f-btn-danger" onClick={confirmLock} disabled={locking}>
                {locking ? 'Locking...' : 'Lock Candidate'}
              </button>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '13px', fontWeight: 600 }}>Reason shown to the student</label>
            <input
              type="text"
              autoFocus
              value={lockReason}
              onChange={(e) => setLockReason(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !locking) confirmLock(); }}
              style={{ width: '100%', padding: '9px 11px', borderRadius: '6px', border: '1px solid var(--l-border, #d5dce6)' }}
            />
          </div>
        </Modal>
      )}
    </>
  );
}

import React from 'react';
import { MessageSquare, ScrollText } from 'lucide-react';
import { Empty } from '../../common';
import { useAsync, fmtDateTime } from '../../facultyUtils';
import { facultyApi } from '../../../../services/api';

export default function ActivityTab({ slot }) {
  const msgs = useAsync(() => facultyApi.messages(slot.id), [slot.id], { interval: 20000 });
  const audit = useAsync(() => facultyApi.slotAudit(slot.id), [slot.id], { interval: 20000 });
  return (
    <div className="f-two-col">
      <section className="f-card">
        <div className="f-card-head"><h3><MessageSquare size={16} /> Messages sent to candidates</h3></div>
        {(msgs.data?.messages || []).length === 0 ? <Empty text="No messages sent." /> : (
          <div className="f-feed">{(msgs.data?.messages || []).map((m) => (
            <div key={m.id} className="f-feed-item static"><div><b>{m.roll_number || 'All candidates'}</b> <span className="f-sub">by {m.sender} · {fmtDateTime(m.created_at)}</span><div>{m.message}</div></div></div>
          ))}</div>
        )}
      </section>
      <section className="f-card">
        <div className="f-card-head"><h3><ScrollText size={16} /> Audit trail for this exam</h3></div>
        {(audit.data?.audit || []).length === 0 ? <Empty text="No actions recorded." /> : (
          <div className="f-table-wrap" style={{ maxHeight: 560 }}>
            <table className="f-table">
              <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Target</th></tr></thead>
              <tbody>{(audit.data?.audit || []).map((a) => (
                <tr key={a.id}><td className="nowrap">{fmtDateTime(a.created_at)}</td><td>{a.actor}<div className="f-sub">{a.actor_role}</div></td><td><span className="f-tag">{a.action}</span></td><td className="mono">{a.target}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

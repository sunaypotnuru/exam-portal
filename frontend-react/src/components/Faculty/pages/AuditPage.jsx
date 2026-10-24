import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { Empty } from '../common';
import { useAsync, fmtDateTime } from '../facultyUtils';
import { facultyApi } from '../../../services/api';

export default function AuditPage() {
  const { data, loading } = useAsync(() => facultyApi.audit(1500), [], { interval: 30000 });
  const [q, setQ] = useState('');
  const rows = (data?.audit || []).filter((a) => !q || `${a.actor} ${a.action} ${a.target} ${a.slot_id} ${a.ip}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="f-page">
      <div className="f-page-head"><div><h1>Audit Log</h1><p>Every faculty action, login and failed login across the platform (append-only).</p></div></div>
      <div className="f-toolbar"><div /><div className="f-toolbar-right"><div className="f-search"><Search size={15} /><input placeholder="Search actor, action, target…" value={q} onChange={(e) => setQ(e.target.value)} /></div></div></div>
      <section className="f-card">
        {loading && !data ? <div className="f-center-pad"><div className="spinner" /></div> : rows.length === 0 ? <Empty text="No entries." /> : (
          <div className="f-table-wrap">
            <table className="f-table">
              <thead><tr><th>Time</th><th>Actor</th><th>Role</th><th>Action</th><th>Target</th><th>Details</th><th>IP</th></tr></thead>
              <tbody>{rows.map((a, idx) => (
                <tr key={a.id || `${a.created_at || ''}-${a.actor || ''}-${idx}`}>
                  <td className="nowrap">{fmtDateTime(a.created_at)}</td><td>{a.actor}</td><td><span className="f-tag">{a.actor_role}</span></td>
                  <td><b className={(a.action || '').includes('FAILED') ? 'warn' : ''}>{a.action}</b></td><td className="mono">{a.target}</td>
                  <td className="f-detail mono">{a.details && Object.keys(a.details).length ? JSON.stringify(a.details) : ''}</td><td className="mono">{a.ip}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

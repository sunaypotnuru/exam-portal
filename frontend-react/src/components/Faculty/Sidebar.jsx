import React, { useEffect, useState } from 'react';
import { LayoutDashboard, CalendarClock, Radar, Users, BookMarked, ScrollText, Settings, LogOut, Wifi, WifiOff } from 'lucide-react';
import uaiLogo from '../../assets/uai_logo.png';
import { useLive } from '../../hooks/useFacultySocket';

const NAV = [
  ['dashboard', LayoutDashboard, 'Dashboard'],
  ['slots', CalendarClock, 'Exam Slots'],
  ['anomalies', Radar, 'Live Anomalies'],
  ['students', Users, 'Student Directory'],
  ['subjects', BookMarked, 'Subjects'],
  ['audit', ScrollText, 'Audit Log'],
];

export default function Sidebar({ page, go, user, connected, onLogout }) {
  const { feed } = useLive();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const critical = feed.filter((t) => t.severity === 'CRITICAL' && t.timestamp && new Date(t.timestamp).getTime() > (now - 15 * 60 * 1000)).length;
  const fullName = user?.full_name || user?.email || 'Faculty';
  const initials = fullName.replace(/^(prof|dr|mr|ms|mrs)\.?\s+/i, '').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <aside className="f-sidebar">
      <div className="f-brand" onClick={() => go('slots')}>
        <img src={uaiLogo} alt="UAI" />
        <div><b>UAI Lab Exams</b><span>Faculty Command Center</span></div>
      </div>
      <nav className="f-nav">
        {NAV.map(([key, Icon, label]) => (
          <button key={key} className={page === key || (!page && key === 'slots') ? 'on' : ''} onClick={() => go(key)}>
            <Icon size={18} /><span>{label}</span>
            {key === 'anomalies' && critical > 0 && <i className="f-nav-badge">{critical}</i>}
          </button>
        ))}
      </nav>
      <div className="f-side-bottom">
        <div className={`f-live ${connected ? 'on' : ''}`}>{connected ? <Wifi size={13} /> : <WifiOff size={13} />} {connected ? 'Live feed connected' : 'Live feed reconnecting…'}</div>
        <button className={`f-nav-settings ${page === 'settings' ? 'on' : ''}`} onClick={() => go('settings')}>
          <Settings size={18} /><span>Settings</span>
        </button>
        <div className="f-user">
          <div className="f-avatar">{initials}</div>
          <div className="f-user-meta"><b title={fullName}>{fullName}</b><span>{(user?.role || 'FACULTY').replace('_', ' ')}</span></div>
          <button className="f-icon-btn dark" title="Sign out" onClick={onLogout}><LogOut size={16} /></button>
        </div>
      </div>
    </aside>
  );
}

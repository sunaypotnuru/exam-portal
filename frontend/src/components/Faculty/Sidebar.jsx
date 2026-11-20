import React, { useEffect, useState } from 'react';
import { LayoutDashboard, CalendarClock, Radar, Users, BookMarked, ScrollText, Settings, LogOut, Wifi, WifiOff } from 'lucide-react';
import examLogo from '../../assets/exam_logo.png';
import { useLive } from '../../hooks/useFacultySocket';
import { useBranding } from '../../hooks/useBranding';

const NAV = [
  ['dashboard', LayoutDashboard, 'Dashboard'],
  ['slots', CalendarClock, 'Exam Slots'],
  ['anomalies', Radar, 'Live Anomalies'],
  ['students', Users, 'Student Directory'],
  ['subjects', BookMarked, 'Subjects'],
  ['audit', ScrollText, 'Audit Log'],
];

export default function Sidebar({ page, go, user, connected, onLogout }) {
  const { branding } = useBranding() || {};
  const { feed } = useLive();
  const [now, setNow] = useState(() => Date.now());
  const [lastSeenAnomalyTime, setLastSeenAnomalyTime] = useState(() => {
    try {
      return Number(localStorage.getItem('uai_last_seen_anomalies')) || 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (page === 'anomalies') {
      const maxFeedTime = feed.reduce((acc, t) => {
        const time = t.timestamp ? new Date(t.timestamp).getTime() : 0;
        return time > acc ? time : acc;
      }, 0);
      const t = Math.max(Date.now(), maxFeedTime);
      setLastSeenAnomalyTime(t);
      try {
        localStorage.setItem('uai_last_seen_anomalies', String(t));
      } catch {
        /* ignore */
      }
    }
  }, [page, feed]);

  const markAnomaliesSeen = () => {
    const maxFeedTime = feed.reduce((acc, t) => {
      const time = t.timestamp ? new Date(t.timestamp).getTime() : 0;
      return time > acc ? time : acc;
    }, 0);
    const t = Math.max(Date.now(), maxFeedTime);
    setLastSeenAnomalyTime(t);
    try {
      localStorage.setItem('uai_last_seen_anomalies', String(t));
    } catch {
      /* ignore */
    }
  };

  const navItems = user?.role === 'INVIGILATOR'
    ? [
        ['slots', CalendarClock, 'My Exam Duties'],
        ['anomalies', Radar, 'Live Anomalies'],
      ]
    : user?.role === 'FACULTY'
    ? [
        ['dashboard', LayoutDashboard, 'Dashboard'],
        ['slots', CalendarClock, 'My Exam Slots'],
        ['anomalies', Radar, 'Live Anomalies'],
        ['students', Users, 'Student Directory'],
        ['subjects', BookMarked, 'Subjects'],
      ]
    : NAV;

  const critical = page === 'anomalies'
    ? 0
    : feed.filter((t) => t.severity === 'CRITICAL' && t.timestamp && new Date(t.timestamp).getTime() > Math.max(lastSeenAnomalyTime, now - 15 * 60 * 1000)).length;
  const fullName = user?.full_name || user?.email || 'Faculty';
  const initials = fullName.replace(/^(prof|dr|mr|ms|mrs)\.?\s+/i, '').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <aside className="f-sidebar">
      <div className="f-brand" onClick={() => go('slots')}>
        <img src={branding?.logo_url || examLogo} alt={branding?.short_name || "EXAM"} />
        <div>
          <b>{branding?.portal_title || "Lab Exams"}</b>
          <span>{branding?.institution_name ? `${branding.institution_name} • ` : ''}{user?.role === 'INVIGILATOR' ? 'Invigilator Portal' : 'Faculty Command Center'}</span>
        </div>
      </div>
      <nav className="f-nav">
        {navItems.map(([key, Icon, label]) => (
          <button
            key={key}
            className={page === key || (!page && key === 'slots') ? 'on' : ''}
            onClick={() => {
              if (key === 'anomalies') markAnomaliesSeen();
              go(key);
            }}
          >
            <Icon size={18} /><span>{label}</span>
            {key === 'anomalies' && critical > 0 && <i className="f-nav-badge">{critical}</i>}
          </button>
        ))}
      </nav>
      <div className="f-side-bottom">
        <div className={`f-live ${connected ? 'on' : ''}`}>{connected ? <Wifi size={13} /> : <WifiOff size={13} />} {connected ? 'Live feed connected' : 'Live feed reconnecting…'}</div>
        <button className={`f-nav-settings ${page === 'settings' ? 'on' : ''}`} onClick={() => go('settings')}>
          <Settings size={18} /><span>{user?.role === 'INVIGILATOR' ? 'Profile & Password' : 'Settings'}</span>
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

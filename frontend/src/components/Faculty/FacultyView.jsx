import React, { useEffect, useState } from 'react';
import { AlertCircle, Lock, Mail, ArrowRight } from 'lucide-react';
import ExamLogo from '../Common/ExamLogo';
import Sidebar from './Sidebar';
import DashboardPage from './pages/DashboardPage';
import SlotsPage from './pages/SlotsPage';
import SlotDetailPage from './pages/SlotDetailPage';
import AnomaliesPage from './pages/AnomaliesPage';
import StudentsPage from './pages/StudentsPage';
import SubjectsPage from './pages/SubjectsPage';
import AuditPage from './pages/AuditPage';
import SettingsPage from './pages/SettingsPage';
import { ToastProvider } from './ToastContext';
import { useToast } from './facultyUtils';
import useFacultySocket, { LiveContext, useLiveEvent } from '../../hooks/useFacultySocket';
import { facultyApi, tokens } from '../../services/api';
import '../../styles/faculty.css';

/** Hash router: #/dashboard, #/slots, #/slots/<id>/<tab>, #/anomalies, #/students, #/subjects, #/audit, #/settings/<section> */
function useHashRoute() {
  const parse = () => {
    try {
      return (window.location.hash.replace(/^#\/?/, '') || 'slots').split('/').map((p) => {
        try {
          return decodeURIComponent(p);
        } catch {
          return p;
        }
      });
    } catch {
      return ['slots'];
    }
  };
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = (...parts) => { window.location.hash = `#/${parts.filter((p) => p !== undefined && p !== null && p !== '').map(encodeURIComponent).join('/')}`; };
  return [route, go];
}

function FacultyLogin({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await facultyApi.login(email, password);
      tokens.setFaculty(res.token, true);
      onLogin(res.faculty);
    } catch (ex) {
      setError(ex.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="f-login">
      <div className="f-login-art">
        <ExamLogo size={56} showText />
        <h1>Faculty Command Center</h1>
        <p>Create and run laboratory examinations, monitor every workstation live, and review sealed answer scripts.</p>
        <ul>
          <li>Real-time anomaly radar for every exam slot</li>
          <li>Server-controlled timers, viva pause and remote lock</li>
          <li>13 languages incl. MySQL & PostgreSQL SQL labs</li>
          <li>HMAC-sealed evidence, auto-grading & similarity checks</li>
        </ul>
      </div>
      <form className="f-login-card" onSubmit={submit}>
        <h2>Sign in</h2>
        <p className="f-muted">Universal AI University — official examination portal</p>
        {error && <div className="f-alert"><AlertCircle size={16} /> {error}</div>}
        <label className="f-field"><span>Faculty email</span>
          <div className="f-input-icon"><Mail size={15} /><input type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@universalai.in" /></div>
        </label>
        <label className="f-field"><span>Password</span>
          <div className="f-input-icon"><Lock size={15} /><input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /></div>
        </label>
        <button className="f-btn f-btn-primary f-btn-block" disabled={busy}>{busy ? 'Signing in…' : <>Sign in <ArrowRight size={16} /></>}</button>
        <p className="f-muted" style={{ fontSize: '.75rem', marginTop: 14 }}>Access is restricted to authorised faculty. Every action is recorded in the audit log.</p>
      </form>
    </div>
  );
}

function LiveAlerts() {
  const toast = useToast();
  useLiveEvent((m) => {
    if (m.event === 'export_ready') {
      toast('Full archive export is ready for download.', 'success', 8000);
      return;
    }
    if (m.event === 'export_error') {
      toast(`Export failed: ${m.error}`, 'error', 8000);
      return;
    }
    if (m.event !== 'telemetry' || !m.telemetry) return;
    const t = m.telemetry;
    if (['HIGH', 'CRITICAL'].includes(t.severity)) {
      toast(`${t.severity}: ${t.roll_number} ${t.student_name ? `(${t.student_name}) ` : ''}— ${t.details?.label || t.event_type}`, t.severity === 'CRITICAL' ? 'error' : 'warn', 7000);
      let sound = true;
      try { sound = localStorage.getItem('uai_alert_sound') !== 'off'; } catch { /* ignore */ }
      if (sound && t.severity === 'CRITICAL') {
        try {
          const ctx = new (window.AudioContext || window.webkitAudioContext)();
          const o = ctx.createOscillator(); const g = ctx.createGain();
          o.frequency.value = 880; o.type = 'square'; g.gain.value = 0.05;
          o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.18);
        } catch { /* ignore */ }
      }
    }
  });
  return null;
}

function Shell({ user, setUser, onLogout }) {
  const [route, go] = useHashRoute();
  const live = useFacultySocket(true);
  const [page, ...rest] = route;

  let content;
  if (page === 'dashboard') content = <DashboardPage go={go} />;
  else if (page === 'slots' && rest[0]) content = <SlotDetailPage slotId={rest[0]} tab={rest[1] || 'monitor'} focusRoll={rest[2]} go={go} user={user} />;
  else if (page === 'slots') content = <SlotsPage go={go} user={user} />;
  else if (page === 'anomalies') content = <AnomaliesPage go={go} />;
  else if (page === 'students') content = <StudentsPage user={user} />;
  else if (page === 'subjects') content = <SubjectsPage user={user} />;
  else if (page === 'audit') content = <AuditPage />;
  else if (page === 'settings') content = <SettingsPage section={rest[0] || 'profile'} go={go} user={user} setUser={setUser} onLogout={onLogout} />;
  else content = <SlotsPage go={go} user={user} />;

  return (
    <LiveContext.Provider value={live}>
      <LiveAlerts />
      <div className="f-shell">
        <Sidebar page={page} go={go} user={user} connected={live.connected} onLogout={onLogout} />
        <main className="f-main">{content}</main>
      </div>
    </LiveContext.Provider>
  );
}

export default function FacultyView() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(!!tokens.faculty());

  useEffect(() => {
    if (!tokens.faculty()) return;
    facultyApi.me()
      .then(setUser)
      .catch((err) => {
        if (err?.status === 401) {
          tokens.setFaculty(null);
        }
      })
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    const on = () => { tokens.setFaculty(null); setUser(null); };
    window.addEventListener('uai:faculty-unauthorized', on);
    return () => window.removeEventListener('uai:faculty-unauthorized', on);
  }, []);

  const logout = () => { tokens.setFaculty(null); setUser(null); window.location.hash = ''; };

  return (
    <ToastProvider>
      <div className="faculty-root">
        {checking ? <div className="f-center"><div className="spinner" /></div>
          : !user ? <FacultyLogin onLogin={(u) => { setUser(u); if (!window.location.hash) window.location.hash = '#/slots'; }} />
            : <Shell user={user} setUser={setUser} onLogout={logout} />}
      </div>
    </ToastProvider>
  );
}

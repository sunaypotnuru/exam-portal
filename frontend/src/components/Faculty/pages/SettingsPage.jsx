import React, { useRef, useState } from 'react';
import { User, KeyRound, ShieldCheck, ShieldX, Users, Server, Bell, FileCheck2, LogOut, Plus, Trash2, CheckCircle2, XCircle, Palette, Upload, RotateCcw } from 'lucide-react';
import { Empty, Field, Toggle } from '../common';
import { useAsync, useToast, fmtDateTime } from '../facultyUtils';
import { facultyApi } from '../../../services/api';
import ExamLogo from '../../Common/ExamLogo';
import { useBranding } from '../../../hooks/useBranding';

const SECTIONS = [
  ['profile', User, 'Profile'],
  ['security', KeyRound, 'Password'],
  ['branding', Palette, 'Branding & Logo'],
  ['notifications', Bell, 'Alerts'],
  ['access', Users, 'Faculty access'],
  ['verify', FileCheck2, 'Verify evidence'],
  ['system', Server, 'System health'],
];

function Profile({ user, onLogout }) {
  return (
    <section className="f-card">
      <div className="f-card-head"><h3>Your profile</h3></div>
      <div className="f-kv-grid">
        <div><span>Name</span><b>{user?.full_name || '—'}</b></div><div><span>Email</span><b>{user?.email || '—'}</b></div>
        <div><span>Role</span><b>{(user?.role || 'FACULTY').replace('_', ' ')}</b></div><div><span>Department</span><b>{user?.department || '—'}</b></div>
      </div>
      <button className="f-btn f-btn-ghost-danger" style={{ marginTop: 16 }} onClick={onLogout}><LogOut size={15} /> Sign out of this device</button>
    </section>
  );
}

function Security({ onLogout }) {
  const toast = useToast();
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const submit = async (e) => {
    e.preventDefault();
    if (f.next !== f.confirm) { toast('Passwords do not match', 'error'); return; }
    try { await facultyApi.changePassword(f.current, f.next); toast('Password changed. Please sign in again.', 'success'); setTimeout(onLogout, 1200); } catch (ex) { toast(ex.message, 'error'); }
  };
  return (
    <form className="f-card" onSubmit={submit} style={{ maxWidth: 520 }}>
      <div className="f-card-head"><h3>Change password</h3></div>
      <Field label="Current password"><input type="password" required value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} /></Field>
      <Field label="New password" hint="At least 8 characters. All your other sessions are signed out."><input type="password" required minLength={8} value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} /></Field>
      <Field label="Confirm new password"><input type="password" required value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></Field>
      <button className="f-btn f-btn-primary">Update password</button>
    </form>
  );
}

function BrandingSection({ user }) {
  const toast = useToast();
  const fileInputRef = useRef(null);
  const { branding, setBrandingState } = useBranding() || {};
  const [f, setF] = useState(null);
  const [saving, setSaving] = useState(false);

  const current = f || {
    institution_name: branding?.institution_name || 'Universal AI University',
    portal_title: branding?.portal_title || 'UAI Lab Examinations',
    short_name: branding?.short_name || 'UAi',
    logo_url: branding?.logo_url || '',
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast('Logo image file must be under 2MB', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setF({ ...current, logo_url: String(reader.result || '') });
      toast('Logo loaded. Click "Save Branding Changes" to apply.', 'info');
    };
    reader.onerror = () => toast('Failed to read image file', 'error');
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleReset = () => {
    setF({
      institution_name: 'Universal AI University',
      portal_title: 'UAI Lab Examinations',
      short_name: 'UAi',
      logo_url: '',
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await facultyApi.updateBranding(current);
      if (setBrandingState) setBrandingState(res);
      setF(null);
      toast('Institution branding updated successfully!', 'success');
    } catch (err) {
      toast(err.message || 'Failed to update branding', 'error');
    } finally {
      setSaving(false);
    }
  };

  const admin = user?.role === 'SUPER_ADMIN';

  return (
    <div className="f-two-col wide-left">
      <form className="f-card" onSubmit={handleSave}>
        <div className="f-card-head">
          <h3><Palette size={18} /> Institution Identity & Branding</h3>
        </div>
        <p className="f-muted" style={{ marginBottom: 16 }}>
          Customize the logo, university/college name, portal title, and badge shown on the student login screen, kiosk header, and faculty portals.
        </p>

        <Field label="Institution Name" hint="Full legal or university name (e.g. Universal AI University, Stanford University, IIT Bombay)">
          <input
            required
            disabled={!admin || saving}
            value={current.institution_name}
            onChange={(e) => setF({ ...current, institution_name: e.target.value })}
            placeholder="e.g. Universal AI University"
          />
        </Field>

        <Field label="Portal Title" hint="Primary heading displayed in browser tabs and headers">
          <input
            required
            disabled={!admin || saving}
            value={current.portal_title}
            onChange={(e) => setF({ ...current, portal_title: e.target.value })}
            placeholder="e.g. Lab Examinations"
          />
        </Field>

        <Field label="Short Name / Badge" hint="Short 2-6 letter acronym displayed in pill badge">
          <input
            required
            disabled={!admin || saving}
            maxLength={10}
            value={current.short_name}
            onChange={(e) => setF({ ...current, short_name: e.target.value.toUpperCase() })}
            placeholder="e.g. UAi, MIT, IIT"
            style={{ maxWidth: 160 }}
          />
        </Field>

        <Field label="Institution Logo" hint="Upload a PNG, JPG, SVG, or WebP emblem (under 2MB).">
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="f-btn sm"
              disabled={!admin || saving}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} /> Upload Custom Logo
            </button>
            <input
              ref={fileInputRef}
              type="file"
              hidden
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleLogoUpload}
            />
            {current.logo_url && (
              <button
                type="button"
                className="f-btn sm f-btn-ghost-danger"
                disabled={!admin || saving}
                onClick={() => setF({ ...current, logo_url: '' })}
              >
                Remove Custom Logo
              </button>
            )}
            <button
              type="button"
              className="f-btn sm"
              disabled={!admin || saving}
              onClick={handleReset}
              title="Reset fields to original defaults"
            >
              <RotateCcw size={14} /> Reset Defaults
            </button>
          </div>
        </Field>

        {admin ? (
          <div style={{ marginTop: 20 }}>
            <button type="submit" disabled={saving} className="f-btn f-btn-primary">
              {saving ? 'Saving Branding…' : 'Save Branding Changes'}
            </button>
          </div>
        ) : (
          <p className="f-muted" style={{ marginTop: 14 }}>Only Super Administrators can modify institution branding.</p>
        )}
      </form>

      <section className="f-card">
        <div className="f-card-head">
          <h3>Live Branding Preview</h3>
        </div>
        <p className="f-muted" style={{ marginBottom: 16 }}>
          This is exactly how your institution's identity appears to students and faculty:
        </p>

        <div style={{ padding: '20px', borderRadius: '10px', background: '#0b1120', marginBottom: 16 }}>
          <div style={{ fontSize: '.75rem', color: '#94a3b8', marginBottom: 10 }}>Dark / Kiosk Mode Preview:</div>
          <ExamLogo size={46} showText customBranding={current} isLight={false} />
        </div>

        <div style={{ padding: '20px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '.75rem', color: '#64748b', marginBottom: 10 }}>Light / Faculty Portal Preview:</div>
          <ExamLogo size={46} showText customBranding={current} isLight={true} />
        </div>
      </section>
    </div>
  );
}

function Notifications() {
  const get = () => { try { return localStorage.getItem('uai_alert_sound') !== 'off'; } catch { return true; } };
  const [sound, setSound] = useState(get);
  return (
    <section className="f-card" style={{ maxWidth: 620 }}>
      <div className="f-card-head"><h3>Real-time alerts</h3></div>
      <p className="f-muted" style={{ marginBottom: 12 }}>HIGH and CRITICAL anomalies always pop up as notifications on every page of the portal.</p>
      <Toggle checked={sound} onChange={(v) => { setSound(v); try { localStorage.setItem('uai_alert_sound', v ? 'on' : 'off'); } catch { /* ignore */ } }} label="Play a beep for CRITICAL anomalies" hint="Useful when the monitor is open on the invigilator desk." />
    </section>
  );
}

function Access({ user }) {
  const toast = useToast();
  const { data, setData } = useAsync(() => facultyApi.users(), []);
  const [f, setF] = useState({ email: '', full_name: '', password: '', role: 'FACULTY', department: 'Computer Science & AI' });
  const admin = user?.role === 'SUPER_ADMIN';
  const add = async (e) => { e.preventDefault(); try { setData(await facultyApi.addUser(f)); toast('Access granted', 'success'); setF({ ...f, email: '', full_name: '', password: '' }); } catch (ex) { toast(ex.message, 'error'); } };
  const toggle = async (u) => { try { setData(await facultyApi.setUserActive(u.email, !u.is_active)); } catch (e) { toast(e.message, 'error'); } };
  const del = async (u) => { if (!window.confirm(`Revoke access for ${u.email}?`)) return; try { setData(await facultyApi.deleteUser(u.email)); } catch (e) { toast(e.message, 'error'); } };
  return (
    <div className="f-two-col wide-left">
      <section className="f-card">
        <div className="f-card-head"><h3>Faculty & invigilator accounts</h3></div>
        {(data?.users || []).length === 0 ? <Empty /> : (
          <table className="f-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Last login</th><th>Status</th><th /></tr></thead>
            <tbody>{(data?.users || []).map((u) => (
              <tr key={u.email}>
                <td><b>{u.full_name}</b></td><td>{u.email}</td><td><span className="f-tag">{u.role}</span></td><td className="nowrap">{fmtDateTime(u.last_login_at)}</td>
                <td>{u.is_active ? <span className="badge badge-launched">active</span> : <span className="badge badge-locked">disabled</span>}</td>
                <td className="nowrap">{admin && u.email !== user?.email && <><button className="f-btn sm" onClick={() => toggle(u)}>{u.is_active ? 'Disable' : 'Enable'}</button><button className="f-icon-btn danger" onClick={() => del(u)}><Trash2 size={14} /></button></>}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
      {admin ? (
        <form className="f-card" onSubmit={add}>
          <div className="f-card-head"><h3><Plus size={16} /> Grant access</h3></div>
          <Field label="Email"><input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Full name"><input required value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></Field>
          <Field label="Temporary password" hint="Min 8 characters; ask them to change it."><input required minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
          <Field label="Role">
            <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
              <option value="FACULTY">Faculty — full exam management</option>
              <option value="INVIGILATOR">Invigilator — monitor, lock, pause, message</option>
              <option value="SUPER_ADMIN">Super admin — also manages accounts</option>
            </select>
          </Field>
          <Field label="Department"><input value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></Field>
          <button className="f-btn f-btn-primary f-btn-block">Grant access</button>
        </form>
      ) : <section className="f-card"><p className="f-muted">Only the Super Administrator can manage accounts.</p></section>}
    </div>
  );
}

function Verify() {
  const toast = useToast();
  const ref = useRef(null);
  const [res, setRes] = useState(null);
  const pick = async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setRes(await facultyApi.verifyEvidence(f)); } catch (ex) { toast(ex.message, 'error'); } e.target.value = ''; };
  return (
    <section className="f-card" style={{ maxWidth: 720 }}>
      <div className="f-card-head"><h3>Verify a sealed answer script</h3></div>
      <p className="f-muted">Upload a <code>final_exam_submission_*.py</code> evidence container to check its HMAC-SHA256 seal. Any edit to the file — even one character — fails verification.</p>
      <button className="f-btn f-btn-primary" style={{ marginTop: 12 }} onClick={() => ref.current?.click()}><FileCheck2 size={15} /> Choose evidence file</button>
      <input ref={ref} type="file" hidden accept=".py,.txt" onChange={pick} />
      {res && (res.valid
        ? <div style={{ marginTop: 14 }}><div className="f-info ok"><ShieldCheck size={16} /> Authentic — {res.files} file(s) intact.</div><div className="f-kv-grid">{Object.entries(res.metadata || {}).filter(([k]) => k !== 'file_list').map(([k, v]) => <div key={k}><span>{k}</span><b>{String(v ?? '—')}</b></div>)}</div></div>
        : <div className="f-alert" style={{ marginTop: 14 }}><ShieldX size={16} /> {res.error}</div>)}
    </section>
  );
}

function System() {
  const { data, reload, loading } = useAsync(() => facultyApi.system(), []);
  if (loading && !data) return <div className="f-center-pad"><div className="spinner" /></div>;
  if (!data) return null;
  return (
    <div className="f-two-col">
      <section className="f-card">
        <div className="f-card-head"><h3>Platform</h3><button className="f-btn sm" onClick={reload}>Refresh</button></div>
        <div className="f-kv-grid">
          <div><span>Version</span><b>{data.version || '6.0'}</b></div>
          <div><span>Database</span><b>{data.database === 'supabase' ? 'Supabase (cloud PostgreSQL)' : 'Local SQLite (offline mode)'}</b></div>
          <div><span>Sandbox isolation</span><b>{data.sandbox?.privilege_drop ? 'per-student UID + rlimits' : 'rlimits only (not root / Windows)'}</b></div>
          <div><span>Uptime</span><b>{Math.floor((data.uptime_seconds || 0) / 3600)}h {Math.floor(((data.uptime_seconds || 0) % 3600) / 60)}m</b></div>
          <div><span>Browsers online</span><b>{data.candidates_online ?? 0}</b></div>
        </div>
        <div className="f-section-title">SQL laboratory engines</div>
        {Object.entries(data.sql_engines || {}).map(([k, e]) => (
          <div key={k} className="f-health">{e.available ? <CheckCircle2 size={16} color="#059669" /> : <XCircle size={16} color="#dc2626" />}<b>{e.label}</b><span className="f-sub">{e.detail}</span></div>
        ))}
      </section>
      <section className="f-card">
        <div className="f-card-head"><h3>Language toolchains</h3></div>
        {(data.languages || []).map((l) => (
          <div key={l.id} className="f-health">{l.available ? <CheckCircle2 size={16} color="#059669" /> : <XCircle size={16} color="#dc2626" />}<b>{l.label}</b><span className="f-sub mono">{(l.extensions || []).join(' ')}</span></div>
        ))}
      </section>
    </div>
  );
}

export default function SettingsPage({ section, go, user, onLogout }) {
  const sections = user?.role === 'SUPER_ADMIN'
    ? SECTIONS
    : SECTIONS.filter(([k]) => k !== 'access' && k !== 'branding');
  const activeSection = ((section === 'access' || section === 'branding') && user?.role !== 'SUPER_ADMIN') ? 'profile' : section;

  return (
    <div className="f-page">
      <div className="f-page-head"><div><h1>Settings</h1><p>Your account, alerts, faculty access and platform health.</p></div></div>
      <div className="f-tabs">{sections.map(([k, Icon, l]) => <button key={k} className={activeSection === k ? 'on' : ''} onClick={() => go('settings', k)}><Icon size={15} /> {l}</button>)}</div>
      <div className="f-tab-body">
        {activeSection === 'profile' && <Profile user={user} onLogout={onLogout} />}
        {activeSection === 'security' && <Security onLogout={onLogout} />}
        {activeSection === 'branding' && <BrandingSection user={user} />}
        {activeSection === 'notifications' && <Notifications />}
        {activeSection === 'access' && <Access user={user} />}
        {activeSection === 'verify' && <Verify />}
        {activeSection === 'system' && <System />}
      </div>
    </div>
  );
}

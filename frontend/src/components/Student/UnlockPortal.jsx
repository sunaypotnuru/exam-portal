import React, { useState } from 'react';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Download,
  ArrowLeft,
  ShieldCheck,
  Terminal,
  FileCode,
  HardDrive
} from 'lucide-react';
import ExamLogo from '../Common/ExamLogo';
import { useBranding } from '../../hooks/useBranding';
import { unlockApi } from '../../services/api';

export default function UnlockPortal() {
  const { branding } = useBranding();
  const [uuid, setUuid] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [verifiedData, setVerifiedData] = useState(null);

  const navigateTo = (path) => {
    if (window.history && window.history.pushState) {
      window.history.pushState({}, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    } else {
      window.location.href = path;
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError(null);
    if (!uuid.trim()) {
      setError('Please provide your Student UUID / Roll Number.');
      return;
    }
    if (!email.trim()) {
      setError('Please provide your registered Gmail / Email address.');
      return;
    }
    if (!password) {
      setError('Please provide your student password.');
      return;
    }

    setLoading(true);
    try {
      const res = await unlockApi.verify(uuid.trim(), email.trim(), password);
      setVerifiedData(res);
    } catch (err) {
      setError(err.message || 'Verification failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const brandName = branding?.institution_name || 'University Examination Portal';
  const shortBrand = (branding?.short_name || 'UAI').trim().toUpperCase();

  return (
    <div className="stu-center stu-login-bg" style={{ minHeight: '100vh', padding: '30px 16px' }}>
      <div className="stu-card" style={{ width: '100%', maxWidth: 540 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
            <ExamLogo size={44} showText isLight={true} />
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '4px 0' }}>
            Workstation Recovery & Unlock
          </h2>
          <p className="stu-muted" style={{ fontSize: '.84rem', margin: '6px 0 0' }}>
            If your examination has concluded and you need to restore your laptop shortcuts, taskbar, trackpad, or security policies, verify your credentials to download the restoration tools.
          </p>
        </div>

        {error && (
          <div className="stu-alert" style={{ marginBottom: 16 }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {!verifiedData ? (
          /* Verification Form */
          <form onSubmit={handleVerify} className="stu-form">
            <label className="stu-field">
              <span>1. Student UUID / Roll Number *</span>
              <div className="stu-input-wrap">
                <User size={16} />
                <input
                  type="text"
                  value={uuid}
                  onChange={(e) => setUuid(e.target.value.toUpperCase())}
                  required
                  autoFocus
                  placeholder={`e.g. ${shortBrand}05BT12500 / Roll Number`}
                  className="mono"
                  spellCheck={false}
                />
              </div>
            </label>

            <label className="stu-field">
              <span>2. Gmail / University Email *</span>
              <div className="stu-input-wrap">
                <Mail size={16} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="e.g. student@gmail.com"
                  spellCheck={false}
                />
              </div>
            </label>

            <label className="stu-field">
              <span>3. Student Password *</span>
              <div className="stu-input-wrap" style={{ position: 'relative' }}>
                <Lock size={16} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Enter your student password"
                  style={{ paddingRight: 38 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    padding: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 2,
                  }}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="stu-btn stu-btn-primary stu-btn-lg"
              style={{ marginTop: 12 }}
            >
              {loading ? 'Verifying with Database…' : 'Verify Credentials & Access Scripts'}
            </button>

            <div style={{ marginTop: 16, textAlign: 'center' }}>
              <button
                type="button"
                onClick={() => navigateTo('/')}
                className="stu-btn"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#475569',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '.85rem',
                }}
              >
                <ArrowLeft size={16} /> Back to Student Exam Login
              </button>
            </div>
          </form>
        ) : (
          /* Verified State: Recovery scripts download */
          <div>
            <div
              style={{
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: 8,
                padding: '14px 16px',
                marginBottom: 20,
                display: 'flex',
                gap: 12,
                alignItems: 'center',
              }}
            >
              <CheckCircle2 size={24} color="#16a34a" style={{ flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: 700, color: '#166534', fontSize: '.92rem' }}>
                  Student Identity Verified
                </div>
                <div style={{ fontSize: '.8rem', color: '#15803d' }}>
                  {verifiedData.student?.full_name} ({verifiedData.student?.roll_number}) • {verifiedData.student?.department || brandName}
                </div>
              </div>
            </div>

            <div style={{ marginBottom: 18 }}>
              <div style={{ fontWeight: 700, fontSize: '.9rem', color: '#0f172a', marginBottom: 10 }}>
                Select Your Operating System Recovery Script:
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {/* Windows Batch */}
                <a
                  href="/api/kiosk/restore_workstation.bat"
                  download="restore_workstation.bat"
                  className="stu-btn"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderRadius: 8,
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    textDecoration: 'none',
                    color: '#0f172a',
                    fontWeight: 600,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <HardDrive size={20} color="#2563eb" />
                    <div>
                      <div style={{ fontSize: '.88rem' }}>Windows Automated Restore (.bat)</div>
                      <div style={{ fontSize: '.75rem', color: '#64748b', fontWeight: 400 }}>
                        Restores Task Manager, Registry, Explorer, Windows keys & Trackpad
                      </div>
                    </div>
                  </div>
                  <Download size={18} color="#2563eb" />
                </a>

                {/* Windows PowerShell */}
                <a
                  href="/unlock.ps1"
                  download="unlock.ps1"
                  className="stu-btn"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderRadius: 8,
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    textDecoration: 'none',
                    color: '#0f172a',
                    fontWeight: 600,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <FileCode size={20} color="#0284c7" />
                    <div>
                      <div style={{ fontSize: '.88rem' }}>Windows PowerShell Restore (.ps1)</div>
                      <div style={{ fontSize: '.75rem', color: '#64748b', fontWeight: 400 }}>
                        PowerShell one-line recovery script
                      </div>
                    </div>
                  </div>
                  <Download size={18} color="#0284c7" />
                </a>

                {/* Linux / Mac */}
                <a
                  href="/api/kiosk/restore_workstation.sh"
                  download="restore_workstation.sh"
                  className="stu-btn"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderRadius: 8,
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    textDecoration: 'none',
                    color: '#0f172a',
                    fontWeight: 600,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Terminal size={20} color="#059669" />
                    <div>
                      <div style={{ fontSize: '.88rem' }}>Linux & macOS Restore (.sh)</div>
                      <div style={{ fontSize: '.75rem', color: '#64748b', fontWeight: 400 }}>
                        Restores xinput / gestures, keyboard hooks, and background agents
                      </div>
                    </div>
                  </div>
                  <Download size={18} color="#059669" />
                </a>
              </div>
            </div>

            {/* Step-by-Step Instructions */}
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '14px',
                fontSize: '.8rem',
                color: '#334155',
                lineHeight: 1.5,
                marginBottom: 18,
              }}
            >
              <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>
                How to execute the recovery script:
              </div>
              <ol style={{ margin: 0, paddingLeft: 18 }}>
                <li style={{ marginBottom: 4 }}>
                  <strong>Windows:</strong> Download <code className="mono">restore_workstation.bat</code>, right-click it, and select <em>"Run as Administrator"</em>.
                </li>
                <li>
                  <strong>Linux / macOS:</strong> Open Terminal in your Downloads folder and run:
                  <div style={{ background: '#0f172a', color: '#38bdf8', padding: '6px 10px', borderRadius: 4, margin: '6px 0', fontFamily: 'monospace' }}>
                    chmod +x restore_workstation.sh && ./restore_workstation.sh
                  </div>
                </li>
              </ol>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between' }}>
              <button
                type="button"
                onClick={() => setVerifiedData(null)}
                className="stu-btn"
                style={{
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  color: '#334155',
                  borderRadius: 6,
                  padding: '8px 14px',
                  cursor: 'pointer',
                  fontSize: '.82rem',
                }}
              >
                Verify Another Student
              </button>

              <button
                type="button"
                onClick={() => navigateTo('/')}
                className="stu-btn stu-btn-primary"
                style={{
                  borderRadius: 6,
                  padding: '8px 16px',
                  fontSize: '.82rem',
                }}
              >
                Done / Back to Home
              </button>
            </div>
          </div>
        )}

        <div style={{ marginTop: 22, textAlign: 'center', borderTop: '1px solid #f1f5f9', paddingTop: 14 }}>
          <p className="stu-muted" style={{ fontSize: '.72rem', margin: 0 }}>
            {brandName} • Secure Online Examination System
          </p>
        </div>
      </div>
    </div>
  );
}

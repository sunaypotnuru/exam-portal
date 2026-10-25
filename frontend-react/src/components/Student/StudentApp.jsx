import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ShieldCheck, LogOut } from 'lucide-react';
import StudentLoginModal from './StudentLoginModal';
import PreExamBriefing from './PreExamBriefing';
import StudentView from './StudentView';
import UAILogo from '../Common/UAILogo';
import { studentApi, tokens, wsUrl } from '../../services/api';
import { voiceAnnouncer } from '../../services/voice';
import '../../styles/student.css';

/**
 * Student kiosk state machine: login → briefing → exam IDE → sealed.
 * Owns the realtime channel (/ws/student) so invigilator commands (lock,
 * pause, time change, messages, forced submit) arrive instantly everywhere.
 */
export default function StudentApp() {
  const [state, setState] = useState(null);
  const [booting, setBooting] = useState(!!tokens.student());
  const [revoked, setRevoked] = useState('');
  const [connected, setConnected] = useState(false);
  const [messages, setMessages] = useState([]);
  const [submission, setSubmission] = useState(null);
  const [agentOnline, setAgentOnline] = useState(false);
  const wsRef = useRef(null);
  const stateRef = useRef(null);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const withAnchor = (st) => (st ? { ...st, timing: st.timing ? { ...st.timing, localAnchor: Date.now() } : st.timing } : st);

  const applyPatch = useCallback((patch) => setState((prev) => {
    if (!prev) return prev;
    const nextTiming = patch.timing ? { ...patch.timing, localAnchor: Date.now() } : prev.timing;
    return { ...prev, ...patch, ...(patch.timing ? { timing: nextTiming } : {}) };
  }), []);

  // Restore a session after an accidental reload.
  useEffect(() => {
    if (!tokens.student()) return;
    let alive = true;
    studentApi.state()
      .then((st) => {
        if (!alive) return;
        setState(withAnchor(st));
        setAgentOnline(!!st.agent_online);
      })
      .catch(() => {
        if (!alive) return;
        tokens.setStudent(null);
      })
      .finally(() => {
        if (alive) setBooting(false);
      });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const onUnauthorized = (e) => {
      if (String(e.detail || '').includes('SESSION_REVOKED')) setRevoked('This session was closed because you signed in elsewhere or the invigilator reset it.');
    };
    window.addEventListener('uai:student-unauthorized', onUnauthorized);
    return () => window.removeEventListener('uai:student-unauthorized', onUnauthorized);
  }, []);

  // Realtime channel with automatic reconnect + 5 s heartbeat.
  useEffect(() => {
    if (!state || revoked) return undefined;
    let closedByUs = false;
    let retry = 0;
    let hbTimer = null;
    let reconnectTimer = null;

    const connect = () => {
      const ws = new WebSocket(wsUrl('/ws/student', { token: tokens.student() }));
      wsRef.current = ws;
      ws.onopen = () => {
        retry = 0;
        setConnected(true);
        hbTimer = setInterval(() => {
          if (ws.readyState === 1) {
            ws.send(JSON.stringify({ type: 'hb', visible: !document.hidden, focus: document.hasFocus(), fs: !!document.fullscreenElement }));
          }
        }, 5000);
      };
      ws.onmessage = (ev) => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch { return; }
        switch (msg.type) {
          case 'state': setState(withAnchor(msg.state)); setAgentOnline(!!msg.state.agent_online); break;
          case 'tick': applyPatch({ timing: msg.timing, is_locked: msg.is_locked, is_paused: msg.is_paused, status: msg.status, violation_points: msg.violation_points }); setAgentOnline(!!msg.agent_online); break;
          case 'locked': applyPatch({ is_locked: true, lock_reason: msg.reason || '' }); voiceAnnouncer.announceQuarantineLock(); break;
          case 'unlocked': applyPatch({ is_locked: false, lock_reason: '' }); voiceAnnouncer.speak('Your workstation has been unlocked. You may continue.', true); break;
          case 'paused': {
            const currentTiming = stateRef.current?.timing;
            const elapsed = currentTiming?.localAnchor ? (Date.now() - currentTiming.localAnchor) / 1000 : 0;
            const frozenRemaining = Math.max(0, (currentTiming?.remaining_seconds ?? 0) - elapsed);
            applyPatch({
              is_paused: true,
              timing: currentTiming ? { ...currentTiming, remaining_seconds: frozenRemaining, localAnchor: Date.now() } : undefined,
            });
            break;
          }
          case 'resumed': {
            const nextTiming = msg.timing || stateRef.current?.timing;
            applyPatch({
              is_paused: false,
              timing: nextTiming ? { ...nextTiming, localAnchor: Date.now() } : undefined,
            });
            break;
          }
          case 'time_updated': {
            applyPatch({ timing: msg.timing });
            if (msg.message) {
              const msgId = msg.id || `t${msg.at || Date.now()}`;
              setMessages((prev) => {
                if (prev.some((x) => x.id === msgId)) return prev;
                voiceAnnouncer.speak(msg.message, true);
                return [...prev, { id: msgId, message: msg.message, sender: 'Invigilator', created_at: msg.at || new Date().toISOString(), fresh: true }];
              });
            }
            break;
          }
          case 'message': {
            setMessages((prev) => {
              if (prev.some((x) => x.id === msg.id)) return prev;
              voiceAnnouncer.speak(`Message from invigilator: ${msg.message}`, true);
              return [...prev, { id: msg.id, message: msg.message, sender: msg.sender, created_at: msg.at || new Date().toISOString(), fresh: true }];
            });
            break;
          }
          case 'agent_status': setAgentOnline(!!msg.online); break;
          case 'submitted': setSubmission({ hmac_signature: msg.hmac_signature, total_files: msg.total_files, mode: msg.mode }); applyPatch({ status: 'SUBMITTED' }); break;
          case 'unsubmitted': {
            setSubmission(null);
            applyPatch({ status: 'ACTIVE' });
            studentApi.state().then((r) => {
              const fresh = r?.state || r;
              if (fresh?.roll_number) setState(withAnchor(fresh));
            }).catch(() => {});
            voiceAnnouncer.speak('Your submission has been returned by the invigilator. You may continue writing.', true);
            break;
          }
          case 'exam_completed': applyPatch({ status: 'SUBMITTED' }); setSubmission((s) => s || { mode: 'SLOT_COMPLETED' }); break;
          case 'session_revoked': closedByUs = true; setRevoked(msg.message || 'Session closed.'); tokens.setStudent(null); break;
          default: break;
        }
      };
      ws.onclose = () => {
        setConnected(false);
        clearInterval(hbTimer);
        if (closedByUs) return;
        retry += 1;
        reconnectTimer = setTimeout(connect, Math.min(8000, 800 * retry));
      };
      ws.onerror = () => { try { ws.close(); } catch { /* ignore */ } };
    };
    connect();
    return () => {
      closedByUs = true;
      clearInterval(hbTimer);
      clearTimeout(reconnectTimer);
      try {
        if (wsRef.current) wsRef.current.close();
      } catch { /* ignore */ }
    };
  }, [state?.roll_number, revoked, applyPatch]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (state?.status === 'SUBMITTED' && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }, [state?.status]);

  useEffect(() => {
    let alive = true;
    if (state && state.status !== 'REGISTERED') {
      studentApi.messages()
        .then((r) => {
          if (!alive) return;
          setMessages((prev) => {
            const incoming = r.messages || [];
            const existingIds = new Set(prev.map((m) => m.id));
            const newMsgs = incoming.filter((m) => !existingIds.has(m.id));
            return newMsgs.length > 0 ? [...prev, ...newMsgs] : prev;
          });
        })
        .catch(() => {});
    }
    return () => { alive = false; };
  }, [state?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLogin = (data) => {
    tokens.setStudent(data.token);
    setRevoked('');
    setSubmission(null);
    setState(withAnchor(data.state));
    setAgentOnline(!!data.state.agent_online);
  };

  const logout = () => {
    tokens.setStudent(null);
    setState(null);
    setRevoked('');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };

  if (booting) {
    return <div className="stu-center"><div className="spinner" /></div>;
  }

  if (revoked) {
    return (
      <div className="stu-center">
        <div className="stu-card" style={{ maxWidth: 480, textAlign: 'center' }}>
          <UAILogo size={44} />
          <h2 style={{ margin: '18px 0 8px' }}>Session Closed</h2>
          <p className="stu-muted">{revoked}</p>
          <button className="stu-btn stu-btn-primary" style={{ marginTop: 20 }} onClick={logout}><LogOut size={16} /> Sign in again</button>
        </div>
      </div>
    );
  }

  if (!state) return <StudentLoginModal onLoginSuccess={handleLogin} />;

  if (state.status === 'SUBMITTED') {
    return (
      <div className="stu-center">
        <div className="stu-card" style={{ maxWidth: 560, textAlign: 'center' }}>
          <UAILogo size={48} showText />
          <div className="stu-seal"><ShieldCheck size={46} /></div>
          <h2 style={{ fontSize: '1.55rem', marginBottom: 8 }}>Examination Submitted &amp; Sealed</h2>
          <p className="stu-muted">Your workspace has been cryptographically sealed (HMAC-SHA256) and stored on the exam server.
            {submission?.mode === 'TIMEOUT' && ' It was submitted automatically when your time ended.'}
            {submission?.mode === 'FORCED' && ' It was submitted by the invigilator.'}
            {submission?.mode === 'SLOT_COMPLETED' && ' The examination was concluded by the faculty.'}
          </p>
          <div className="stu-kv">
            <div><span>Candidate</span><b>{state.full_name} · {state.roll_number}</b></div>
            <div><span>Exam</span><b>{state.slot?.exam_lab_id}</b></div>
            <div><span>Paper set</span><b>{state.assigned_set?.replace('_', ' ')}</b></div>
            {submission?.hmac_signature && <div><span>Seal</span><b className="mono" style={{ color: '#34d399' }}>{submission.hmac_signature.slice(0, 32)}…</b></div>}
            {submission?.total_files != null && <div><span>Files sealed</span><b>{submission.total_files}</b></div>}
          </div>
          <p className="stu-muted" style={{ fontSize: '.8rem' }}>You may now close the exam window (Alt+F4) and leave the examination hall quietly.</p>
          <button className="stu-btn stu-btn-ghost" style={{ marginTop: 14 }} onClick={logout}>Finish</button>
        </div>
      </div>
    );
  }

  if (state.status === 'REGISTERED') {
    return <PreExamBriefing state={state} agentOnline={agentOnline} connected={connected} onStarted={(st) => setState(st)} onLogout={logout} />;
  }

  return (
    <StudentView
      state={state}
      setState={setState}
      connected={connected}
      agentOnline={agentOnline}
      messages={messages}
      setMessages={setMessages}
      onSubmitted={(res) => { setSubmission(res); applyPatch({ status: 'SUBMITTED' }); }}
    />
  );
}

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock, ShieldAlert, Bookmark, ArrowLeft, ArrowRight,
  RotateCcw, Send, CheckCircle2, Sparkles,
  Sun, Moon
} from 'lucide-react';
import ExamLogo from '../Common/ExamLogo';
import { useBranding } from '../../hooks/useBranding';
import LockdownOverlay from './LockdownOverlay';
import useProctoring from '../../hooks/useProctoring';
import { studentApi } from '../../services/api';
import { voiceAnnouncer } from '../../services/voice';
import '../../styles/student.css';

const fmtTimer = (secs) => {
  const s = Math.max(0, Math.floor(secs));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
};

export default function StudentMCQView({
  state,
  setState,
  connected,
  agentOnline,
  messages: _messages,
  setMessages: _setMessages,
  activeWarning,
  onDismissWarning,
  onSubmitted,
}) {
  const { branding } = useBranding();
  const [loading, setLoading] = useState(true);
  const [paper, setPaper] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [responses, setResponses] = useState({});
  const [visited, setVisited] = useState(() => new Set([0]));
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [finishPw, setFinishPw] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('uai_theme');
      if (stored === 'dark' || stored === 'jellyfish' || stored === 'light') return stored;
    }
    return 'light';
  });

  useEffect(() => {
    try {
      localStorage.setItem('uai_theme', theme);
    } catch { /* ignore */ }
    if (typeof document !== 'undefined') {
      document.body.classList.remove('theme-dark', 'theme-light', 'theme-contrast', 'theme-jellyfish');
      document.body.classList.add(`theme-${theme}`);
      document.documentElement.setAttribute('data-theme', theme);
    }
  }, [theme]);

  const cycleTheme = () => {
    setTheme((t) => (t === 'light' ? 'dark' : t === 'dark' ? 'jellyfish' : 'light'));
  };

  // Timer calculations anchored to server tick
  const [now, setNow] = useState(() => Date.now());
  const anchor = state.timing?.localAnchor || now;
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);

  const remaining = Math.max(0, (state.timing?.remaining_seconds ?? 0) - (now - anchor) / 1000);
  const timeOver = state.timing?.started && remaining <= 0;

  // Load candidate paper with deterministic jumbling
  const loadPaper = useCallback(async () => {
    try {
      const res = await studentApi.mcqQuestions();
      setPaper(res);
      setQuestions(res.questions || []);
      setResponses(res.responses || {});
    } catch (err) {
      console.error('Failed to load MCQ paper:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPaper();
  }, [loadPaper]);

  // Fullscreen & Lockdown proctoring
  const handleThreshold = useCallback(() => {
    voiceAnnouncer.announceQuarantineLock();
    setState((prev) => ({ ...prev, is_locked: true, lock_reason: 'Automated lockdown: maximum proctoring violation threshold reached.' }));
  }, [setState]);

  useProctoring({
    enabled: state.status === 'ACTIVE' && !state.is_locked,
    onFullscreenChange: setIsFullscreen,
    onServerResult: (res) => {
      if (res?.is_locked) {
        setState((prev) => ({ ...prev, is_locked: true }));
      }
    },
    onThresholdExceeded: handleThreshold,
  });

  const reenterFs = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
      setIsFullscreen(true);
    } catch {
      // browser may block if not user gesture
    }
  };

  // Auto-submit when time expires
  const autoSubmitRef = useRef(false);
  useEffect(() => {
    if (timeOver && !autoSubmitRef.current && state.status === 'ACTIVE') {
      autoSubmitRef.current = true;
      studentApi.mcqSubmit('')
        .then((res) => {
          onSubmitted(res);
        })
        .catch(() => {
          // Retry or server will auto-seal
        });
    }
  }, [timeOver, state.status, onSubmitted]);

  // Track visited questions
  const goToQuestion = (idx) => {
    if (idx < 0 || idx >= questions.length) return;
    setVisited((prev) => new Set([...prev, idx]));
    setCurrentIdx(idx);
  };

  const currentQ = questions[currentIdx] || null;
  const currentResp = currentQ ? (responses[currentQ.id] || {}) : {};

  // Answer selection handler
  const handleSelectOption = useCallback(async (optionId) => {
    if (!currentQ || state.is_locked || timeOver) return;
    const nowIso = new Date().toISOString();
    let isMarked = false;
    setResponses((prev) => {
      const cur = prev[currentQ.id] || {};
      isMarked = !!cur.marked_review;
      return {
        ...prev,
        [currentQ.id]: {
          ...cur,
          selected: optionId,
          updated_at: nowIso,
        },
      };
    });

    try {
      await studentApi.mcqResponse(currentQ.id, optionId, isMarked);
    } catch (err) {
      console.error('Failed to auto-save MCQ response:', err);
    }
  }, [currentQ, state.is_locked, timeOver]);

  // Toggle Mark for Review
  const handleToggleReview = useCallback(async () => {
    if (!currentQ || state.is_locked || timeOver) return;
    const nowIso = new Date().toISOString();
    let selectedVal = null;
    let nextReview = false;
    setResponses((prev) => {
      const cur = prev[currentQ.id] || {};
      nextReview = !cur.marked_review;
      selectedVal = cur.selected || null;
      return {
        ...prev,
        [currentQ.id]: {
          ...cur,
          marked_review: nextReview,
          updated_at: nowIso,
        },
      };
    });

    try {
      await studentApi.mcqResponse(currentQ.id, selectedVal, nextReview);
    } catch (err) {
      console.error('Failed to save review status:', err);
    }
  }, [currentQ, state.is_locked, timeOver]);

  // Clear current response
  const handleClearResponse = useCallback(async () => {
    if (!currentQ || state.is_locked || timeOver) return;
    const nowIso = new Date().toISOString();
    let isMarked = false;
    setResponses((prev) => {
      const cur = prev[currentQ.id] || {};
      isMarked = !!cur.marked_review;
      return {
        ...prev,
        [currentQ.id]: {
          ...cur,
          selected: null,
          updated_at: nowIso,
        },
      };
    });

    try {
      await studentApi.mcqResponse(currentQ.id, null, isMarked);
    } catch (err) {
      console.error('Failed to clear response:', err);
    }
  }, [currentQ, state.is_locked, timeOver]);

  // Submission handler
  const handleSubmitConfirm = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    try {
      const res = await studentApi.mcqSubmit(finishPw);
      setShowSubmitModal(false);
      onSubmitted(res);
    } catch (err) {
      setSubmitError(err.message || 'Submission failed. Please verify the finish password.');
    } finally {
      setSubmitting(false);
    }
  };

  // Summary counts for palette & submission
  const totalCount = questions.length;
  let answeredCount = 0;
  let markedCount = 0;
  let notAnsweredCount = 0;
  let notVisitedCount = 0;

  questions.forEach((q, idx) => {
    const r = responses[q.id];
    if (r?.selected) {
      answeredCount++;
    }
    if (r?.marked_review) {
      markedCount++;
    }
    if (!r?.selected && visited.has(idx)) {
      notAnsweredCount++;
    }
    if (!visited.has(idx)) {
      notVisitedCount++;
    }
  });

  const isDark = theme === 'dark';
  const isJellyfish = theme === 'jellyfish';

  const mcqColors = {
    bg: isDark ? '#060608' : isJellyfish ? '#131421' : '#f8fafc',
    headerBg: isDark ? '#111015' : isJellyfish ? '#1b1c31' : '#ffffff',
    headerBorder: isDark ? '#26252e' : isJellyfish ? '#232541' : '#e2e8f0',
    text: isDark ? '#f3f4f6' : isJellyfish ? '#e2e8f0' : '#0f172a',
    muted: isDark ? '#9496a1' : isJellyfish ? '#94a3b8' : '#64748b',
    border: isDark ? '#26252e' : isJellyfish ? '#232541' : '#e2e8f0',
    cardBg: isDark ? '#111015' : isJellyfish ? '#1b1c31' : '#ffffff',
    optBg: isDark ? '#16151b' : isJellyfish ? '#1b1c31' : '#ffffff',
    optBorder: isDark ? '#26252e' : isJellyfish ? '#232541' : '#cbd5e1',
    optSelectedBg: isDark ? 'rgba(59, 130, 246, 0.15)' : isJellyfish ? 'rgba(0, 232, 198, 0.12)' : '#eff6ff',
    optSelectedBorder: isDark ? '#3b82f6' : isJellyfish ? '#00e8c6' : '#2563eb',
    optSelectedText: isDark ? '#60a5fa' : isJellyfish ? '#00e8c6' : '#1d4ed8',
    optLetterBg: isDark ? '#16151b' : isJellyfish ? '#232541' : '#f1f5f9',
    optLetterColor: isDark ? '#9496a1' : isJellyfish ? '#cbd5e1' : '#475569',
    codeBg: isDark ? '#060608' : isJellyfish ? '#131421' : '#f1f5f9',
    codeText: isDark ? '#f3f4f6' : isJellyfish ? '#e2e8f0' : '#0f172a',
    codeBorder: isDark ? '#26252e' : isJellyfish ? '#232541' : '#e2e8f0',
    paletteBg: isDark ? '#111015' : isJellyfish ? '#1b1c31' : '#ffffff',
    paletteLegendBg: isDark ? '#060608' : isJellyfish ? '#131421' : '#f8fafc',
    modalBg: isDark ? '#111015' : isJellyfish ? '#1b1c31' : '#ffffff',
    modalCardBg: isDark ? '#060608' : isJellyfish ? '#131421' : '#f1f5f9',
    modalBorder: isDark ? '#26252e' : isJellyfish ? '#232541' : '#e2e8f0',
    inputBg: isDark ? '#16151b' : isJellyfish ? '#131421' : '#ffffff',
    inputBorder: isDark ? '#26252e' : isJellyfish ? '#232541' : '#cbd5e1',
    inputText: isDark ? '#f3f4f6' : isJellyfish ? '#e2e8f0' : '#0f172a',
    timerBg: remaining < 300 ? 'rgba(239, 68, 68, 0.2)' : (isDark ? '#16151b' : isJellyfish ? '#131421' : '#f1f5f9'),
    timerBorder: remaining < 300 ? '#ef4444' : (isDark ? '#26252e' : isJellyfish ? '#232541' : '#cbd5e1'),
    timerColor: remaining < 300 ? '#ef4444' : (isDark ? '#60a5fa' : isJellyfish ? '#00e8c6' : '#0284c7'),
    accent: isDark ? '#3b82f6' : isJellyfish ? '#00e8c6' : '#0284c7',
  };

  if (loading && !paper) {
    return (
      <div className="stu-center">
        <div className="spinner" />
        <p style={{ marginTop: 12, color: 'var(--muted)' }}>Loading Examination Paper…</p>
      </div>
    );
  }

  return (
    <div className="mcq-view-container" style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: mcqColors.bg, color: mcqColors.text, overflow: 'hidden' }}>
      {/* Top Navigation Bar */}
      <header style={{
        height: 60,
        background: mcqColors.headerBg,
        borderBottom: `1px solid ${mcqColors.headerBorder}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 20px',
        flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <ExamLogo size={32} showText={false} />
          <div>
            <div style={{ fontWeight: 700, fontSize: '.95rem', color: mcqColors.text }}>
              {state.slot?.exam_title || 'Objective MCQ Examination'}
            </div>
            <div style={{ fontSize: '.75rem', color: mcqColors.muted }}>
              {branding?.institution_name ? `${branding.institution_name} · ` : ''}Set {state.assigned_set?.replace('SET_', '')} · {state.slot?.exam_lab_id}
            </div>
          </div>
        </div>

        {/* Real-time Countdown Timer */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '6px 14px',
          borderRadius: 20,
          background: mcqColors.timerBg,
          border: `1px solid ${mcqColors.timerBorder}`,
          color: mcqColors.timerColor,
          fontWeight: 700,
          fontSize: '1rem',
          letterSpacing: '0.04em'
        }}>
          <Clock size={16} />
          <span>{fmtTimer(remaining)}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            className="stu-btn stu-btn-ghost sm"
            onClick={cycleTheme}
            title={`Current: ${theme === 'dark' ? 'Dark' : theme === 'jellyfish' ? 'JellyFish' : 'Daylight'}. Click to cycle.`}
            style={{ fontSize: '0.74rem', padding: '4px 8px' }}
          >
            {theme === 'dark' ? <Moon size={13} color="#60a5fa" /> : theme === 'jellyfish' ? <Sparkles size={13} color="#a78bfa" /> : <Sun size={13} color="#f59e0b" />}
            {' '}{theme === 'dark' ? 'Dark' : theme === 'jellyfish' ? 'JellyFish' : 'Daylight'}
          </button>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 600, fontSize: '.88rem', color: mcqColors.text }}>{state.full_name}</div>
            <div className="mono" style={{ fontSize: '.75rem', color: mcqColors.muted }}>{state.roll_number}</div>
          </div>
          <button
            onClick={() => setShowSubmitModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: '#059669',
              color: '#ffffff',
              border: 'none',
              padding: '8px 16px',
              borderRadius: 6,
              fontWeight: 600,
              fontSize: '.85rem',
              cursor: 'pointer',
              boxShadow: '0 2px 4px rgba(5, 150, 105, 0.25)'
            }}
          >
            <Send size={14} /> Submit Exam
          </button>
        </div>
      </header>

      {/* Main Body: Left Question Box + Right Question Palette */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left Side: Question Area */}
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '24px 32px', overflowY: 'auto' }}>
          {currentQ ? (
            <div style={{ maxWidth: 840, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', flex: 1 }}>
              {/* Question Header Meta */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: `1px solid ${mcqColors.border}`, paddingBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '1.1rem', fontWeight: 700, color: mcqColors.accent }}>
                    Question {currentIdx + 1}
                  </span>
                  <span style={{ fontSize: '.8rem', color: mcqColors.muted }}>of {totalCount}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: '.8rem', color: '#10b981', fontWeight: 600 }}>
                    +{currentQ.points || 1} Mark{(currentQ.points || 1) > 1 ? 's' : ''}
                  </span>
                  {paper?.negative_marking && (
                    <span style={{ fontSize: '.8rem', color: '#f87171', fontWeight: 600 }}>
                      -{currentQ.negative_points || (Number(currentQ.points || 1) * Number(paper.negative_factor || 0.25))} Mark
                    </span>
                  )}
                  {currentResp.marked_review && (
                    <span style={{ background: '#8b5cf6', color: '#fff', fontSize: '.72rem', padding: '2px 8px', borderRadius: 10, fontWeight: 600 }}>
                      Marked for Review
                    </span>
                  )}
                </div>
              </div>

              {/* Question Text */}
              <div style={{ fontSize: '1.05rem', lineHeight: 1.6, fontWeight: 500, marginBottom: 16, color: mcqColors.text }}>
                {currentQ.question}
              </div>

              {/* Optional Code Snippet */}
              {currentQ.code_snippet && (
                <div style={{
                  background: mcqColors.codeBg,
                  border: `1px solid ${mcqColors.codeBorder}`,
                  borderRadius: 6,
                  padding: 14,
                  marginBottom: 20,
                  fontFamily: 'var(--font-mono, monospace)',
                  fontSize: '.88rem',
                  color: mcqColors.codeText,
                  whiteSpace: 'pre-wrap',
                  overflowX: 'auto'
                }}>
                  {currentQ.code_snippet}
                </div>
              )}

              {/* Options List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
                {(currentQ.options || []).map((opt, optIdx) => {
                  const isSelected = currentResp.selected === opt.id;
                  const displayLetter = String.fromCharCode(65 + optIdx);
                  return (
                    <div
                      key={opt.id || optIdx}
                      onClick={() => handleSelectOption(opt.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 14,
                        padding: '12px 18px',
                        borderRadius: 8,
                        background: isSelected ? mcqColors.optSelectedBg : mcqColors.optBg,
                        border: isSelected ? `2px solid ${mcqColors.optSelectedBorder}` : `1px solid ${mcqColors.optBorder}`,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '.85rem',
                        background: isSelected ? mcqColors.optSelectedBorder : mcqColors.optLetterBg,
                        color: isSelected ? (isDark ? '#131421' : '#ffffff') : mcqColors.optLetterColor
                      }}>
                        {displayLetter}
                      </div>
                      <div style={{ flex: 1, fontSize: '.95rem', color: isSelected ? mcqColors.optSelectedText : mcqColors.text, fontWeight: isSelected ? 600 : 400 }}>
                        {opt.text}
                      </div>
                      {isSelected && <CheckCircle2 size={18} color={mcqColors.optSelectedBorder} />}
                    </div>
                  );
                })}
              </div>

              {/* Question Bottom Action Bar */}
              <div style={{
                marginTop: 'auto',
                paddingTop: 16,
                borderTop: `1px solid ${mcqColors.border}`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    onClick={handleToggleReview}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      background: currentResp.marked_review ? '#8b5cf6' : (isDark ? '#232541' : '#f1f5f9'),
                      color: currentResp.marked_review ? '#ffffff' : (isDark ? '#e2e8f0' : '#334155'),
                      border: isDark ? 'none' : '1px solid #cbd5e1',
                      padding: '8px 14px',
                      borderRadius: 6,
                      fontSize: '.82rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    <Bookmark size={14} />
                    {currentResp.marked_review ? 'Unmark Review' : 'Mark for Review'}
                  </button>
                  {currentResp.selected && (
                    <button
                      onClick={handleClearResponse}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        background: 'transparent',
                        color: mcqColors.muted,
                        border: `1px solid ${mcqColors.border}`,
                        padding: '8px 14px',
                        borderRadius: 6,
                        fontSize: '.82rem',
                        cursor: 'pointer'
                      }}
                    >
                      <RotateCcw size={13} /> Clear Choice
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    onClick={() => goToQuestion(currentIdx - 1)}
                    disabled={currentIdx === 0}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      background: isDark ? '#1b1c31' : '#ffffff',
                      color: currentIdx === 0 ? mcqColors.muted : mcqColors.text,
                      border: `1px solid ${mcqColors.border}`,
                      padding: '8px 16px',
                      borderRadius: 6,
                      fontSize: '.85rem',
                      fontWeight: 600,
                      cursor: currentIdx === 0 ? 'not-allowed' : 'pointer'
                    }}
                  >
                    <ArrowLeft size={14} /> Previous
                  </button>
                  <button
                    onClick={() => goToQuestion(currentIdx + 1)}
                    disabled={currentIdx === totalCount - 1}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      background: '#2563eb',
                      color: '#ffffff',
                      border: 'none',
                      padding: '8px 18px',
                      borderRadius: 6,
                      fontSize: '.85rem',
                      fontWeight: 600,
                      cursor: currentIdx === totalCount - 1 ? 'not-allowed' : 'pointer'
                    }}
                  >
                    Next <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', margin: 'auto' }}>No question available.</div>
          )}
        </main>

        {/* Right Side: TCS iON Style Question Palette */}
        <aside style={{
          width: 320,
          background: mcqColors.paletteBg,
          borderLeft: `1px solid ${mcqColors.border}`,
          display: 'flex',
          flexDirection: 'column',
          padding: 18,
          flexShrink: 0
        }}>
          <div style={{ fontWeight: 700, fontSize: '.9rem', marginBottom: 12, color: mcqColors.text }}>
            Question Palette
          </div>

          {/* Palette Color Legend */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
            marginBottom: 16,
            background: mcqColors.paletteLegendBg,
            border: `1px solid ${mcqColors.border}`,
            padding: 10,
            borderRadius: 6,
            fontSize: '.74rem',
            color: mcqColors.muted
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 12, height: 12, borderRadius: 2, background: '#10b981' }} />
              <span>Answered ({answeredCount})</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 12, height: 12, borderRadius: 2, background: '#ef4444' }} />
              <span>Not Answered ({notAnsweredCount})</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 12, height: 12, borderRadius: 2, background: '#8b5cf6' }} />
              <span>Review ({markedCount})</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 12, height: 12, borderRadius: 2, background: isDark ? '#232541' : '#cbd5e1' }} />
              <span>Not Visited ({notVisitedCount})</span>
            </div>
          </div>

          {/* Palette Grid */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: 8,
            alignContent: 'start',
            paddingRight: 4
          }}>
            {questions.map((q, idx) => {
              const r = responses[q.id];
              const isSelected = r?.selected;
              const isMarked = r?.marked_review;
              const isCurr = idx === currentIdx;
              const hasVisited = visited.has(idx);

              let bg = isDark ? '#232541' : '#e2e8f0'; // default not visited
              let color = isDark ? '#cbd5e1' : '#475569';
              if (isMarked) {
                bg = '#8b5cf6';
                color = '#ffffff';
              } else if (isSelected) {
                bg = '#10b981';
                color = '#ffffff';
              } else if (hasVisited) {
                bg = '#ef4444';
                color = '#ffffff';
              }

              return (
                <button
                  key={q.id || idx}
                  onClick={() => goToQuestion(idx)}
                  style={{
                    height: 38,
                    borderRadius: 6,
                    border: isCurr ? `2px solid ${mcqColors.accent}` : 'none',
                    background: bg,
                    color: color,
                    fontWeight: 700,
                    fontSize: '.85rem',
                    cursor: 'pointer',
                    boxShadow: isCurr ? `0 0 8px ${isDark ? 'rgba(0, 232, 198, 0.4)' : 'rgba(37, 99, 235, 0.4)'}` : 'none',
                    transition: 'all 0.15s ease'
                  }}
                  title={`Question ${idx + 1}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Bottom Summary Action */}
          <div style={{ marginTop: 16, borderTop: `1px solid ${mcqColors.border}`, paddingTop: 14 }}>
            <button
              onClick={() => setShowSubmitModal(true)}
              style={{
                width: '100%',
                padding: '10px 0',
                background: '#059669',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                fontWeight: 700,
                fontSize: '.9rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                boxShadow: '0 2px 4px rgba(5, 150, 105, 0.25)'
              }}
            >
              <Send size={15} /> Final Submission
            </button>
          </div>
        </aside>
      </div>

      {/* Confirmation & Finish Password Modal */}
      {showSubmitModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }}>
          <div style={{
            background: mcqColors.modalBg,
            border: `1px solid ${mcqColors.modalBorder}`,
            borderRadius: 12,
            width: '90%',
            maxWidth: 480,
            padding: 24,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.25)',
            color: mcqColors.text
          }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '1.25rem', color: mcqColors.text, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Send size={20} color="#059669" /> Confirm Final Submission
            </h3>
            <p style={{ fontSize: '.88rem', color: mcqColors.muted, margin: '0 0 16px', lineHeight: 1.5 }}>
              Are you sure you want to end your examination? Once submitted, your answers cannot be altered.
            </p>

            {/* Candidate attempt breakdown */}
            <div style={{
              background: mcqColors.modalCardBg,
              border: `1px solid ${mcqColors.border}`,
              borderRadius: 8,
              padding: 14,
              marginBottom: 16,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 10,
              fontSize: '.85rem',
              color: mcqColors.text
            }}>
              <div>Total Questions: <b>{totalCount}</b></div>
              <div>Answered: <b style={{ color: '#059669' }}>{answeredCount}</b></div>
              <div>Unattempted: <b style={{ color: '#dc2626' }}>{totalCount - answeredCount}</b></div>
              <div>Marked Review: <b style={{ color: '#8b5cf6' }}>{markedCount}</b></div>
            </div>

            {submitError && (
              <div style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid #ef4444', color: '#dc2626', padding: '8px 12px', borderRadius: 6, fontSize: '.85rem', marginBottom: 14 }}>
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmitConfirm}>
              <div style={{ marginBottom: 18 }}>
                <label style={{ display: 'block', fontSize: '.82rem', fontWeight: 600, color: mcqColors.muted, marginBottom: 6 }}>
                  Invigilator Finish Password (if required):
                </label>
                <input
                  type="password"
                  placeholder="Enter finish password if given by proctor"
                  value={finishPw}
                  onChange={(e) => setFinishPw(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 6,
                    background: mcqColors.inputBg,
                    border: `1px solid ${mcqColors.inputBorder}`,
                    color: mcqColors.inputText,
                    fontFamily: 'monospace'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setShowSubmitModal(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 6,
                    background: 'transparent',
                    border: `1px solid ${mcqColors.border}`,
                    color: mcqColors.muted,
                    cursor: 'pointer'
                  }}
                >
                  Return to Exam
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '8px 18px',
                    borderRadius: 6,
                    background: '#059669',
                    border: 'none',
                    color: '#ffffff',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {submitting ? 'Sealing…' : 'Yes, Submit Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Live Warning / Proctor Message Modal Dialog Overlay */}
      {activeWarning && (
        <div className="ovl ovl-red" style={{ zIndex: 10000 }}>
          <div className="ovl-card" style={{ borderColor: '#ef4444', maxWidth: 540, background: '#1c1917', textAlign: 'center', padding: '24px 28px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, marginBottom: 12 }}>
              <ExamLogo size={46} showText={true} />
              <div style={{ fontSize: 16, fontWeight: 700, color: '#f8fafc', marginTop: 4 }}>
                {state.slot?.institution_name || 'Universal AI University'}
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#93c5fd' }}>
                {state.slot?.exam_title || state.slot?.exam_lab_id || 'Online Examination System'}
              </div>
            </div>
            <ShieldAlert size={50} color="#f87171" style={{ margin: '8px auto' }} />
            <h2 style={{ color: '#fef2f2', fontSize: 20, fontWeight: 800, margin: '6px 0' }}>
              {activeWarning.is_warning ? 'OFFICIAL PROCTOR WARNING' : 'PROCTOR NOTIFICATION'}
            </h2>
            <div style={{
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              borderRadius: 8,
              padding: '14px 18px',
              margin: '14px 0',
              color: '#fee2e2',
              fontSize: 15,
              lineHeight: 1.5,
              textAlign: 'left',
            }}>
              <div style={{ fontSize: 12, color: '#fca5a5', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                Message from {activeWarning.sender || 'Invigilator'}
              </div>
              <div style={{ fontWeight: 600, color: '#ffffff' }}>{activeWarning.message}</div>
            </div>
            <p style={{ color: '#fca5a5', fontSize: 13, marginBottom: 18 }}>
              Please review the notice above. Adhere strictly to invigilation guidelines during the examination.
            </p>
            <button
              className="stu-btn stu-btn-danger"
              style={{
                width: '100%',
                padding: '13px 18px',
                fontSize: 15,
                fontWeight: 700,
                background: '#dc2626',
                color: '#ffffff',
                border: '1px solid #b91c1c',
                cursor: 'pointer',
                borderRadius: 8,
              }}
              onClick={onDismissWarning}
            >
              Continue Examination
            </button>
          </div>
        </div>
      )}

      {/* Lockdown overlay for security events & tab switches */}
      <LockdownOverlay
        state={state}
        isFullscreen={isFullscreen}
        connected={connected}
        disconnectedSecs={0}
        agentOnline={agentOnline}
        timeOver={timeOver}
        onReenterFullscreen={reenterFs}
        onResumeViva={() => {}}
        onUnlocked={(cand) => setState((s) => ({ ...s, is_locked: false, lock_reason: '', violation_points: 0 }))}
      />
    </div>
  );
}

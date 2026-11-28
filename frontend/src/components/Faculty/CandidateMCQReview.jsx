import React, { useState, useMemo } from 'react';
import {
  CheckCircle2, XCircle, Bookmark,
  Check, Copy, ListChecks
} from 'lucide-react';

export default function CandidateMCQReview({ candidate, mcqPaper, submission, evaluation: evaluationProp, slot: _slot, timing: _timing }) {
  const [activeSection, setActiveSection] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL'); // ALL, CORRECT, INCORRECT, UNANSWERED, REVIEW
  const [copiedCodeId, setCopiedCodeId] = useState(null);

  const rawPreview = submission?.layer1_preview;
  const parsedPreview = useMemo(() => {
    if (!rawPreview) return null;
    if (typeof rawPreview === 'object') return rawPreview;
    try {
      return JSON.parse(rawPreview);
    } catch {
      return null;
    }
  }, [rawPreview]);

  const candResponses = candidate?.mcq_responses;
  const prevResponses = parsedPreview?.mcq_responses;
  const responses = useMemo(
    () => candResponses || prevResponses || {},
    [candResponses, prevResponses]
  );
  const evaluation = useMemo(() => {
    let ev = evaluationProp || submission?.evaluation || parsedPreview?.evaluation || candidate?.evaluation || null;
    if (typeof ev === 'string') {
      try { ev = JSON.parse(ev); } catch { ev = null; }
    }
    if (!ev && submission && submission.score !== undefined && submission.score !== null) {
      const maxS = Number(submission.max_score || 0);
      const sc = Number(submission.score || 0);
      ev = {
        score: sc,
        max_score: maxS,
        percentage: maxS > 0 ? Math.round((sc / maxS) * 10000) / 100 : 0,
      };
    }
    return ev || {};
  }, [evaluationProp, submission, parsedPreview, candidate?.evaluation]);
  const paperQuestions = mcqPaper?.questions;
  const questions = useMemo(() => paperQuestions || [], [paperQuestions]);
  const sections = mcqPaper?.sections || [];

  const isEvaluated = Boolean(evaluation && evaluation.score !== undefined && evaluation.score !== null);

  // Calculate quick stats
  const totalQuestions = questions.length;
  let attemptedCount = 0;
  let reviewCount = 0;
  let correctCount = evaluation?.correct ?? 0;
  let incorrectCount = evaluation?.incorrect ?? 0;
  let unansweredCount = evaluation?.unanswered ?? 0;

  questions.forEach((q) => {
    const resp = responses[q.id];
    const hasSelection = resp && (
      (Array.isArray(resp.selected) && resp.selected.length > 0) ||
      (Array.isArray(resp.selected_options) && resp.selected_options.length > 0) ||
      (typeof resp.selected === 'string' && resp.selected.trim() !== '')
    );
    if (hasSelection) attemptedCount++;
    if (resp?.marked_review) reviewCount++;
  });

  if (!isEvaluated) {
    unansweredCount = Math.max(0, totalQuestions - attemptedCount);
  }

  // Filter questions
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      // Section filter
      const qSec = q.section || q.section_name || 'Section A';
      if (activeSection !== 'ALL' && qSec !== activeSection) return false;

      // Status filter
      const resp = responses[q.id];
      const hasSelection = resp && (
        (Array.isArray(resp.selected) && resp.selected.length > 0) ||
        (Array.isArray(resp.selected_options) && resp.selected_options.length > 0) ||
        (typeof resp.selected === 'string' && resp.selected.trim() !== '')
      );

      if (filterStatus === 'REVIEW') {
        return Boolean(resp?.marked_review);
      }
      if (filterStatus === 'UNANSWERED') {
        return !hasSelection;
      }

      if (isEvaluated) {
        // Find evaluated item if present
        let isCorrect = false;
        const correctSet = new Set(
          Array.isArray(q.correct_options) && q.correct_options.length
            ? q.correct_options.map((x) => String(x).trim().toUpperCase())
            : (q.correct_option ? String(q.correct_option).split(',').map((x) => x.trim().toUpperCase()) : ['A'])
        );

        let candSet = new Set();
        if (resp) {
          const sel = resp.selected || resp.selected_options;
          if (Array.isArray(sel)) {
            sel.forEach((x) => candSet.add(String(x).trim().toUpperCase()));
          } else if (typeof sel === 'string' && sel.trim()) {
            sel.split(',').forEach((x) => candSet.add(x.trim().toUpperCase()));
          }
        }

        if (candSet.size > 0 && Array.from(candSet).every((x) => correctSet.has(x)) && candSet.size === correctSet.size) {
          isCorrect = true;
        }

        if (filterStatus === 'CORRECT') return isCorrect;
        if (filterStatus === 'INCORRECT') return hasSelection && !isCorrect;
      } else {
        if (filterStatus === 'ANSWERED') return hasSelection;
      }

      return true;
    });
  }, [questions, responses, activeSection, filterStatus, isEvaluated]);

  const copyCode = (id, code) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  const scrollToQuestion = (qid) => {
    const el = document.getElementById(`mcq-q-${qid}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  if (questions.length === 0) {
    return (
      <div style={{ padding: '32px 20px', textAlign: 'center', color: '#64748b' }}>
        <ListChecks size={42} style={{ margin: '0 auto 12px', opacity: 0.5 }} />
        <h3 style={{ margin: '0 0 6px', fontSize: '1.05rem', color: '#1e293b' }}>No MCQ Questions Found</h3>
        <p style={{ margin: 0, fontSize: '.88rem' }}>
          No questions have been configured for set <strong>{candidate?.assigned_set || 'SET_A'}</strong> in this slot.
        </p>
      </div>
    );
  }

  return (
    <div className="candidate-mcq-review" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', background: '#f8fafc' }}>
      {/* Top Scorecard & Stats Banner */}
      <div style={{ padding: '14px 18px', background: '#ffffff', borderBottom: '1px solid #e2e8f0', flexShrink: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
                MCQ Response Sheet — {candidate?.assigned_set || 'SET_A'}
              </h3>
              <span style={{
                fontSize: '.72rem',
                fontWeight: 600,
                padding: '2px 8px',
                borderRadius: 4,
                background: isEvaluated ? '#dcfce7' : '#e0f2fe',
                color: isEvaluated ? '#15803d' : '#0369a1',
              }}>
                {isEvaluated ? 'Evaluated & Graded' : 'Live / In-Progress'}
              </span>
            </div>
            <div style={{ fontSize: '.78rem', color: '#64748b', marginTop: 2 }}>
              Candidate: <strong style={{ color: '#334155' }}>{candidate?.full_name}</strong> ({candidate?.roll_number})
            </div>
          </div>

          {/* Score Badge */}
          {isEvaluated && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              background: '#f1f5f9',
              padding: '6px 14px',
              borderRadius: 8,
              border: '1px solid #cbd5e1'
            }}>
              <div>
                <div style={{ fontSize: '.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Auto Score</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#16a34a' }}>
                  {evaluation.score} <span style={{ fontSize: '.85rem', fontWeight: 500, color: '#64748b' }}>/ {evaluation.max_score}</span>
                </div>
              </div>
              <div style={{ width: 1, height: 28, background: '#cbd5e1' }} />
              <div>
                <div style={{ fontSize: '.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Percentage</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#2563eb' }}>
                  {evaluation.percentage}%
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Metrics Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8 }}>
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6, padding: '6px 10px' }}>
            <div style={{ fontSize: '.7rem', color: '#64748b', fontWeight: 600 }}>Total Questions</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>{totalQuestions}</div>
          </div>
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6, padding: '6px 10px' }}>
            <div style={{ fontSize: '.7rem', color: '#64748b', fontWeight: 600 }}>Attempted</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#2563eb' }}>{attemptedCount}</div>
          </div>
          {isEvaluated ? (
            <>
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, padding: '6px 10px' }}>
                <div style={{ fontSize: '.7rem', color: '#166534', fontWeight: 600 }}>Correct</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#16a34a' }}>{correctCount}</div>
              </div>
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, padding: '6px 10px' }}>
                <div style={{ fontSize: '.7rem', color: '#991b1b', fontWeight: 600 }}>Incorrect</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#dc2626' }}>{incorrectCount}</div>
              </div>
            </>
          ) : (
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6, padding: '6px 10px' }}>
              <div style={{ fontSize: '.7rem', color: '#64748b', fontWeight: 600 }}>Unanswered</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#64748b' }}>{unansweredCount}</div>
            </div>
          )}
          {reviewCount > 0 && (
            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 6, padding: '6px 10px' }}>
              <div style={{ fontSize: '.7rem', color: '#92400e', fontWeight: 600 }}>For Review</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#d97706' }}>{reviewCount}</div>
            </div>
          )}
          {isEvaluated && Number(evaluation.negative_deductions || 0) > 0 && (
            <div style={{ background: '#fdf2f8', border: '1px solid #fbcfe8', borderRadius: 6, padding: '6px 10px' }}>
              <div style={{ fontSize: '.7rem', color: '#9d174d', fontWeight: 600 }}>Deductions</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#db2777' }}>-{evaluation.negative_deductions}</div>
            </div>
          )}
        </div>
      </div>

      {/* Filter and Section Bar */}
      <div style={{ padding: '8px 18px', background: '#f1f5f9', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, flexShrink: 0 }}>
        {/* Sections */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Section:</span>
          <button
            type="button"
            className="f-btn sm"
            style={{
              fontSize: '.75rem',
              padding: '2px 8px',
              borderRadius: 4,
              background: activeSection === 'ALL' ? '#2563eb' : '#ffffff',
              color: activeSection === 'ALL' ? '#ffffff' : '#475569',
              borderColor: activeSection === 'ALL' ? '#1d4ed8' : '#cbd5e1',
            }}
            onClick={() => setActiveSection('ALL')}
          >
            All ({totalQuestions})
          </button>
          {sections.map((sec) => (
            <button
              key={sec.name}
              type="button"
              className="f-btn sm"
              style={{
                fontSize: '.75rem',
                padding: '2px 8px',
                borderRadius: 4,
                background: activeSection === sec.name ? '#2563eb' : '#ffffff',
                color: activeSection === sec.name ? '#ffffff' : '#475569',
                borderColor: activeSection === sec.name ? '#1d4ed8' : '#cbd5e1',
              }}
              onClick={() => setActiveSection(sec.name)}
            >
              {sec.name} ({sec.total_questions ?? sec.questions_count ?? 0})
            </button>
          ))}
        </div>

        {/* Status Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Filter:</span>
          {['ALL', ...(isEvaluated ? ['CORRECT', 'INCORRECT'] : ['ANSWERED']), 'UNANSWERED', 'REVIEW'].map((st) => (
            <button
              key={st}
              type="button"
              className="f-btn sm"
              style={{
                fontSize: '.75rem',
                padding: '2px 8px',
                borderRadius: 4,
                background: filterStatus === st ? '#334155' : '#ffffff',
                color: filterStatus === st ? '#ffffff' : '#64748b',
                borderColor: filterStatus === st ? '#1e293b' : '#cbd5e1',
              }}
              onClick={() => setFilterStatus(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area: Palette Sidebar + Question List */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Question Palette Sidebar */}
        <div style={{ width: 140, borderRight: '1px solid #e2e8f0', background: '#ffffff', overflowY: 'auto', padding: 12, flexShrink: 0 }}>
          <div style={{ fontSize: '.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 8 }}>
            Palette
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            {questions.map((q, idx) => {
              const resp = responses[q.id];
              const hasSelection = resp && (
                (Array.isArray(resp.selected) && resp.selected.length > 0) ||
                (Array.isArray(resp.selected_options) && resp.selected_options.length > 0) ||
                (typeof resp.selected === 'string' && resp.selected.trim() !== '')
              );
              const isReview = Boolean(resp?.marked_review);

              let bg = '#f1f5f9';
              let textCol = '#475569';
              let border = '#cbd5e1';

              if (isEvaluated) {
                const correctSet = new Set(
                  Array.isArray(q.correct_options) && q.correct_options.length
                    ? q.correct_options.map((x) => String(x).trim().toUpperCase())
                    : (q.correct_option ? String(q.correct_option).split(',').map((x) => x.trim().toUpperCase()) : ['A'])
                );

                let candSet = new Set();
                if (resp) {
                  const sel = resp.selected || resp.selected_options;
                  if (Array.isArray(sel)) {
                    sel.forEach((x) => candSet.add(String(x).trim().toUpperCase()));
                  } else if (typeof sel === 'string' && sel.trim()) {
                    sel.split(',').forEach((x) => candSet.add(x.trim().toUpperCase()));
                  }
                }

                if (candSet.size > 0) {
                  if (Array.from(candSet).every((x) => correctSet.has(x)) && candSet.size === correctSet.size) {
                    bg = '#dcfce7';
                    textCol = '#15803d';
                    border = '#86efac';
                  } else {
                    bg = '#fee2e2';
                    textCol = '#b91c1c';
                    border = '#fca5a5';
                  }
                }
              } else if (hasSelection) {
                bg = '#dbeafe';
                textCol = '#1d4ed8';
                border = '#93c5fd';
              }

              if (isReview) {
                border = '#f59e0b';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => scrollToQuestion(q.id)}
                  style={{
                    height: 32,
                    fontSize: '.78rem',
                    fontWeight: 700,
                    borderRadius: 4,
                    background: bg,
                    color: textCol,
                    border: `1.5px solid ${border}`,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative'
                  }}
                  title={`Question ${idx + 1}${isReview ? ' (Marked for review)' : ''}`}
                >
                  {idx + 1}
                  {isReview && (
                    <span style={{
                      position: 'absolute',
                      top: 1,
                      right: 1,
                      width: 5,
                      height: 5,
                      borderRadius: '50%',
                      background: '#d97706'
                    }} />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Questions Detail List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
          {filteredQuestions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
              No questions match the selected filter.
            </div>
          ) : (
            filteredQuestions.map((q, idx) => {
              const resp = responses[q.id];
              const isReview = Boolean(resp?.marked_review);

              // Parse candidate selection
              let candSelected = [];
              if (resp) {
                const sel = resp.selected || resp.selected_options;
                if (Array.isArray(sel)) {
                  candSelected = sel.map((x) => String(x).trim().toUpperCase());
                } else if (typeof sel === 'string' && sel.trim()) {
                  candSelected = sel.split(',').map((x) => x.trim().toUpperCase());
                }
              }

              // Parse correct keys
              const correctList = Array.isArray(q.correct_options) && q.correct_options.length
                ? q.correct_options.map((x) => String(x).trim().toUpperCase())
                : (q.correct_option ? String(q.correct_option).split(',').map((x) => x.trim().toUpperCase()) : ['A']);

              const isMulti = Boolean(q.multiple_choice) || correctList.length > 1;

              // Check if candidate answered correctly
              const candSet = new Set(candSelected);
              const corrSet = new Set(correctList);
              const hasSelection = candSelected.length > 0;
              const isCorrect = isEvaluated && hasSelection && candSet.size === corrSet.size && Array.from(candSet).every((x) => corrSet.has(x));

              return (
                <div
                  key={q.id}
                  id={`mcq-q-${q.id}`}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: 8,
                    padding: 16,
                    marginBottom: 16,
                    boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                  }}
                >
                  {/* Question Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '.88rem', fontWeight: 800, color: '#0f172a' }}>
                        Q{idx + 1}.
                      </span>
                      <span style={{ fontSize: '.72rem', background: '#f1f5f9', color: '#475569', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}>
                        {q.section || q.section_name || 'Section A'}
                      </span>
                      {q.choice_group && (
                        <span style={{ fontSize: '.72rem', background: '#fef3c7', color: '#b45309', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}>
                          OR Group: {q.choice_group}
                        </span>
                      )}
                      {isMulti && (
                        <span style={{ fontSize: '.72rem', background: '#e0e7ff', color: '#4338ca', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}>
                          Multiple Choice
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: '.75rem', fontWeight: 700, color: '#0284c7' }}>
                        +{Number(q.points || 1).toFixed(1)} pts
                      </span>
                      {Number(q.negative_points || 0) > 0 && (
                        <span style={{ fontSize: '.75rem', fontWeight: 700, color: '#ef4444' }}>
                          -{Number(q.negative_points).toFixed(2)}
                        </span>
                      )}
                      {isReview && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: '.72rem', background: '#fef3c7', color: '#b45309', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}>
                          <Bookmark size={12} /> Marked for Review
                        </span>
                      )}
                      {isEvaluated && (
                        hasSelection ? (
                          isCorrect ? (
                            <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '.72rem', background: '#dcfce7', color: '#15803d', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>
                              <CheckCircle2 size={13} /> Correct (+{q.points || 1})
                            </span>
                          ) : (
                            <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '.72rem', background: '#fee2e2', color: '#b91c1c', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>
                              <XCircle size={13} /> Incorrect {Number(q.negative_points || 0) > 0 ? `(-${q.negative_points})` : '(0)'}
                            </span>
                          )
                        ) : (
                          <span style={{ fontSize: '.72rem', background: '#f1f5f9', color: '#64748b', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}>
                            Unanswered (0)
                          </span>
                        )
                      )}
                    </div>
                  </div>

                  {/* Question Text */}
                  <div style={{ fontSize: '.95rem', lineHeight: 1.55, fontWeight: 500, color: '#1e293b', marginBottom: 12 }}>
                    {q.question}
                  </div>

                  {/* Code Snippet if present */}
                  {q.code_snippet && (
                    <div style={{ marginBottom: 12, borderRadius: 6, overflow: 'hidden', border: '1px solid #334155', background: '#0f172a' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 10px', background: '#1e293b', borderBottom: '1px solid #334155' }}>
                        <span style={{ fontSize: '.72rem', color: '#94a3b8', fontFamily: 'monospace' }}>Snippet</span>
                        <button
                          type="button"
                          onClick={() => copyCode(q.id, q.code_snippet)}
                          style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: '.72rem' }}
                        >
                          {copiedCodeId === q.id ? <Check size={12} color="#4ade80" /> : <Copy size={12} />}
                          {copiedCodeId === q.id ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                      <pre style={{ margin: 0, padding: 10, fontSize: '.82rem', color: '#e2e8f0', fontFamily: 'monospace', overflowX: 'auto', whiteSpace: 'pre' }}>
                        {q.code_snippet}
                      </pre>
                    </div>
                  )}

                  {/* Options */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {(q.options || []).map((opt) => {
                      const optLetter = String(opt.id || 'A').toUpperCase();
                      const isCandidateChoice = candSelected.includes(optLetter);
                      const isOfficialCorrect = correctList.includes(optLetter);

                      let optBg = '#ffffff';
                      let optBorder = '#e2e8f0';
                      let optText = '#334155';

                      if (isCandidateChoice && isOfficialCorrect) {
                        optBg = '#f0fdf4';
                        optBorder = '#86efac';
                        optText = '#166534';
                      } else if (isCandidateChoice && !isOfficialCorrect) {
                        optBg = '#fef2f2';
                        optBorder = '#fca5a5';
                        optText = '#991b1b';
                      } else if (!isCandidateChoice && isOfficialCorrect) {
                        optBg = '#f0fdf4';
                        optBorder = '#bbf7d0';
                        optText = '#166534';
                      }

                      return (
                        <div
                          key={optLetter}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 12px',
                            borderRadius: 6,
                            background: optBg,
                            border: `1.5px solid ${optBorder}`,
                            gap: 10
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
                            <div style={{
                              width: 24,
                              height: 24,
                              borderRadius: 4,
                              background: isCandidateChoice ? (isOfficialCorrect ? '#16a34a' : '#dc2626') : (isOfficialCorrect ? '#bbf7d0' : '#f1f5f9'),
                              color: isCandidateChoice ? '#ffffff' : (isOfficialCorrect ? '#166534' : '#475569'),
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '.8rem',
                              fontWeight: 700,
                              flexShrink: 0
                            }}>
                              {optLetter}
                            </div>
                            <div style={{ fontSize: '.88rem', color: optText, fontWeight: isCandidateChoice || isOfficialCorrect ? 600 : 400 }}>
                              {opt.text}
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {isCandidateChoice && (
                              <span style={{
                                fontSize: '.72rem',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: 4,
                                background: isOfficialCorrect ? '#dcfce7' : '#fee2e2',
                                color: isOfficialCorrect ? '#15803d' : '#b91c1c'
                              }}>
                                Candidate's Answer
                              </span>
                            )}
                            {isOfficialCorrect && (
                              <span style={{
                                fontSize: '.72rem',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: 4,
                                background: '#dcfce7',
                                color: '#15803d',
                                border: '1px solid #86efac'
                              }}>
                                Correct Key ✓
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

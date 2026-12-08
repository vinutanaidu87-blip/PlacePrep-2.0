import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Clock, Play, RotateCcw, XCircle } from 'lucide-react';
import { api } from '../lib/api';
import type { AptitudeAttempt, AptitudeCategory, AptitudeQuestion, ReadinessBreakdown } from '../types';

interface AptitudeViewProps {
  questions: AptitudeQuestion[];
  attempts: AptitudeAttempt[];
  initialFilter?: string;
  onAttemptSaved: (attempt: AptitudeAttempt, readiness: ReadinessBreakdown) => void;
}

type CategoryTab = 'Mixed' | AptitudeCategory;

export const AptitudeView: React.FC<AptitudeViewProps> = ({
  questions,
  attempts,
  initialFilter,
  onAttemptSaved,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryTab>(() => {
    if (
      initialFilter === 'Quantitative' ||
      initialFilter === 'Logical' ||
      initialFilter === 'Verbal'
    ) {
      return initialFilter;
    }
    return 'Mixed';
  });
  const [questionCount, setQuestionCount] = useState<number>(6);
  const [quizActive, setQuizActive] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<AptitudeQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [totalDurationSec, setTotalDurationSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reviewResult, setReviewResult] = useState<{
    attempt: AptitudeAttempt;
    results: {
      questionId: string;
      selectedIndex: number | null;
      correctIndex: number;
      isCorrect: boolean;
      explanation: string;
    }[];
  } | null>(null);

  useEffect(() => {
    if (!quizActive) return;
    if (secondsLeft <= 0) {
      void handleSubmitQuiz();
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizActive, secondsLeft]);

  const filteredPool = useMemo(() => {
    if (selectedCategory === 'Mixed') return questions;
    return questions.filter((q) => q.category === selectedCategory);
  }, [questions, selectedCategory]);

  const startQuiz = () => {
    setError(null);
    setReviewResult(null);
    const pool = [...filteredPool];
    const count = Math.min(questionCount, pool.length);
    const chosen = pool.slice(0, count);
    const duration = count * 60; // 1 min per question
    setQuizQuestions(chosen);
    setCurrentIdx(0);
    setAnswers({});
    setTotalDurationSec(duration);
    setSecondsLeft(duration);
    setQuizActive(true);
  };

  const handleSubmitQuiz = async () => {
    if (!quizActive || submitting) return;
    setSubmitting(true);
    setError(null);
    const timeTaken = Math.max(1, totalDurationSec - secondsLeft);
    try {
      const payload = {
        category: selectedCategory,
        timeTakenSec: timeTaken,
        answers: quizQuestions.map((q) => ({
          questionId: q.id,
          selectedIndex: answers[q.id] ?? null,
        })),
      };
      const res = await api.submitAptitudeAttempt(payload);
      setQuizActive(false);
      setReviewResult({ attempt: res.attempt, results: res.results });
      onAttemptSaved(res.attempt, res.readiness);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit test.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const historyChartData = [...attempts]
    .slice(0, 7)
    .reverse()
    .map((a, idx) => ({
      name: `#${idx + 1} ${a.category.slice(0, 5)}`,
      score: a.scorePercent,
    }));

  const currentQuestion = quizQuestions[currentIdx];

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Aptitude Practice & Timed Tests</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Master Quantitative Aptitude, Logical Reasoning, and Verbal Ability with timed exams and detailed explanations.
          </p>
        </div>

        {!quizActive && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['Mixed', 'Quantitative', 'Logical', 'Verbal'] as CategoryTab[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <select
              aria-label="Number of questions"
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg"
            >
              <option value={5}>5 Questions (5m)</option>
              <option value={8}>8 Questions (8m)</option>
              <option value={12}>12 Questions (12m)</option>
            </select>

            <button
              type="button"
              onClick={startQuiz}
              disabled={filteredPool.length === 0}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Start Timed Test</span>
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Active Quiz Interface */}
      {quizActive && currentQuestion && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="text-xs font-medium text-slate-500">
                Question {currentIdx + 1} of {quizQuestions.length} · {currentQuestion.category} ·{' '}
                {currentQuestion.topic} · {currentQuestion.difficulty}
              </div>
              <div
                className={`flex items-center gap-1.5 text-sm font-mono font-bold tabular-nums ${
                  secondsLeft < 60 ? 'text-red-600' : 'text-blue-700'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>{formatTimer(secondsLeft)}</span>
              </div>
            </div>

            <div className="text-base font-medium text-slate-900 leading-relaxed whitespace-pre-line">
              {currentQuestion.question}
            </div>

            <div className="space-y-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const selected = answers[currentQuestion.id] === idx;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }))
                    }
                    className={`w-full text-left px-4 py-3 text-sm rounded-xl border transition-colors flex items-center gap-3 cursor-pointer ${
                      selected
                        ? 'bg-blue-50 border-blue-600 text-blue-950 font-medium'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <span className="w-6 h-6 rounded-md bg-slate-100 text-slate-700 font-mono text-xs flex items-center justify-center shrink-0">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg cursor-pointer"
              >
                Previous
              </button>

              <div className="flex items-center gap-2.5">
                {currentIdx < quizQuestions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => i + 1)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                  >
                    Next Question
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmitQuiz}
                    className="px-5 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 disabled:opacity-60 rounded-lg cursor-pointer"
                  >
                    {submitting ? 'Scoring...' : 'Submit Assessment'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Question Palette */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Question Navigator</h2>
            <div className="grid grid-cols-5 gap-2">
              {quizQuestions.map((q, idx) => {
                const answered = answers[q.id] !== undefined;
                const active = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : answered
                        ? 'border-violet-300 bg-violet-50 text-violet-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span>
                Answered: <strong className="font-mono text-slate-900">{Object.keys(answers).length}</strong> /{' '}
                {quizQuestions.length}
              </span>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitQuiz}
                className="text-violet-700 font-semibold hover:underline cursor-pointer"
              >
                Finish Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Results & Explanations View */}
      {!quizActive && reviewResult && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="text-xs font-semibold text-violet-700">
                Assessment Completed · {reviewResult.attempt.category}
              </div>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                Score: {reviewResult.attempt.correctCount} / {reviewResult.attempt.totalQuestions} (
                <span className="font-mono tabular-nums text-blue-600">
                  {reviewResult.attempt.scorePercent}%
                </span>
                )
              </h2>
              <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                Completed in {reviewResult.attempt.timeTakenSec}s
              </p>
            </div>
            <button
              type="button"
              onClick={startQuiz}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retake Test</span>
            </button>
          </div>

          <div className="divide-y divide-slate-200">
            {quizQuestions.map((q, idx) => {
              const res = reviewResult.results.find((r) => r.questionId === q.id);
              const isCorrect = res?.isCorrect ?? false;
              return (
                <div key={q.id} className="py-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="text-sm font-semibold text-slate-900">
                      {idx + 1}. {q.question}
                    </div>
                    <span
                      className={`text-xs font-semibold flex items-center gap-1 shrink-0 ${
                        isCorrect ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Correct</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" />
                          <span>Incorrect</span>
                        </>
                      )}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                    <span>
                      Your answer:{' '}
                      <strong>
                        {res?.selectedIndex !== null && res?.selectedIndex !== undefined
                          ? q.options[res.selectedIndex]
                          : 'Skipped'}
                      </strong>
                    </span>
                    <span>
                      Correct answer: <strong className="text-emerald-700">{q.options[q.correctIndex]}</strong>
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                    <strong>Explanation:</strong> {q.explanation}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* History & Question Bank Overview when idle */}
      {!quizActive && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-base font-bold text-slate-900">Recent Test Performance</h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Score percentage across your latest attempts
            </p>
            <div className="h-56 w-full">
              {historyChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={historyChartData} margin={{ top: 5, right: 10, left: -18, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="score" fill="#6d28d9" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  Start your first timed aptitude test above to record scores.
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-base font-bold text-slate-900">
              Available Question Bank ({filteredPool.length} questions)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Filter by Quantitative, Logical, or Verbal above
            </p>
            <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto pr-1">
              {filteredPool.map((q) => (
                <div key={q.id} className="py-2.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 truncate">{q.question}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {q.category} · {q.topic} · {q.difficulty}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

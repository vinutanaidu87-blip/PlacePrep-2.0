import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, MessageSquare, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import type {
  MockInterviewFeedback,
  MockInterviewQuestion,
  ReadinessBreakdown,
} from '../types';

interface MockInterviewViewProps {
  questions: MockInterviewQuestion[];
  feedbacks: MockInterviewFeedback[];
  onFeedbackSaved: (
    feedback: MockInterviewFeedback,
    readiness: ReadinessBreakdown
  ) => void;
}

type InterviewTab = 'All' | 'Technical' | 'HR' | 'Company-Specific';

export const MockInterviewView: React.FC<MockInterviewViewProps> = ({
  questions,
  feedbacks,
  onFeedbackSaved,
}) => {
  const [categoryTab, setCategoryTab] = useState<InterviewTab>('All');
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>(questions[0]?.id || '');
  const [answerText, setAnswerText] = useState('');
  const [showSample, setShowSample] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latestFeedback, setLatestFeedback] = useState<MockInterviewFeedback | null>(
    feedbacks[0] ?? null
  );

  const filteredQuestions = useMemo(() => {
    if (categoryTab === 'All') return questions;
    return questions.filter((q) => q.category === categoryTab);
  }, [questions, categoryTab]);

  const activeQuestion =
    filteredQuestions.find((q) => q.id === selectedQuestionId) ??
    filteredQuestions[0] ??
    questions[0];

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuestion) return;
    setError(null);
    setEvaluating(true);
    try {
      const res = await api.evaluateInterview({
        questionId: activeQuestion.id,
        answerText,
      });
      setLatestFeedback(res.feedback);
      onFeedbackSaved(res.feedback, res.readiness);
      setAnswerText('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not evaluate interview answer.'
      );
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src="/src/assets/images/mentor_interview_avatar_1796725452119.jpg"
            alt="Interview Panelist"
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
          />
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Mock Interview & Company-Specific Prep
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Practice Technical, HR, and company-specific rounds with sample answers and Gemini AI panelist feedback.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto">
          {(['All', 'Technical', 'HR', 'Company-Specific'] as InterviewTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setCategoryTab(tab);
                setShowSample(false);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                categoryTab === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Question List */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="px-2 py-1 text-xs font-semibold text-slate-500">
            Select Prompt ({filteredQuestions.length})
          </div>
          <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
            {filteredQuestions.map((q) => {
              const active = activeQuestion?.id === q.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setSelectedQuestionId(q.id);
                    setShowSample(false);
                    setError(null);
                  }}
                  className={`w-full text-left p-3 rounded-xl transition-colors cursor-pointer ${
                    active ? 'bg-blue-50 text-blue-950' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="text-xs font-medium text-violet-700">
                    {q.category}
                    {q.company ? ` · ${q.company}` : ''} · {q.difficulty}
                  </div>
                  <div className="text-xs font-semibold mt-1 line-clamp-2 leading-relaxed">
                    {q.question}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Prompt + Response Composer + AI Evaluation */}
        <div className="lg:col-span-8 space-y-6">
          {activeQuestion && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
                <div className="text-xs font-medium text-slate-500">
                  {activeQuestion.category}
                  {activeQuestion.company ? ` · ${activeQuestion.company}` : ''} ·{' '}
                  {activeQuestion.roleTag} · {activeQuestion.difficulty}
                </div>
                <button
                  type="button"
                  onClick={() => setShowSample((s) => !s)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  {showSample ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showSample ? 'Hide Sample Answer' : 'View Sample Answer'}</span>
                </button>
              </div>

              <h2 className="text-lg font-bold text-slate-900 leading-snug">
                {activeQuestion.question}
              </h2>

              {showSample && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="text-xs font-bold text-blue-700">Model Sample Answer</div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {activeQuestion.sampleAnswer}
                  </p>
                  <div className="pt-2 border-t border-slate-200 text-xs text-slate-600">
                    <strong>Key Evaluation Points:</strong> {activeQuestion.keyPoints.join(' · ')}
                  </div>
                </div>
              )}

              <form onSubmit={handleEvaluate} className="space-y-4">
                <div>
                  <label htmlFor="interview-answer" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Your Interview Response
                  </label>
                  <textarea
                    id="interview-answer"
                    rows={6}
                    required
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    placeholder="Type your structured response (explain trade-offs, complexity, or STAR Situation-Task-Action-Result)..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={evaluating}
                    className="px-5 py-2.5 bg-violet-700 hover:bg-violet-800 disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{evaluating ? 'Evaluating Response...' : 'Submit for AI Feedback'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {latestFeedback && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="text-xs font-semibold text-violet-700">
                    Panelist Evaluation · {latestFeedback.category}
                    {latestFeedback.company ? ` (${latestFeedback.company})` : ''}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">
                    {latestFeedback.starAlignment}
                  </h3>
                </div>
                <div className="flex items-center gap-5 shrink-0">
                  <div>
                    <div className="text-xs text-slate-500">Clarity</div>
                    <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                      {latestFeedback.clarityScore}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Depth</div>
                    <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                      {latestFeedback.technicalDepthScore}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Overall</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-blue-600">
                      {latestFeedback.score}/100
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <h4 className="text-xs font-semibold text-emerald-700 mb-2">Strengths</h4>
                  <ul className="space-y-1.5">
                    {latestFeedback.strengths.map((s, i) => (
                      <li key={i} className="text-xs text-slate-700 flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-amber-700 mb-2">Areas to Sharpen</h4>
                  <ul className="space-y-1.5">
                    {latestFeedback.improvements.map((imp, i) => (
                      <li key={i} className="text-xs text-slate-700 flex items-start gap-2">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>{imp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div>
                  <strong className="text-slate-900">Ideal Answer Outline:</strong>{' '}
                  <span className="text-slate-700">{latestFeedback.idealAnswerOutline}</span>
                </div>
                <div className="flex items-start gap-2 pt-1 text-blue-800">
                  <MessageSquare className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>Likely Follow-Up:</strong> {latestFeedback.followUpQuestion}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

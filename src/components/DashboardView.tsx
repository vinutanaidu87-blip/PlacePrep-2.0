import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Flame,
  Target,
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  AptitudeAttempt,
  DailyChallenge,
  PlacementDrive,
  ReadinessBreakdown,
  UserProfile,
} from '../types';

interface DashboardViewProps {
  user: UserProfile;
  readiness: ReadinessBreakdown;
  attempts: AptitudeAttempt[];
  drives: PlacementDrive[];
  dailyChallenges: DailyChallenge[];
  onNavigate: (view: string, payload?: { topicFilter?: string }) => void;
  onChallengeCompleted: (
    user: UserProfile,
    readiness: ReadinessBreakdown
  ) => void;
  onApplyDrive: (driveId: string) => Promise<void>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  readiness,
  attempts,
  drives,
  dailyChallenges,
  onNavigate,
  onChallengeCompleted,
  onApplyDrive,
}) => {
  const activeChallenge =
    dailyChallenges.find((c) => !user.completedChallengeIds.includes(c.id)) ??
    dailyChallenges[0];

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [challengeResult, setChallengeResult] = useState<{
    correct: boolean;
    correctIndex: number;
    explanation: string;
  } | null>(null);
  const [submittingChallenge, setSubmittingChallenge] = useState(false);
  const [applyingDriveId, setApplyingDriveId] = useState<string | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);

  const radarData = [
    { pillar: 'Aptitude (30%)', score: readiness.aptitude, fullMark: 100 },
    { pillar: 'Resume (25%)', score: readiness.resume, fullMark: 100 },
    { pillar: 'Interview (25%)', score: readiness.interview, fullMark: 100 },
    { pillar: 'Skills (20%)', score: readiness.skills, fullMark: 100 },
  ];

  const trendData = [...attempts]
    .slice(0, 6)
    .reverse()
    .map((att, idx) => ({
      label: `Test ${idx + 1}`,
      score: att.scorePercent,
      category: att.category,
    }));

  const fallbackTrend =
    trendData.length > 0
      ? trendData
      : [{ label: 'Baseline', score: readiness.aptitude, category: 'Initial' }];

  const upcomingDrives = drives.slice(0, 4);

  const handleSubmitChallenge = async () => {
    if (!activeChallenge || selectedOption === null) return;
    setSubmittingChallenge(true);
    try {
      const res = await api.completeChallenge(activeChallenge.id, selectedOption);
      setChallengeResult({
        correct: res.correct,
        correctIndex: res.correctIndex,
        explanation: res.explanation,
      });
      onChallengeCompleted(res.user, res.readiness);
    } finally {
      setSubmittingChallenge(false);
    }
  };

  const handleApply = async (driveId: string) => {
    setDriveError(null);
    setApplyingDriveId(driveId);
    try {
      await onApplyDrive(driveId);
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Unable to apply.');
    } finally {
      setApplyingDriveId(null);
    }
  };

  const readinessLabel =
    readiness.overall >= 80
      ? 'Placement Ready'
      : readiness.overall >= 60
      ? 'On Track'
      : 'Needs Focused Practice';

  return (
    <div className="space-y-8">
      {/* Hero Summary Row */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-medium text-violet-700 flex items-center gap-2">
              <span>{user.branch}</span>
              <span aria-hidden="true">·</span>
              <span>Class of {user.graduationYear}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">CGPA {user.cgpa.toFixed(2)}</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">
              Welcome back, {user.name.split(' ')[0]} — Target: {user.targetRole}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Your Placement Readiness Score combines aptitude accuracy (30%), AI resume quality (25%), mock interview rubric scores (25%), and roadmap progress (20%).
            </p>
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <div className="text-right">
              <div className="text-xs font-medium text-slate-500">Placement Readiness</div>
              <div className="flex items-baseline justify-end gap-1.5 mt-1">
                <span className="text-4xl font-bold text-blue-600 font-mono tabular-nums">
                  {readiness.overall}
                </span>
                <span className="text-sm font-medium text-slate-400 font-mono">/ 100</span>
              </div>
              <div className="text-xs font-semibold text-violet-700 mt-1">{readinessLabel}</div>
            </div>

            <div className="h-14 w-px bg-slate-200 hidden sm:block" />

            <div className="hidden sm:block">
              <div className="text-xs font-medium text-slate-500">Prep Streak</div>
              <div className="flex items-center gap-1.5 mt-1">
                <Flame className="w-5 h-5 text-amber-600" />
                <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                  {user.streakDays}d
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                {user.completedChallengeIds.length} challenges solved
              </div>
            </div>
          </div>
        </div>

        {/* Four Pillar Progress Bars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8 pt-6 border-t border-slate-200">
          {[
            { label: 'Aptitude Mastery', value: readiness.aptitude, weight: '30%', color: 'bg-blue-600' },
            { label: 'Resume ATS Quality', value: readiness.resume, weight: '25%', color: 'bg-violet-600' },
            { label: 'Interview Readiness', value: readiness.interview, weight: '25%', color: 'bg-blue-500' },
            { label: 'Skills & Roadmap', value: readiness.skills, weight: '20%', color: 'bg-violet-500' },
          ].map((item) => (
            <div key={item.label} className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">{item.label}</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {item.value}% <span className="text-slate-400 font-normal">({item.weight})</span>
                </span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full ${item.color} rounded-full transition-all duration-300`}
                  style={{ width: `${item.value}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Readiness Pillar Balance</h2>
              <p className="text-xs text-slate-500 mt-0.5">Weighted competence across 4 placement tracks</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="72%">
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="pillar" tick={{ fill: '#475569', fontSize: 11 }} />
                <Radar
                  name="Readiness"
                  dataKey="score"
                  stroke="#2563eb"
                  fill="#6d28d9"
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Aptitude Score Progression</h2>
              <p className="text-xs text-slate-500 mt-0.5">Recent timed assessment accuracy (%)</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('aptitude')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>Practice Test</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={fallbackTrend} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#6d28d9" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fill="url(#scoreAreaGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Weak-Area Diagnostics + Recommended Next Actions + Daily Challenge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weak Areas & Recommended Activities */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Weak-Area Identification</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Automatically computed from your aptitude test accuracy by topic
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('aptitude')}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Open Question Bank
              </button>
            </div>

            {readiness.weakAreas.length === 0 ? (
              <div className="py-6 text-sm text-slate-500">
                Complete your first aptitude practice session to unlock topic-level weak-area diagnostics.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {readiness.weakAreas.map((area) => {
                  const isWeak = area.accuracy < 65;
                  return (
                    <div
                      key={area.topic}
                      className="py-3 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {area.topic}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {area.category} · {area.attempts} attempt{area.attempts === 1 ? '' : 's'}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <span
                          className={`text-xs font-semibold font-mono tabular-nums ${
                            isWeak ? 'text-red-600' : 'text-emerald-700'
                          }`}
                        >
                          {area.accuracy}% {isWeak ? 'Gap' : 'Solid'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onNavigate('aptitude', { topicFilter: area.category })}
                          className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Drill Topic
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-base font-bold text-slate-900">Recommended Activities</h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Highest-leverage steps to raise your Placement Readiness Score
            </p>
            <div className="divide-y divide-slate-100">
              {readiness.recommendedActions.map((act) => (
                <div key={act.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                      <Target className="w-4 h-4 text-violet-700 shrink-0" />
                      <span>{act.title}</span>
                    </div>
                    <p className="text-xs text-slate-600 pl-6">{act.reason}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className="text-xs font-mono font-semibold text-violet-700">
                      {act.impactLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate(act.targetView)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Start
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Daily Placement Preparation Challenge */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
          {activeChallenge ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-violet-700">
                  {activeChallenge.dateLabel} · {activeChallenge.category}
                </span>
                <span className="text-xs font-mono font-semibold text-blue-600 tabular-nums">
                  +{activeChallenge.points} pts
                </span>
              </div>

              <h2 className="text-lg font-bold text-slate-900">{activeChallenge.title}</h2>
              <p className="text-sm text-slate-700 leading-relaxed">{activeChallenge.prompt}</p>

              <div className="space-y-2 pt-1">
                {activeChallenge.options.map((opt, idx) => {
                  const isSelected = selectedOption === idx;
                  const showCorrect = challengeResult && idx === challengeResult.correctIndex;
                  const showWrong =
                    challengeResult && isSelected && idx !== challengeResult.correctIndex;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(challengeResult)}
                      onClick={() => setSelectedOption(idx)}
                      className={`w-full text-left px-3.5 py-2.5 text-sm rounded-lg border transition-colors cursor-pointer ${
                        showCorrect
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-medium'
                          : showWrong
                          ? 'bg-red-50 border-red-400 text-red-900'
                          : isSelected
                          ? 'bg-blue-50 border-blue-600 text-blue-900 font-medium'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {challengeResult && (
                <div
                  className={`p-3.5 rounded-lg border text-xs leading-relaxed ${
                    challengeResult.correct
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <div className="font-semibold mb-1 flex items-center gap-1.5">
                    {challengeResult.correct ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Correct! Streak updated.</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                        <span>Review Explanation</span>
                      </>
                    )}
                  </div>
                  {challengeResult.explanation}
                </div>
              )}
            </div>
          ) : (
            <div className="text-sm text-slate-500">All daily challenges completed!</div>
          )}

          <div className="pt-5 mt-5 border-t border-slate-200 flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              {user.completedChallengeIds.includes(activeChallenge?.id ?? '')
                ? 'Challenge recorded in your profile'
                : 'Solve to extend your daily streak'}
            </span>
            {!challengeResult && activeChallenge && (
              <button
                type="button"
                disabled={selectedOption === null || submittingChallenge}
                onClick={handleSubmitChallenge}
                className="px-4 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {submittingChallenge ? 'Checking...' : 'Submit Answer'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Upcoming Placement Drives Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Upcoming Campus Placement Drives</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Eligibility verified automatically against your CGPA ({user.cgpa.toFixed(2)}) and branch
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('opportunities')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <span>View All {drives.length} Drives</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {driveError && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {driveError}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-4">Company & Role</th>
                <th className="py-2.5 px-4">CTC / Stipend</th>
                <th className="py-2.5 px-4">Min CGPA</th>
                <th className="py-2.5 px-4">Deadline</th>
                <th className="py-2.5 pl-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {upcomingDrives.map((drive) => {
                const applied = drive.applicants.some((a) => a.userId === user.id);
                const eligible =
                  user.cgpa >= drive.minCgpa && drive.eligibleBranches.includes(user.branch);
                return (
                  <tr key={drive.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-slate-900 flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>{drive.companyName}</span>
                      </div>
                      <div className="text-xs text-slate-500 pl-6">
                        {drive.roleTitle} · {drive.location}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-slate-800 whitespace-nowrap">
                      {drive.ctcPackage}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {drive.minCgpa.toFixed(1)}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                      {drive.deadline}
                    </td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap">
                      {applied ? (
                        <span className="text-xs font-semibold text-emerald-700">Applied</span>
                      ) : eligible ? (
                        <button
                          type="button"
                          disabled={applyingDriveId === drive.id}
                          onClick={() => handleApply(drive.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                        >
                          {applyingDriveId === drive.id ? 'Applying...' : 'Apply Now'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Criteria Not Met</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

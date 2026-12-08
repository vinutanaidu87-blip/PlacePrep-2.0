import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Circle,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { api } from '../lib/api';
import type { CareerRoadmap, ReadinessBreakdown, UserProfile } from '../types';

interface SkillRoadmapViewProps {
  user: UserProfile;
  roadmap: CareerRoadmap | null;
  onRoadmapUpdated: (
    roadmap: CareerRoadmap,
    readiness: ReadinessBreakdown,
    updatedUser?: UserProfile
  ) => void;
  onNavigate: (view: string) => void;
}

const GOAL_ROLES = [
  'Full Stack Engineer',
  'Backend Systems Engineer',
  'Software Development Engineer',
  'Data Scientist',
  'Cloud & DevOps Engineer',
  'Product Analyst',
];

export const SkillRoadmapView: React.FC<SkillRoadmapViewProps> = ({
  user,
  roadmap,
  onRoadmapUpdated,
  onNavigate,
}) => {
  const [selectedGoal, setSelectedGoal] = useState(
    roadmap?.targetRole || user.targetRole || GOAL_ROLES[0]
  );
  const [generating, setGenerating] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setError(null);
    setGenerating(true);
    try {
      const res = await api.generateRoadmap(selectedGoal);
      onRoadmapUpdated(res.roadmap, res.readiness, res.user);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate AI career roadmap.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleMilestone = async (milestoneId: string, nextCompleted: boolean) => {
    setTogglingId(milestoneId);
    setError(null);
    try {
      const res = await api.toggleMilestone(milestoneId, nextCompleted);
      onRoadmapUpdated(res.roadmap, res.readiness);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update milestone.');
    } finally {
      setTogglingId(null);
    }
  };

  const completedCount = roadmap?.milestones.filter((m) => m.completed).length ?? 0;
  const totalCount = roadmap?.milestones.length ?? 0;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header + Career Goal Generator */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Skill Development & Personalized Career Roadmap
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Select your target career goal to generate a tailored 6-week roadmap, language stack, and curated learning resources.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <select
            aria-label="Target career goal"
            value={selectedGoal}
            onChange={(e) => setSelectedGoal(e.target.value)}
            className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {GOAL_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="px-4 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 disabled:opacity-60 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{generating ? 'Generating Roadmap...' : 'Generate AI Roadmap'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {roadmap ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Roadmap Timeline */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <div className="text-xs font-semibold text-violet-700">
                  Personalized Track · {roadmap.targetRole}
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">
                  6-Week Preparation Milestones
                </h2>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs text-slate-500">Completion</div>
                <div className="text-lg font-bold font-mono tabular-nums text-blue-600">
                  {completedCount}/{totalCount} ({progressPct}%)
                </div>
              </div>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{roadmap.summary}</p>

            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="divide-y divide-slate-100">
              {roadmap.milestones.map((ms) => (
                <div key={ms.id} className="py-4 flex items-start gap-3.5">
                  <button
                    type="button"
                    disabled={togglingId === ms.id}
                    onClick={() => handleToggleMilestone(ms.id, !ms.completed)}
                    aria-label={ms.completed ? 'Mark milestone incomplete' : 'Mark milestone complete'}
                    className="mt-0.5 text-blue-600 hover:text-blue-700 shrink-0 cursor-pointer"
                  >
                    {ms.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-violet-700">{ms.phase}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ms.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{ms.estimatedHours} hrs</span>
                    </div>
                    <div
                      className={`text-sm font-semibold ${
                        ms.completed ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {ms.title}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{ms.description}</p>
                    <div className="pt-1">
                      {ms.resourceUrl.startsWith('#') ? (
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate(
                              ms.resourceUrl === '#aptitude' ? 'aptitude' : 'mock-interview'
                            )
                          }
                          className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                        >
                          Open {ms.resourceTitle}
                        </button>
                      ) : (
                        <a
                          href={ms.resourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                        >
                          <span>{ms.resourceTitle}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Languages & Recommended Skills */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h2 className="text-base font-bold text-slate-900">Recommended Languages</h2>
              <p className="text-xs text-slate-500">
                Core languages prioritized for {roadmap.targetRole} campus interviews
              </p>
              <div className="pt-1 text-sm font-semibold text-blue-700">
                {roadmap.recommendedLanguages.join(' · ')}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Targeted Skill & Resource Recommendations
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Bridging gaps identified from your resume and target job descriptions
                </p>
              </div>

              <div className="divide-y divide-slate-100">
                {roadmap.skillsToLearn.map((sk) => (
                  <div key={sk.name} className="py-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-violet-700 shrink-0" />
                        <span>{sk.name}</span>
                      </span>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          sk.priority === 'High' ? 'text-red-600' : 'text-blue-700'
                        }`}
                      >
                        {sk.priority} Priority
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{sk.reason}</p>
                    <a
                      href={sk.resourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                    >
                      <span>{sk.resourceTitle}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <Sparkles className="w-8 h-8 text-violet-700 mx-auto" />
          <h2 className="text-base font-bold text-slate-900">Generate Your Career Roadmap</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Choose your target career role above and click Generate AI Roadmap to build a customized 6-week placement plan.
          </p>
        </div>
      )}
    </div>
  );
};

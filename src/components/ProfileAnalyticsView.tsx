import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Save } from 'lucide-react';
import { api } from '../lib/api';
import type {
  AptitudeAttempt,
  MockInterviewFeedback,
  ReadinessBreakdown,
  UserProfile,
} from '../types';

interface ProfileAnalyticsViewProps {
  user: UserProfile;
  readiness: ReadinessBreakdown;
  attempts: AptitudeAttempt[];
  interviewFeedbacks: MockInterviewFeedback[];
  onUpdated: (user: UserProfile, readiness: ReadinessBreakdown) => void;
}

export const ProfileAnalyticsView: React.FC<ProfileAnalyticsViewProps> = ({
  user,
  readiness,
  attempts,
  interviewFeedbacks,
  onUpdated,
}) => {
  const [name, setName] = useState(user.name);
  const [branch, setBranch] = useState(user.branch);
  const [cgpa, setCgpa] = useState(String(user.cgpa));
  const [graduationYear, setGraduationYear] = useState(String(user.graduationYear));
  const [targetRole, setTargetRole] = useState(user.targetRole);
  const [skillsText, setSkillsText] = useState(user.skills.join(', '));
  const [linkedinUrl, setLinkedinUrl] = useState(user.linkedinUrl || '');
  const [githubUrl, setGithubUrl] = useState(user.githubUrl || '');
  const [bio, setBio] = useState(user.bio || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await api.updateProfile({
        name,
        branch,
        cgpa: Number(cgpa),
        graduationYear: Number(graduationYear),
        targetRole,
        skills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        linkedinUrl,
        githubUrl,
        bio,
      });
      onUpdated(res.user, res.readiness);
      setMessage('Student profile and eligibility metrics saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const topicChartData = readiness.weakAreas.map((w) => ({
    topic: w.topic.length > 18 ? `${w.topic.slice(0, 16)}…` : w.topic,
    accuracy: w.accuracy,
  }));

  const interviewChartData = [...interviewFeedbacks]
    .slice(0, 6)
    .reverse()
    .map((f, idx) => ({
      session: `Session ${idx + 1}`,
      score: f.score,
      clarity: f.clarityScore,
      depth: f.technicalDepthScore,
    }));

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Student Profile Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-center gap-4 pb-4 border-b border-slate-200">
            <img
              src={user.avatarUrl}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-xl object-cover border border-slate-200"
            />
            <div>
              <h1 className="text-xl font-bold text-slate-900">{user.name}</h1>
              <div className="text-xs text-slate-500 mt-0.5">
                {user.email} · Status: {user.placementStatus}
              </div>
            </div>
          </div>

          {message && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{message}</span>
            </div>
          )}
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Target Role</label>
              <input
                type="text"
                required
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Branch</label>
              <input
                type="text"
                required
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">CGPA</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  required
                  value={cgpa}
                  onChange={(e) => setCgpa(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Grad Year</label>
                <input
                  type="number"
                  min="2025"
                  max="2030"
                  required
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Skills (comma-separated)
            </label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="TypeScript, React, Node.js, SQL"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">LinkedIn URL</label>
              <input
                type="text"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">GitHub URL</label>
              <input
                type="text"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Career Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>

        {/* Student Performance Analytics */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-base font-bold text-slate-900">Topic Accuracy Breakdown</h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Accuracy (%) across {attempts.length} recorded aptitude tests
            </p>
            <div className="h-56 w-full">
              {topicChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topicChartData} margin={{ top: 5, right: 10, left: -18, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="topic" tick={{ fill: '#64748b', fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="accuracy" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  Take an aptitude test to populate topic analytics.
                </div>
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-base font-bold text-slate-900">Mock Interview Rubric Scores</h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Clarity vs Technical Depth across evaluated answers
            </p>
            <div className="h-56 w-full">
              {interviewChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={interviewChartData} margin={{ top: 5, right: 10, left: -18, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="session" tick={{ fill: '#64748b', fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="clarity" name="Clarity" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="depth" name="Depth" fill="#6d28d9" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  Complete a mock interview for score analytics.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

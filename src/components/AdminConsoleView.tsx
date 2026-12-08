import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, Trash2 } from 'lucide-react';
import { api, type AdminOverviewData } from '../lib/api';
import type { AptitudeCategory } from '../types';

interface AdminConsoleViewProps {
  onWorkspaceRefresh: () => Promise<void>;
}

export const AdminConsoleView: React.FC<AdminConsoleViewProps> = ({
  onWorkspaceRefresh,
}) => {
  const [tab, setTab] = useState<'students' | 'drives' | 'questions'>('students');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New drive form
  const [companyName, setCompanyName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [ctcPackage, setCtcPackage] = useState('');
  const [location, setLocation] = useState('Bengaluru');
  const [minCgpa, setMinCgpa] = useState('7.5');
  const [deadline, setDeadline] = useState('2026-12-30');
  const [skillsCsv, setSkillsCsv] = useState('TypeScript, React, DSA');
  const [creatingDrive, setCreatingDrive] = useState(false);

  // New aptitude question form
  const [qCategory, setQCategory] = useState<AptitudeCategory>('Quantitative');
  const [qTopic, setQTopic] = useState('');
  const [qDifficulty, setQDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [qText, setQText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);
  const [qExplanation, setQExplanation] = useState('');
  const [creatingQ, setCreatingQ] = useState(false);

  const loadOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.admin.getOverview();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOverview();
  }, []);

  const handleUpdateStudentStatus = async (studentId: string, placementStatus: string) => {
    try {
      await api.admin.updateStudent(studentId, { placementStatus });
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update student status.');
    }
  };

  const handleCreateDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingDrive(true);
    setError(null);
    try {
      await api.admin.createDrive({
        companyName,
        roleTitle,
        ctcPackage,
        location,
        minCgpa: Number(minCgpa),
        deadline,
        requiredSkills: skillsCsv
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setCompanyName('');
      setRoleTitle('');
      setCtcPackage('');
      await loadOverview();
      await onWorkspaceRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create placement drive.');
    } finally {
      setCreatingDrive(false);
    }
  };

  const handleDeleteDrive = async (driveId: string) => {
    try {
      await api.admin.deleteDrive(driveId);
      await loadOverview();
      await onWorkspaceRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete drive.');
    }
  };

  const handleUpdateApplicant = async (driveId: string, userId: string, status: string) => {
    try {
      await api.admin.updateApplicantStatus(driveId, userId, status);
      await loadOverview();
      await onWorkspaceRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update applicant status.');
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingQ(true);
    setError(null);
    try {
      await api.admin.createQuestion({
        category: qCategory,
        topic: qTopic,
        difficulty: qDifficulty,
        question: qText,
        options: [optA, optB, optC, optD],
        correctIndex,
        explanation: qExplanation,
      });
      setQTopic('');
      setQText('');
      setOptA('');
      setOptB('');
      setOptC('');
      setOptD('');
      setQExplanation('');
      await loadOverview();
      await onWorkspaceRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create aptitude question.');
    } finally {
      setCreatingQ(false);
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    try {
      await api.admin.deleteQuestion(questionId);
      await loadOverview();
      await onWorkspaceRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete question.');
    }
  };

  if (loading && !data) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-sm text-slate-500">
        Loading Placement Coordinator workspace...
      </div>
    );
  }

  const cohortChartData = (data?.students ?? []).map((s) => ({
    name: s.name.split(' ')[0],
    readiness: s.readinessScore,
    aptitude: s.aptitudeScore,
  }));

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Placement Coordinator Admin Console
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Manage graduating cohort progress, publish campus placement drives, update applicant shortlists, and curate aptitude questions.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto">
          {[
            { id: 'students', label: `Students (${data?.students.length ?? 0})` },
            { id: 'drives', label: `Drives (${data?.drives.length ?? 0})` },
            { id: 'questions', label: `Question Bank (${data?.questions.length ?? 0})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as 'students' | 'drives' | 'questions')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* TAB 1: STUDENTS */}
      {tab === 'students' && data && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-base font-bold text-slate-900">Cohort Readiness Distribution</h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Overall readiness vs aptitude accuracy across registered students
            </p>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cohortChartData} margin={{ top: 5, right: 12, left: -16, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="readiness" name="Readiness" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="aptitude" name="Aptitude" fill="#6d28d9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 overflow-x-auto">
            <h2 className="text-base font-bold text-slate-900 mb-4">Student Roster</h2>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Student</th>
                  <th className="py-2.5 px-4">Branch</th>
                  <th className="py-2.5 px-4">CGPA</th>
                  <th className="py-2.5 px-4">Readiness</th>
                  <th className="py-2.5 px-4">Applications</th>
                  <th className="py-2.5 pl-4 text-right">Placement Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {data.students.map((stu) => (
                  <tr key={stu.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-slate-900">{stu.name}</div>
                      <div className="text-slate-500">{stu.email}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{stu.branch}</td>
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-900">
                      {stu.cgpa.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold text-blue-700">
                      {stu.readinessScore}/100
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-700">
                      {stu.applicationsCount}
                    </td>
                    <td className="py-3 pl-4 text-right">
                      <select
                        aria-label={`Placement status for ${stu.name}`}
                        value={stu.placementStatus}
                        onChange={(e) => handleUpdateStudentStatus(stu.id, e.target.value)}
                        className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Preparing">Preparing</option>
                        <option value="Shortlisted">Shortlisted</option>
                        <option value="Placed">Placed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: DRIVES */}
      {tab === 'drives' && data && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateDrive}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">Publish New Drive</h2>
            <input
              type="text"
              required
              placeholder="Company Name (e.g. Stripe)"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Role Title (e.g. New Grad SWE)"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="CTC (e.g. ₹36 LPA)"
                value={ctcPackage}
                onChange={(e) => setCtcPackage(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                required
                placeholder="Min CGPA"
                value={minCgpa}
                onChange={(e) => setMinCgpa(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <input
              type="text"
              placeholder="Required Skills (comma-separated)"
              value={skillsCsv}
              onChange={(e) => setSkillsCsv(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              disabled={creatingDrive}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{creatingDrive ? 'Publishing...' : 'Add Placement Drive'}</span>
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            {data.drives.map((drive) => (
              <div key={drive.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-500">
                      Min CGPA {drive.minCgpa.toFixed(1)} · Deadline {drive.deadline}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {drive.companyName} — {drive.roleTitle}
                    </h3>
                    <div className="text-xs font-mono text-blue-700 font-semibold mt-0.5">
                      {drive.ctcPackage} · {drive.location}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${drive.companyName} drive`}
                    onClick={() => handleDeleteDrive(drive.id)}
                    className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <div className="text-xs font-semibold text-slate-700 mb-2">
                    Applicants ({drive.applicants.length})
                  </div>
                  {drive.applicants.length === 0 ? (
                    <div className="text-xs text-slate-400">No applications received yet.</div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {drive.applicants.map((app) => (
                        <div
                          key={app.userId}
                          className="py-2 flex items-center justify-between gap-4 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-slate-900">{app.studentName}</span>{' '}
                            <span className="text-slate-500">
                              ({app.branch} · CGPA {app.cgpa.toFixed(2)})
                            </span>
                          </div>
                          <select
                            aria-label={`Status for ${app.studentName}`}
                            value={app.status}
                            onChange={(e) =>
                              handleUpdateApplicant(drive.id, app.userId, e.target.value)
                            }
                            className="px-2.5 py-1 border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="Applied">Applied</option>
                            <option value="Shortlisted">Shortlisted</option>
                            <option value="Interviewing">Interviewing</option>
                            <option value="Selected">Selected</option>
                            <option value="Rejected">Rejected</option>
                          </select>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: APTITUDE QUESTIONS */}
      {tab === 'questions' && data && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateQuestion}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-3.5"
          >
            <h2 className="text-base font-bold text-slate-900">Add Aptitude Question</h2>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={qCategory}
                onChange={(e) => setQCategory(e.target.value as AptitudeCategory)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="Quantitative">Quantitative</option>
                <option value="Logical">Logical</option>
                <option value="Verbal">Verbal</option>
              </select>
              <select
                value={qDifficulty}
                onChange={(e) => setQDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
            <input
              type="text"
              required
              placeholder="Topic (e.g. Probability, Syllogisms)"
              value={qTopic}
              onChange={(e) => setQTopic(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <textarea
              rows={3}
              required
              placeholder="Question prompt"
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                placeholder="Option A"
                value={optA}
                onChange={(e) => setOptA(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                placeholder="Option B"
                value={optB}
                onChange={(e) => setOptB(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                placeholder="Option C"
                value={optC}
                onChange={(e) => setOptC(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                placeholder="Option D"
                value={optD}
                onChange={(e) => setOptD(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Correct Option
              </label>
              <select
                value={correctIndex}
                onChange={(e) => setCorrectIndex(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value={0}>Option A</option>
                <option value={1}>Option B</option>
                <option value={2}>Option C</option>
                <option value={3}>Option D</option>
              </select>
            </div>
            <textarea
              rows={2}
              placeholder="Step-by-step explanation"
              value={qExplanation}
              onChange={(e) => setQExplanation(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              disabled={creatingQ}
              className="w-full py-2.5 px-4 bg-violet-700 hover:bg-violet-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{creatingQ ? 'Adding...' : 'Add Question to Bank'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              Active Question Bank ({data.questions.length})
            </h2>
            <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
              {data.questions.map((q) => (
                <div key={q.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-violet-700">
                      {q.category} · {q.topic} · {q.difficulty}
                    </div>
                    <div className="text-xs font-semibold text-slate-900">{q.question}</div>
                    <div className="text-xs text-emerald-700">
                      Answer: {q.options[q.correctIndex]}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete question"
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

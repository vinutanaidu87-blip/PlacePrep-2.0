import React, { useMemo, useState } from 'react';
import { Briefcase, Calendar, CheckCircle2, MapPin, Search } from 'lucide-react';
import type { PlacementDrive, UserProfile } from '../types';

interface OpportunitiesViewProps {
  user: UserProfile;
  drives: PlacementDrive[];
  onApply: (driveId: string) => Promise<void>;
}

export const OpportunitiesView: React.FC<OpportunitiesViewProps> = ({
  user,
  drives,
  onApply,
}) => {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'eligible' | 'applied'>('all');
  const [selectedDriveId, setSelectedDriveId] = useState<string>(drives[0]?.id || '');
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isEligible = (d: PlacementDrive) =>
    user.cgpa >= d.minCgpa && d.eligibleBranches.includes(user.branch);

  const hasApplied = (d: PlacementDrive) =>
    d.applicants.some((a) => a.userId === user.id);

  const filteredDrives = useMemo(() => {
    const q = search.trim().toLowerCase();
    return drives.filter((d) => {
      if (filterMode === 'eligible' && !isEligible(d)) return false;
      if (filterMode === 'applied' && !hasApplied(d)) return false;
      if (!q) return true;
      return (
        d.companyName.toLowerCase().includes(q) ||
        d.roleTitle.toLowerCase().includes(q) ||
        d.requiredSkills.some((s) => s.toLowerCase().includes(q))
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drives, search, filterMode, user.cgpa, user.branch, user.id]);

  const activeDrive =
    filteredDrives.find((d) => d.id === selectedDriveId) ??
    filteredDrives[0] ??
    null;

  const handleApplyClick = async (driveId: string) => {
    setError(null);
    setApplyingId(driveId);
    try {
      await onApply(driveId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Campus Placement Opportunities</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Explore open campus drives, verify CGPA & branch eligibility, review selection rounds, and apply directly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, role, skill..."
              className="pl-9 pr-3.5 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 w-56"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {[
              { id: 'all', label: 'All Drives' },
              { id: 'eligible', label: 'Eligible Only' },
              { id: 'applied', label: 'My Applications' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id as 'all' | 'eligible' | 'applied')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filterMode === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Drives List */}
        <div className="lg:col-span-5 space-y-3">
          {filteredDrives.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
              No placement drives match your current filters.
            </div>
          ) : (
            filteredDrives.map((drive) => {
              const eligible = isEligible(drive);
              const applied = hasApplied(drive);
              const myApp = drive.applicants.find((a) => a.userId === user.id);
              const active = activeDrive?.id === drive.id;
              return (
                <button
                  key={drive.id}
                  type="button"
                  onClick={() => {
                    setSelectedDriveId(drive.id);
                    setError(null);
                  }}
                  className={`w-full text-left bg-white rounded-2xl p-5 border transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-600 ring-1 ring-blue-600'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium text-slate-500">
                        {drive.jobType} · Min CGPA {drive.minCgpa.toFixed(1)}
                      </div>
                      <h2 className="text-base font-bold text-slate-900 mt-0.5">
                        {drive.companyName}
                      </h2>
                      <div className="text-xs text-slate-600">{drive.roleTitle}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold font-mono tabular-nums text-blue-600">
                        {drive.ctcPackage}
                      </div>
                      <div className="text-xs mt-1 font-semibold">
                        {applied ? (
                          <span className="text-emerald-700">{myApp?.status || 'Applied'}</span>
                        ) : eligible ? (
                          <span className="text-violet-700">Eligible</span>
                        ) : (
                          <span className="text-slate-400">Not Eligible</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>{drive.location}</span>
                    <span className="font-mono tabular-nums">Deadline: {drive.deadline}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Drive Details + Company-Specific Prep */}
        <div className="lg:col-span-7">
          {activeDrive ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 lg:p-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-violet-700">
                    {activeDrive.jobType} · Drive Date {activeDrive.driveDate}
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900">
                    {activeDrive.companyName} — {activeDrive.roleTitle}
                  </h2>
                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-3">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {activeDrive.location}
                    </span>
                    <span className="flex items-center gap-1 font-mono tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      Apply by {activeDrive.deadline}
                    </span>
                    <span className="flex items-center gap-1 font-mono tabular-nums font-semibold text-blue-700">
                      <Briefcase className="w-3.5 h-3.5" />
                      {activeDrive.ctcPackage}
                    </span>
                  </div>
                </div>

                <div className="shrink-0">
                  {hasApplied(activeDrive) ? (
                    <div className="px-4 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-1.5 whitespace-nowrap">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>
                        {activeDrive.applicants.find((a) => a.userId === user.id)?.status ||
                          'Applied'}
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!isEligible(activeDrive) || applyingId === activeDrive.id}
                      onClick={() => handleApplyClick(activeDrive.id)}
                      className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {applyingId === activeDrive.id
                        ? 'Submitting...'
                        : isEligible(activeDrive)
                        ? 'Apply for Drive'
                        : 'Eligibility Criteria Not Met'}
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-900">Role Overview</h3>
                <p className="text-sm text-slate-700 leading-relaxed">{activeDrive.description}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 mb-2">Eligibility Criteria</h3>
                  <div className="text-xs text-slate-700 space-y-1">
                    <div>
                      Minimum CGPA:{' '}
                      <strong className="font-mono tabular-nums">
                        {activeDrive.minCgpa.toFixed(1)}
                      </strong>{' '}
                      (Yours: {user.cgpa.toFixed(2)})
                    </div>
                    <div>Branches: {activeDrive.eligibleBranches.join(', ')}</div>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-slate-900 mb-2">Required Skills</h3>
                  <div className="text-xs text-slate-700 leading-relaxed">
                    {activeDrive.requiredSkills.join(' · ')}
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5 space-y-3">
                <h3 className="text-xs font-bold text-slate-900">Selection Process Rounds</h3>
                <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeDrive.rounds.map((r, idx) => (
                    <li
                      key={r}
                      className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                    >
                      <span className="font-mono font-semibold text-blue-700 mr-1.5">
                        0{idx + 1}.
                      </span>
                      {r}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="border-t border-slate-200 pt-5 space-y-2.5">
                <h3 className="text-xs font-bold text-violet-700">
                  Company-Specific Interview Preparation Tips
                </h3>
                <ul className="space-y-2">
                  {activeDrive.companyPrepTips.map((tip, idx) => (
                    <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-violet-600 shrink-0 mt-0.5" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
              Select a placement drive on the left to inspect eligibility and preparation tips.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

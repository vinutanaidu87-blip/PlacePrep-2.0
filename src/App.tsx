import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Calculator,
  Compass,
  FileSearch,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  ShieldCheck,
  UserCircle,
  X,
} from 'lucide-react';
import { AdminConsoleView } from './components/AdminConsoleView';
import { AptitudeView } from './components/AptitudeView';
import { AuthScreen } from './components/AuthScreen';
import { DashboardView } from './components/DashboardView';
import { MockInterviewView } from './components/MockInterviewView';
import { OpportunitiesView } from './components/OpportunitiesView';
import { ProfileAnalyticsView } from './components/ProfileAnalyticsView';
import { ResumeAnalyzerView } from './components/ResumeAnalyzerView';
import { ResumeBuilderView } from './components/ResumeBuilderView';
import { SkillRoadmapView } from './components/SkillRoadmapView';
import { api, getStoredToken, setStoredToken, type WorkspaceSnapshot } from './lib/api';

type ViewId =
  | 'dashboard'
  | 'resume-analyzer'
  | 'resume-builder'
  | 'aptitude'
  | 'mock-interview'
  | 'opportunities'
  | 'skills'
  | 'profile'
  | 'admin';

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot | null>(null);
  const [bootstrapping, setBootstrapping] = useState<boolean>(() => Boolean(getStoredToken()));
  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [aptitudeInitialFilter, setAptitudeInitialFilter] = useState<string | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const fetchWorkspace = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setWorkspace(null);
      setBootstrapping(false);
      return;
    }
    try {
      const snap = await api.getWorkspace();
      setWorkspace(snap);
      if (snap.user.role === 'admin' && activeView === 'dashboard') {
        setActiveView('admin');
      }
    } catch {
      setStoredToken(null);
      setWorkspace(null);
    } finally {
      setBootstrapping(false);
    }
  }, [activeView]);

  useEffect(() => {
    void fetchWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSignOut = async () => {
    try {
      await api.logout();
    } catch {
      // Ignore network errors on sign out
    }
    setStoredToken(null);
    setWorkspace(null);
    setActiveView('dashboard');
  };

  const handleNavigate = (view: string, payload?: { topicFilter?: string }) => {
    if (payload?.topicFilter) {
      setAptitudeInitialFilter(payload.topicFilter);
    } else {
      setAptitudeInitialFilter(undefined);
    }
    setActiveView(view as ViewId);
    setMobileMenuOpen(false);
  };

  if (bootstrapping) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-2xl px-8 py-6 text-center space-y-2">
          <div className="text-lg font-bold text-slate-900 font-display">PlacePrep</div>
          <div className="text-xs text-slate-500">Loading your placement workspace...</div>
        </div>
      </div>
    );
  }

  if (!workspace) {
    return (
      <AuthScreen
        onAuthenticated={(user) => {
          setBootstrapping(true);
          if (user.role === 'admin') {
            setActiveView('admin');
          } else {
            setActiveView('dashboard');
          }
          void fetchWorkspace();
        }}
      />
    );
  }

  const navItems: { id: ViewId; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'resume-analyzer', label: 'AI Resume Analyzer', icon: FileSearch },
      { id: 'resume-builder', label: 'Resume Builder', icon: FileText },
      { id: 'aptitude', label: 'Aptitude Practice', icon: Calculator },
      { id: 'mock-interview', label: 'Mock Interview', icon: MessageSquare },
      { id: 'opportunities', label: 'Placement Drives', icon: Briefcase },
      { id: 'skills', label: 'Skill Roadmap', icon: Compass },
      { id: 'profile', label: 'Profile & Analytics', icon: UserCircle },
      ...(workspace.user.role === 'admin'
        ? [{ id: 'admin' as ViewId, label: 'Admin Console', icon: ShieldCheck }]
        : []),
    ];

  const activeNavLabel = navItems.find((n) => n.id === activeView)?.label || 'Dashboard';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="px-6 py-5 border-b border-slate-200">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="text-xl font-bold tracking-tight text-slate-900 font-display cursor-pointer"
          >
            PlacePrep
          </button>
          <div className="text-xs text-slate-500 mt-0.5 truncate">
            {workspace.user.role === 'admin' ? 'Placement Coordinator' : workspace.user.targetRole}
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src={workspace.user.avatarUrl}
              alt={workspace.user.name}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate">
                {workspace.user.name}
              </div>
              <div className="text-xs text-slate-500 font-mono tabular-nums truncate">
                Readiness {workspace.readiness.overall}/100
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-full bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <span className="text-lg font-bold text-slate-900 font-display">PlacePrep</span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar Contract inside Workspace */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-5 lg:px-8 py-3.5 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 flex items-center gap-2 truncate">
              <span className="font-medium text-slate-400">PlacePrep</span>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600">
              <span>Readiness</span>
              <strong className="font-mono tabular-nums text-blue-600">
                {workspace.readiness.overall}/100
              </strong>
            </div>
            <button
              type="button"
              onClick={() => handleNavigate('profile')}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              My Profile
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-5 lg:px-8 py-6 lg:py-8">
          {activeView === 'dashboard' && (
            <DashboardView
              user={workspace.user}
              readiness={workspace.readiness}
              attempts={workspace.attempts}
              drives={workspace.drives}
              dailyChallenges={workspace.dailyChallenges}
              onNavigate={handleNavigate}
              onChallengeCompleted={(user, readiness) =>
                setWorkspace((prev) => (prev ? { ...prev, user, readiness } : prev))
              }
              onApplyDrive={async (driveId) => {
                const res = await api.applyToDrive(driveId);
                setWorkspace((prev) =>
                  prev
                    ? {
                        ...prev,
                        drives: prev.drives.map((d) => (d.id === driveId ? res.drive : d)),
                      }
                    : prev
                );
              }}
            />
          )}

          {activeView === 'resume-analyzer' && (
            <ResumeAnalyzerView
              user={workspace.user}
              analyses={workspace.resumeAnalyses}
              resumeDraft={workspace.resumeDraft}
              onAnalysisComplete={(analysis, readiness) =>
                setWorkspace((prev) =>
                  prev
                    ? {
                        ...prev,
                        resumeAnalyses: [analysis, ...prev.resumeAnalyses],
                        readiness,
                      }
                    : prev
                )
              }
            />
          )}

          {activeView === 'resume-builder' && (
            <ResumeBuilderView
              user={workspace.user}
              initialDraft={workspace.resumeDraft}
              onSaved={(resumeDraft, readiness) =>
                setWorkspace((prev) =>
                  prev ? { ...prev, resumeDraft, readiness } : prev
                )
              }
            />
          )}

          {activeView === 'aptitude' && (
            <AptitudeView
              questions={workspace.questions}
              attempts={workspace.attempts}
              initialFilter={aptitudeInitialFilter}
              onAttemptSaved={(attempt, readiness) =>
                setWorkspace((prev) =>
                  prev
                    ? {
                        ...prev,
                        attempts: [attempt, ...prev.attempts],
                        readiness,
                      }
                    : prev
                )
              }
            />
          )}

          {activeView === 'mock-interview' && (
            <MockInterviewView
              questions={workspace.interviewQuestions}
              feedbacks={workspace.interviewFeedbacks}
              onFeedbackSaved={(feedback, readiness) =>
                setWorkspace((prev) =>
                  prev
                    ? {
                        ...prev,
                        interviewFeedbacks: [feedback, ...prev.interviewFeedbacks],
                        readiness,
                      }
                    : prev
                )
              }
            />
          )}

          {activeView === 'opportunities' && (
            <OpportunitiesView
              user={workspace.user}
              drives={workspace.drives}
              onApply={async (driveId) => {
                const res = await api.applyToDrive(driveId);
                setWorkspace((prev) =>
                  prev
                    ? {
                        ...prev,
                        drives: prev.drives.map((d) => (d.id === driveId ? res.drive : d)),
                      }
                    : prev
                );
              }}
            />
          )}

          {activeView === 'skills' && (
            <SkillRoadmapView
              user={workspace.user}
              roadmap={workspace.roadmap}
              onRoadmapUpdated={(roadmap, readiness, updatedUser) =>
                setWorkspace((prev) =>
                  prev
                    ? {
                        ...prev,
                        roadmap,
                        readiness,
                        user: updatedUser ?? prev.user,
                      }
                    : prev
                )
              }
              onNavigate={handleNavigate}
            />
          )}

          {activeView === 'profile' && (
            <ProfileAnalyticsView
              user={workspace.user}
              readiness={workspace.readiness}
              attempts={workspace.attempts}
              interviewFeedbacks={workspace.interviewFeedbacks}
              onUpdated={(user, readiness) =>
                setWorkspace((prev) => (prev ? { ...prev, user, readiness } : prev))
              }
            />
          )}

          {activeView === 'admin' && workspace.user.role === 'admin' && (
            <AdminConsoleView onWorkspaceRefresh={fetchWorkspace} />
          )}
        </main>
      </div>
    </div>
  );
}

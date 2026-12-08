import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, GraduationCap, ShieldCheck } from 'lucide-react';
import { api, setStoredToken } from '../lib/api';
import type { UserProfile } from '../types';

interface AuthScreenProps {
  onAuthenticated: (user: UserProfile) => void;
}

const BRANCH_OPTIONS = [
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Electrical & Electronics',
  'Mechanical Engineering',
];

const ROLE_OPTIONS = [
  'Full Stack Engineer',
  'Backend Systems Engineer',
  'Software Development Engineer',
  'Data Scientist',
  'Cloud & DevOps Engineer',
  'Product Analyst',
];

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('arjun.mehta@campus.edu');
  const [loginPassword, setLoginPassword] = useState('Student@123');

  // Register form state
  const [name, setName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [branch, setBranch] = useState(BRANCH_OPTIONS[0]);
  const [graduationYear, setGraduationYear] = useState(2027);
  const [cgpa, setCgpa] = useState('8.5');
  const [targetRole, setTargetRole] = useState(ROLE_OPTIONS[0]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.login({ email: loginEmail, password: loginPassword });
      setStoredToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.register({
        name,
        email: regEmail,
        password: regPassword,
        branch,
        graduationYear,
        cgpa: Number(cgpa),
        targetRole,
      });
      setStoredToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const quickSignIn = async (email: string, password: string) => {
    setMode('login');
    setLoginEmail(email);
    setLoginPassword(password);
    setError(null);
    setLoading(true);
    try {
      const res = await api.login({ email, password });
      setStoredToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Quick sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 px-6 lg:px-10 py-4 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
        >
          PlacePrep
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a href="#platform" className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0">
            Readiness Score
          </a>
          <a href="#platform" className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0">
            Resume AI
          </a>
          <a href="#platform" className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0">
            Aptitude Lab
          </a>
          <a href="#platform" className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0">
            Campus Drives
          </a>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError(null);
            }}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {mode === 'login' ? 'Create Account' : 'Student Sign In'}
          </button>
        </div>
      </header>

      <main id="platform" className="flex-1 max-w-7xl w-full mx-auto px-6 lg:px-10 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Left Editorial + Visual Panel */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <p className="text-sm font-medium text-violet-700">
                AI-Powered Campus Placement Preparation Platform
              </p>
              <h1 className="text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-tight max-w-2xl">
                Turn semester preparation into verified campus job offers.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Practice timed quantitative, logical, and verbal tests, benchmark your resume with Gemini AI, export ATS-ready PDFs, rehearse technical and HR interviews, and track eligible campus drives from one unified workspace.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-2xl font-bold text-blue-600 font-mono tabular-nums">4 Pillars</div>
                  <div className="text-xs text-slate-600 mt-1">
                    Aptitude · Resume · Interviews · Skills
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-2xl font-bold text-violet-700 font-mono tabular-nums">8 Drives</div>
                  <div className="text-xs text-slate-600 mt-1">
                    Live CGPA eligibility & prep guides
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">ATS PDF</div>
                  <div className="text-xs text-slate-600 mt-1">
                    Instant AI audit & resume export
                  </div>
                </div>
              </div>
            </div>

            <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 aspect-video">
              <img
                src="/src/assets/images/hero_campus_placement_1796725453996.jpg"
                alt="University students preparing for campus placements in modern innovation studio"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent flex items-end p-6">
                <div className="text-white space-y-1">
                  <div className="text-sm font-semibold">
                    Built for Engineering Students & Training and Placement Cells
                  </div>
                  <div className="text-xs text-slate-200 flex flex-wrap items-center gap-2">
                    <span>Weak-area diagnostics</span>
                    <span aria-hidden="true">·</span>
                    <span>Company-specific mock rounds</span>
                    <span aria-hidden="true">·</span>
                    <span>Coordinator admin console</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Auth Form Card */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
              {/* Segmented Mode Switch */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Student Registration
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              {mode === 'login' ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Welcome back to PlacePrep</h2>
                    <p className="text-sm text-slate-500 mt-1">
                      Sign in with your campus email or launch a demo workspace below.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Campus Email
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="you@campus.edu"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>

                  <div>
                    <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Password
                    </label>
                    <input
                      id="login-password"
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{loading ? 'Signing in...' : 'Sign In to Workspace'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="pt-4 border-t border-slate-200 space-y-2.5">
                    <div className="text-xs font-medium text-slate-500">
                      Instant Demo Access
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => quickSignIn('arjun.mehta@campus.edu', 'Student@123')}
                        className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <GraduationCap className="w-4 h-4 shrink-0" />
                        <span>Demo Student</span>
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => quickSignIn('coordinator@campus.edu', 'Admin@123')}
                        className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        <span>Demo Coordinator</span>
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="space-y-3.5">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Create Student Account</h2>
                    <p className="text-sm text-slate-500 mt-1">
                      Set your academic metrics to unlock personalized drive eligibility and roadmaps.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="reg-name" className="block text-xs font-medium text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Sneha Krishnan"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="reg-email" className="block text-xs font-medium text-slate-700 mb-1">
                        Email
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="sneha@campus.edu"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-pass" className="block text-xs font-medium text-slate-700 mb-1">
                        Password
                      </label>
                      <input
                        id="reg-pass"
                        type="password"
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Min 6 chars"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-branch" className="block text-xs font-medium text-slate-700 mb-1">
                      Engineering Branch
                    </label>
                    <select
                      id="reg-branch"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {BRANCH_OPTIONS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="reg-cgpa" className="block text-xs font-medium text-slate-700 mb-1">
                        Current CGPA (0–10)
                      </label>
                      <input
                        id="reg-cgpa"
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
                      <label htmlFor="reg-year" className="block text-xs font-medium text-slate-700 mb-1">
                        Graduation Year
                      </label>
                      <input
                        id="reg-year"
                        type="number"
                        min="2025"
                        max="2030"
                        required
                        value={graduationYear}
                        onChange={(e) => setGraduationYear(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-role" className="block text-xs font-medium text-slate-700 mb-1">
                      Target Placement Role
                    </label>
                    <select
                      id="reg-role"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {ROLE_OPTIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 bg-violet-700 hover:bg-violet-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{loading ? 'Creating Profile...' : 'Register & Open Dashboard'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

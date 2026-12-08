import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, FileSearch, FileText, Sparkles, Upload } from 'lucide-react';
import { api } from '../lib/api';
import type { ReadinessBreakdown, ResumeAnalysis, ResumeDraft, UserProfile } from '../types';

interface ResumeAnalyzerViewProps {
  user: UserProfile;
  analyses: ResumeAnalysis[];
  resumeDraft: ResumeDraft | null;
  onAnalysisComplete: (analysis: ResumeAnalysis, readiness: ReadinessBreakdown) => void;
}

function draftToText(draft: ResumeDraft): string {
  const lines: string[] = [
    draft.fullName,
    `${draft.headline} | ${draft.email} | ${draft.phone} | ${draft.location}`,
    '',
    'SUMMARY',
    draft.summary,
    '',
    'TECHNICAL SKILLS',
    draft.skills.join(', '),
    '',
    'EDUCATION',
    ...draft.education.map((e) => `${e.degree} — ${e.institution} (${e.year}) | ${e.score}`),
    '',
    'EXPERIENCE',
    ...draft.experience.map((ex) => `${ex.role} at ${ex.company} (${ex.duration})\n${ex.bullets}`),
    '',
    'PROJECTS',
    ...draft.projects.map((p) => `${p.title} [${p.techStack}]\n${p.description}`),
    '',
    'CERTIFICATIONS & ACHIEVEMENTS',
    ...draft.certifications,
  ];
  return lines.join('\n');
}

function extractReadableTextFromPdfBytes(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const raw = new TextDecoder('latin1').decode(bytes);
  // Extract text chunks from PDF text operators or readable ASCII runs
  const parenMatches = Array.from(raw.matchAll(/\(([^()\\]{3,160})\)/g)).map((m) => m[1]);
  const cleaned = parenMatches
    .join(' ')
    .replace(/\\n/g, '\n')
    .replace(/[^\x20-\x7E\n]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length >= 100) {
    return cleaned;
  }
  // Fallback ASCII run extraction
  const asciiRuns = raw.match(/[A-Za-z0-9.,:;()@+\-/\s]{12,}/g) || [];
  return asciiRuns
    .filter((s) => !s.includes('obj') && !s.includes('endobj') && !s.includes('FlateDecode'))
    .join('\n')
    .slice(0, 12000);
}

export const ResumeAnalyzerView: React.FC<ResumeAnalyzerViewProps> = ({
  user,
  analyses,
  resumeDraft,
  onAnalysisComplete,
}) => {
  const [targetRole, setTargetRole] = useState(user.targetRole || 'Full Stack Engineer');
  const [fileName, setFileName] = useState('My_Campus_Resume.txt');
  const [resumeText, setResumeText] = useState(() =>
    resumeDraft ? draftToText(resumeDraft) : ''
  );
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string>(analyses[0]?.id || '');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeAnalysis =
    analyses.find((a) => a.id === selectedAnalysisId) ?? analyses[0] ?? null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setFileName(file.name);

    try {
      if (file.name.toLowerCase().endsWith('.pdf')) {
        const buf = await file.arrayBuffer();
        const extracted = extractReadableTextFromPdfBytes(buf);
        if (extracted.trim().length < 60) {
          setError(
            'This PDF appears compressed or image-based. Please paste the resume text directly below or upload a .txt/.md resume.'
          );
          return;
        }
        setResumeText(extracted);
      } else {
        const text = await file.text();
        setResumeText(text);
      }
    } catch {
      setError('Could not read the uploaded file. Please paste your resume text below.');
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setAnalyzing(true);
    try {
      const res = await api.analyzeResume({ resumeText, fileName, targetRole });
      onAnalysisComplete(res.analysis, res.readiness);
      setSelectedAnalysisId(res.analysis.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'AI Resume Analyzer could not complete the request.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">AI Resume Analyzer</h1>
            <p className="text-sm text-slate-600 mt-1">
              Upload your resume or import from Resume Builder to audit skills, missing sections, and ATS keyword gaps using Gemini AI.
            </p>
          </div>
          {resumeDraft && (
            <button
              type="button"
              onClick={() => {
                setResumeText(draftToText(resumeDraft));
                setFileName(`${resumeDraft.fullName.replace(/\s+/g, '_')}_Builder_Draft.txt`);
              }}
              className="px-3.5 py-2 text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Load Current Resume Builder Draft
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload & Input Form */}
        <form
          onSubmit={handleAnalyze}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
        >
          <div>
            <label htmlFor="analyzer-role" className="block text-xs font-medium text-slate-700 mb-1.5">
              Target Placement Role
            </label>
            <input
              id="analyzer-role"
              type="text"
              required
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Software Development Engineer"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Upload Resume (.txt, .md, .pdf)
            </label>
            <label className="flex flex-col items-center justify-center gap-2 border border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-5 bg-slate-50/70 cursor-pointer transition-colors">
              <Upload className="w-5 h-5 text-blue-600" />
              <span className="text-xs font-medium text-slate-700">
                Choose file to extract text ({fileName})
              </span>
              <input
                type="file"
                accept=".txt,.md,.pdf"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="analyzer-text" className="text-xs font-medium text-slate-700">
                Resume Content
              </label>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {resumeText.length} chars
              </span>
            </div>
            <textarea
              id="analyzer-text"
              rows={12}
              required
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your resume text here (education, skills, internships, projects, achievements)..."
              className="w-full px-3.5 py-2.5 text-xs leading-relaxed font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={analyzing}
            className="w-full py-2.5 px-4 bg-violet-700 hover:bg-violet-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{analyzing ? 'Analyzing with Gemini AI...' : 'Analyze Resume'}</span>
          </button>
        </form>

        {/* Analysis Output & History */}
        <div className="lg:col-span-7 space-y-6">
          {activeAnalysis ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    <span>{activeAnalysis.fileName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeAnalysis.targetRole}</span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-1">
                    ATS & Recruiter Readiness Audit
                  </h2>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <div className="text-xs text-slate-500">Quality Score</div>
                  <div className="text-3xl font-bold text-blue-600 font-mono tabular-nums">
                    {activeAnalysis.overallScore}
                    <span className="text-sm text-slate-400 font-normal"> / 100</span>
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{activeAnalysis.atsSummary}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-2.5">
                    Detected Skills ({activeAnalysis.detectedSkills.length})
                  </h3>
                  <div className="text-xs text-slate-700 leading-relaxed">
                    {activeAnalysis.detectedSkills.join(' · ') || 'None detected'}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-red-700 mb-2.5">
                    ATS Keyword Gaps
                  </h3>
                  <div className="text-xs text-red-700 leading-relaxed">
                    {activeAnalysis.keywordGaps.join(' · ') || 'No major keyword gaps'}
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-semibold text-emerald-700 mb-2.5">Strengths</h3>
                  <ul className="space-y-2">
                    {activeAnalysis.strengths.map((s, i) => (
                      <li key={i} className="text-xs text-slate-700 flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-amber-700 mb-2.5">
                    Missing or Weak Sections
                  </h3>
                  <ul className="space-y-2">
                    {activeAnalysis.missingSections.map((m, i) => (
                      <li key={i} className="text-xs text-slate-700 flex items-start gap-2">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h3 className="text-xs font-semibold text-slate-900 mb-2.5">
                  Actionable Improvement Suggestions
                </h3>
                <ol className="space-y-2.5 list-decimal list-inside">
                  {activeAnalysis.improvements.map((imp, i) => (
                    <li key={i} className="text-xs text-slate-700 leading-relaxed">
                      {imp}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
              <FileSearch className="w-8 h-8 text-blue-600 mx-auto" />
              <h2 className="text-base font-bold text-slate-900">No Resume Analyzed Yet</h2>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Upload your resume file or paste its text on the left and click Analyze Resume to receive a full Gemini AI audit.
              </p>
            </div>
          )}

          {analyses.length > 1 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Previous Scan History</h3>
              <div className="divide-y divide-slate-100">
                {analyses.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedAnalysisId(item.id)}
                    className={`w-full py-2.5 px-2 text-left flex items-center justify-between gap-4 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer ${
                      activeAnalysis?.id === item.id ? 'bg-blue-50/70' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {item.fileName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {item.targetRole} · {new Date(item.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <span className="text-sm font-bold font-mono tabular-nums text-blue-600 shrink-0">
                      {item.overallScore}/100
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

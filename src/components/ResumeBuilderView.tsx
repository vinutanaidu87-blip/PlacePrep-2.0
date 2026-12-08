import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import { CheckCircle2, Download, Plus, Save, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import type { ReadinessBreakdown, ResumeDraft, UserProfile } from '../types';

interface ResumeBuilderViewProps {
  user: UserProfile;
  initialDraft: ResumeDraft | null;
  onSaved: (draft: ResumeDraft, readiness: ReadinessBreakdown) => void;
}

function createEmptyDraft(user: UserProfile): ResumeDraft {
  return {
    userId: user.id,
    fullName: user.name,
    email: user.email,
    phone: '+91 98000 00000',
    location: 'Campus City, India',
    linkedin: user.linkedinUrl || '',
    github: user.githubUrl || '',
    headline: `${user.targetRole} | ${user.branch}`,
    summary: user.bio || `Final-year ${user.branch} undergraduate targeting ${user.targetRole} opportunities.`,
    skills: [...user.skills],
    education: [
      {
        id: 'edu-init',
        institution: 'University Institute of Technology',
        degree: `B.Tech in ${user.branch}`,
        year: `${user.graduationYear - 4} – ${user.graduationYear}`,
        score: `${user.cgpa.toFixed(2)} / 10.0 CGPA`,
      },
    ],
    experience: [],
    projects: [],
    certifications: [],
    updatedAt: new Date().toISOString(),
  };
}

export const ResumeBuilderView: React.FC<ResumeBuilderViewProps> = ({
  user,
  initialDraft,
  onSaved,
}) => {
  const [draft, setDraft] = useState<ResumeDraft>(() => initialDraft ?? createEmptyDraft(user));
  const [skillsInput, setSkillsInput] = useState(() =>
    (initialDraft ?? createEmptyDraft(user)).skills.join(', ')
  );
  const [certInput, setCertInput] = useState(() =>
    (initialDraft ?? createEmptyDraft(user)).certifications.join('\n')
  );
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const syncedDraft: ResumeDraft = {
    ...draft,
    skills: skillsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    certifications: certInput
      .split('\n')
      .map((c) => c.trim())
      .filter(Boolean),
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await api.saveResumeDraft(syncedDraft);
      setDraft(res.resumeDraft);
      onSaved(res.resumeDraft, res.readiness);
      setStatusMsg('Resume draft saved to your profile.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save resume draft.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPdf = () => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 44;
    const maxWidth = pageWidth - margin * 2;
    let y = 50;

    const ensureSpace = (needed: number) => {
      if (y + needed > doc.internal.pageSize.getHeight() - 44) {
        doc.addPage();
        y = 48;
      }
    };

    const drawSectionHeader = (title: string) => {
      ensureSpace(32);
      y += 8;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(37, 99, 235);
      doc.text(title.toUpperCase(), margin, y);
      y += 4;
      doc.setDrawColor(203, 213, 225);
      doc.line(margin, y, pageWidth - margin, y);
      y += 14;
      doc.setTextColor(15, 23, 42);
    };

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(15, 23, 42);
    doc.text(syncedDraft.fullName || 'Student Name', margin, y);
    y += 16;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(71, 85, 105);
    if (syncedDraft.headline) {
      doc.text(syncedDraft.headline, margin, y);
      y += 14;
    }

    const contactParts = [
      syncedDraft.email,
      syncedDraft.phone,
      syncedDraft.location,
      syncedDraft.linkedin,
      syncedDraft.github,
    ].filter(Boolean);
    const contactLines = doc.splitTextToSize(contactParts.join('  |  '), maxWidth);
    doc.setFontSize(9);
    doc.text(contactLines, margin, y);
    y += contactLines.length * 12 + 4;

    if (syncedDraft.summary) {
      drawSectionHeader('Professional Summary');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      const sumLines = doc.splitTextToSize(syncedDraft.summary, maxWidth);
      doc.text(sumLines, margin, y);
      y += sumLines.length * 13 + 4;
    }

    if (syncedDraft.skills.length > 0) {
      drawSectionHeader('Technical Skills');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      const skillLines = doc.splitTextToSize(syncedDraft.skills.join(' · '), maxWidth);
      doc.text(skillLines, margin, y);
      y += skillLines.length * 13 + 4;
    }

    if (syncedDraft.education.length > 0) {
      drawSectionHeader('Education');
      for (const edu of syncedDraft.education) {
        ensureSpace(36);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text(edu.institution, margin, y);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text(edu.year, pageWidth - margin, y, { align: 'right' });
        y += 13;
        doc.text(`${edu.degree} — ${edu.score}`, margin, y);
        y += 15;
      }
    }

    if (syncedDraft.experience.length > 0) {
      drawSectionHeader('Experience');
      for (const exp of syncedDraft.experience) {
        ensureSpace(46);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text(`${exp.role} · ${exp.company}`, margin, y);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text(exp.duration, pageWidth - margin, y, { align: 'right' });
        y += 13;
        const bullets = exp.bullets
          .split('\n')
          .map((b) => b.trim())
          .filter(Boolean);
        for (const b of bullets) {
          const lines = doc.splitTextToSize(`• ${b}`, maxWidth - 8);
          ensureSpace(lines.length * 12 + 4);
          doc.text(lines, margin + 6, y);
          y += lines.length * 12 + 2;
        }
        y += 4;
      }
    }

    if (syncedDraft.projects.length > 0) {
      drawSectionHeader('Projects');
      for (const proj of syncedDraft.projects) {
        ensureSpace(40);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text(proj.title, margin, y);
        if (proj.techStack) {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(9);
          doc.setTextColor(71, 85, 105);
          doc.text(proj.techStack, pageWidth - margin, y, { align: 'right' });
          doc.setTextColor(15, 23, 42);
        }
        y += 13;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        const descLines = doc.splitTextToSize(proj.description, maxWidth);
        doc.text(descLines, margin, y);
        y += descLines.length * 12 + 6;
      }
    }

    if (syncedDraft.certifications.length > 0) {
      drawSectionHeader('Certifications & Achievements');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      for (const cert of syncedDraft.certifications) {
        const lines = doc.splitTextToSize(`• ${cert}`, maxWidth - 8);
        ensureSpace(lines.length * 12 + 4);
        doc.text(lines, margin + 6, y);
        y += lines.length * 12 + 3;
      }
    }

    const safeFile = (syncedDraft.fullName || 'Resume').replace(/[^a-zA-Z0-9]+/g, '_');
    doc.save(`${safeFile}_PlacePrep_Resume.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">ATS Resume Builder</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Edit your structured campus resume with live preview and export an ATS-compliant PDF.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Draft'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Form Editor */}
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Personal & Contact Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Full Name"
                value={draft.fullName}
                onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <input
                type="text"
                placeholder="Professional Headline"
                value={draft.headline}
                onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <input
                type="email"
                placeholder="Email"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <input
                type="text"
                placeholder="Phone"
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <input
                type="text"
                placeholder="Location"
                value={draft.location}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <input
                type="text"
                placeholder="GitHub URL"
                value={draft.github}
                onChange={(e) => setDraft({ ...draft, github: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <input
              type="text"
              placeholder="LinkedIn URL"
              value={draft.linkedin}
              onChange={(e) => setDraft({ ...draft, linkedin: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <textarea
              rows={3}
              placeholder="Professional Summary"
              value={draft.summary}
              onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-4">
            <h2 className="text-sm font-bold text-slate-900">Technical Skills (comma-separated)</h2>
            <input
              type="text"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Education */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Education</h2>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    education: [
                      ...draft.education,
                      {
                        id: `edu-${Date.now()}`,
                        institution: '',
                        degree: '',
                        year: '',
                        score: '',
                      },
                    ],
                  })
                }
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Education</span>
              </button>
            </div>
            {draft.education.map((edu, idx) => (
              <div key={edu.id} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pb-3 border-b border-slate-100">
                <input
                  type="text"
                  placeholder="Institution"
                  value={edu.institution}
                  onChange={(e) => {
                    const next = [...draft.education];
                    next[idx] = { ...edu, institution: e.target.value };
                    setDraft({ ...draft, education: next });
                  }}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  placeholder="Degree"
                  value={edu.degree}
                  onChange={(e) => {
                    const next = [...draft.education];
                    next[idx] = { ...edu, degree: e.target.value };
                    setDraft({ ...draft, education: next });
                  }}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  placeholder="Years (e.g. 2023 – 2027)"
                  value={edu.year}
                  onChange={(e) => {
                    const next = [...draft.education];
                    next[idx] = { ...edu, year: e.target.value };
                    setDraft({ ...draft, education: next });
                  }}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="CGPA / % Score"
                    value={edu.score}
                    onChange={(e) => {
                      const next = [...draft.education];
                      next[idx] = { ...edu, score: e.target.value };
                      setDraft({ ...draft, education: next });
                    }}
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <button
                    type="button"
                    aria-label="Remove education entry"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        education: draft.education.filter((item) => item.id !== edu.id),
                      })
                    }
                    className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Experience */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Internships & Experience</h2>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    experience: [
                      ...draft.experience,
                      {
                        id: `exp-${Date.now()}`,
                        company: '',
                        role: '',
                        duration: '',
                        bullets: '',
                      },
                    ],
                  })
                }
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Experience</span>
              </button>
            </div>
            {draft.experience.map((exp, idx) => (
              <div key={exp.id} className="space-y-2 pb-3 border-b border-slate-100">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Company"
                    value={exp.company}
                    onChange={(e) => {
                      const next = [...draft.experience];
                      next[idx] = { ...exp, company: e.target.value };
                      setDraft({ ...draft, experience: next });
                    }}
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="Role"
                    value={exp.role}
                    onChange={(e) => {
                      const next = [...draft.experience];
                      next[idx] = { ...exp, role: e.target.value };
                      setDraft({ ...draft, experience: next });
                    }}
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Duration"
                      value={exp.duration}
                      onChange={(e) => {
                        const next = [...draft.experience];
                        next[idx] = { ...exp, duration: e.target.value };
                        setDraft({ ...draft, experience: next });
                      }}
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      aria-label="Remove experience"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          experience: draft.experience.filter((item) => item.id !== exp.id),
                        })
                      }
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <textarea
                  rows={3}
                  placeholder="Bullet points (one achievement per line with quantified impact)"
                  value={exp.bullets}
                  onChange={(e) => {
                    const next = [...draft.experience];
                    next[idx] = { ...exp, bullets: e.target.value };
                    setDraft({ ...draft, experience: next });
                  }}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            ))}
          </div>

          {/* Projects */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Projects</h2>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    projects: [
                      ...draft.projects,
                      {
                        id: `proj-${Date.now()}`,
                        title: '',
                        techStack: '',
                        description: '',
                      },
                    ],
                  })
                }
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Project</span>
              </button>
            </div>
            {draft.projects.map((proj, idx) => (
              <div key={proj.id} className="space-y-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Project Title"
                    value={proj.title}
                    onChange={(e) => {
                      const next = [...draft.projects];
                      next[idx] = { ...proj, title: e.target.value };
                      setDraft({ ...draft, projects: next });
                    }}
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="Tech Stack"
                    value={proj.techStack}
                    onChange={(e) => {
                      const next = [...draft.projects];
                      next[idx] = { ...proj, techStack: e.target.value };
                      setDraft({ ...draft, projects: next });
                    }}
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <button
                    type="button"
                    aria-label="Remove project"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        projects: draft.projects.filter((item) => item.id !== proj.id),
                      })
                    }
                    className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  placeholder="Project impact and architecture"
                  value={proj.description}
                  onChange={(e) => {
                    const next = [...draft.projects];
                    next[idx] = { ...proj, description: e.target.value };
                    setDraft({ ...draft, projects: next });
                  }}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-4">
            <h2 className="text-sm font-bold text-slate-900">
              Certifications & Achievements (one per line)
            </h2>
            <textarea
              rows={3}
              value={certInput}
              onChange={(e) => setCertInput(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        {/* Live Document Preview */}
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
          <div className="space-y-5 text-slate-900">
            <div className="border-b border-slate-200 pb-4">
              <h2 className="text-2xl font-bold tracking-tight">
                {syncedDraft.fullName || 'Your Name'}
              </h2>
              {syncedDraft.headline && (
                <div className="text-sm font-medium text-blue-700 mt-0.5">
                  {syncedDraft.headline}
                </div>
              )}
              <div className="text-xs text-slate-600 mt-2 flex flex-wrap gap-x-2 gap-y-1">
                {[
                  syncedDraft.email,
                  syncedDraft.phone,
                  syncedDraft.location,
                  syncedDraft.linkedin,
                  syncedDraft.github,
                ]
                  .filter(Boolean)
                  .map((part, idx, arr) => (
                    <React.Fragment key={idx}>
                      <span>{part}</span>
                      {idx < arr.length - 1 && <span aria-hidden="true">·</span>}
                    </React.Fragment>
                  ))}
              </div>
            </div>

            {syncedDraft.summary && (
              <div>
                <h3 className="text-xs font-bold tracking-wider text-blue-700 uppercase border-b border-slate-200 pb-1 mb-2">
                  Professional Summary
                </h3>
                <p className="text-xs leading-relaxed text-slate-700">{syncedDraft.summary}</p>
              </div>
            )}

            {syncedDraft.skills.length > 0 && (
              <div>
                <h3 className="text-xs font-bold tracking-wider text-blue-700 uppercase border-b border-slate-200 pb-1 mb-2">
                  Technical Skills
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {syncedDraft.skills.join(' · ')}
                </p>
              </div>
            )}

            {syncedDraft.education.length > 0 && (
              <div>
                <h3 className="text-xs font-bold tracking-wider text-blue-700 uppercase border-b border-slate-200 pb-1 mb-2">
                  Education
                </h3>
                <div className="space-y-2">
                  {syncedDraft.education.map((edu) => (
                    <div key={edu.id} className="flex items-start justify-between gap-4 text-xs">
                      <div>
                        <div className="font-bold text-slate-900">{edu.institution}</div>
                        <div className="text-slate-700">
                          {edu.degree} — {edu.score}
                        </div>
                      </div>
                      <div className="font-mono text-slate-500 shrink-0">{edu.year}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {syncedDraft.experience.length > 0 && (
              <div>
                <h3 className="text-xs font-bold tracking-wider text-blue-700 uppercase border-b border-slate-200 pb-1 mb-2">
                  Experience
                </h3>
                <div className="space-y-3">
                  {syncedDraft.experience.map((exp) => (
                    <div key={exp.id} className="text-xs space-y-1">
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-bold text-slate-900">
                          {exp.role} · {exp.company}
                        </span>
                        <span className="font-mono text-slate-500 shrink-0">{exp.duration}</span>
                      </div>
                      <ul className="list-disc list-inside space-y-1 text-slate-700">
                        {exp.bullets
                          .split('\n')
                          .map((b) => b.trim())
                          .filter(Boolean)
                          .map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {syncedDraft.projects.length > 0 && (
              <div>
                <h3 className="text-xs font-bold tracking-wider text-blue-700 uppercase border-b border-slate-200 pb-1 mb-2">
                  Projects
                </h3>
                <div className="space-y-2.5">
                  {syncedDraft.projects.map((proj) => (
                    <div key={proj.id} className="text-xs space-y-0.5">
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-bold text-slate-900">{proj.title}</span>
                        <span className="text-slate-500 italic shrink-0">{proj.techStack}</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{proj.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {syncedDraft.certifications.length > 0 && (
              <div>
                <h3 className="text-xs font-bold tracking-wider text-blue-700 uppercase border-b border-slate-200 pb-1 mb-2">
                  Certifications & Achievements
                </h3>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-700">
                  {syncedDraft.certifications.map((cert, i) => (
                    <li key={i}>{cert}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

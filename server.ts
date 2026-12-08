import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  analyzeResumeWithGemini,
  evaluateInterviewWithGemini,
  generateRoadmapWithGemini,
} from './server/gemini.ts';
import {
  computeReadinessForUser,
  hashPassword,
  loadDb,
  saveDb,
  toPublicUser,
  verifyPassword,
} from './server/store.ts';
import type {
  AptitudeAttempt,
  AptitudeQuestion,
  CareerRoadmap,
  PlacementDrive,
  ResumeDraft,
  UserProfile,
} from './src/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);

interface AuthedRequest extends Request {
  authUserId?: string;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const db = loadDb();
  const session = db.sessions.find((s) => s.token === token);
  if (!session) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) {
    res.status(401).json({ error: 'User account not found.' });
    return;
  }
  req.authUserId = user.id;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.authUserId);
  if (!user || user.role !== 'admin') {
    res.status(403).json({ error: 'Placement Coordinator privileges required.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // --- Auth Routes ---
  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, branch, graduationYear, cgpa, targetRole } = req.body ?? {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim();
    const cleanPassword = String(password || '');

    if (!cleanName || cleanName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (cleanPassword.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const numericCgpa = Number(cgpa ?? 8.0);
    if (Number.isNaN(numericCgpa) || numericCgpa < 0 || numericCgpa > 10) {
      res.status(400).json({ error: 'CGPA must be between 0.0 and 10.0.' });
      return;
    }

    const db = loadDb();
    if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const userId = `stu-${crypto.randomUUID().slice(0, 8)}`;
    const newUser = {
      id: userId,
      name: cleanName,
      email: cleanEmail,
      passwordHash: hashPassword(cleanPassword),
      role: 'student' as const,
      avatarUrl: '/src/assets/images/avatar_student_lead_1796725452132.jpg',
      branch: String(branch || 'Computer Science & Engineering').trim(),
      graduationYear: Number(graduationYear || 2027),
      cgpa: Number(numericCgpa.toFixed(2)),
      targetRole: String(targetRole || 'Software Development Engineer').trim(),
      skills: ['Problem Solving', 'Git'],
      streakDays: 1,
      completedChallengeIds: [],
      placementStatus: 'Preparing' as const,
      createdAt: new Date().toISOString(),
    };

    const token = crypto.randomBytes(32).toString('hex');
    db.users.push(newUser);
    db.sessions.push({ token, userId, createdAt: new Date().toISOString() });

    // Bootstrap default resume draft and starter roadmap for new student
    db.resumes.push({
      userId,
      fullName: cleanName,
      email: cleanEmail,
      phone: '',
      location: 'Campus',
      linkedin: '',
      github: '',
      headline: `${newUser.targetRole} | ${newUser.branch} (${newUser.graduationYear})`,
      summary: `${newUser.branch} undergraduate targeting ${newUser.targetRole} roles with ${newUser.cgpa} CGPA.`,
      skills: [...newUser.skills],
      education: [
        {
          id: `edu-${crypto.randomUUID().slice(0, 6)}`,
          institution: 'University Campus',
          degree: `B.Tech in ${newUser.branch}`,
          year: `${newUser.graduationYear - 4} – ${newUser.graduationYear}`,
          score: `${newUser.cgpa} / 10.0 CGPA`,
        },
      ],
      experience: [],
      projects: [],
      certifications: [],
      updatedAt: new Date().toISOString(),
    });

    saveDb(db);
    res.status(201).json({ token, user: toPublicUser(newUser) });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '');
    if (!cleanEmail || !cleanPassword) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = loadDb();
    const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user || !verifyPassword(cleanPassword, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    db.sessions.push({ token, userId: user.id, createdAt: new Date().toISOString() });
    if (db.sessions.length > 200) {
      db.sessions = db.sessions.slice(-150);
    }
    saveDb(db);
    res.json({ token, user: toPublicUser(user) });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    const db = loadDb();
    db.sessions = db.sessions.filter((s) => s.token !== token);
    saveDb(db);
    res.json({ ok: true });
  });

  // --- Bootstrap / Workspace Snapshot ---
  app.get('/api/workspace', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const currentUser = db.users.find((u) => u.id === req.authUserId)!;
    const publicUser = toPublicUser(currentUser);
    const readiness = computeReadinessForUser(db, publicUser);

    const attempts = db.attempts
      .filter((a) => a.userId === publicUser.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const resumeAnalyses = db.resumeAnalyses
      .filter((r) => r.userId === publicUser.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const resumeDraft = db.resumes.find((r) => r.userId === publicUser.id) ?? null;

    const interviewFeedbacks = db.interviewFeedbacks
      .filter((f) => f.userId === publicUser.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const roadmap = db.roadmaps.find((rm) => rm.userId === publicUser.id) ?? null;

    res.json({
      user: publicUser,
      readiness,
      questions: db.questions,
      attempts,
      drives: db.drives,
      resumeAnalyses,
      resumeDraft,
      interviewQuestions: db.interviewQuestions,
      interviewFeedbacks,
      roadmap,
      dailyChallenges: db.dailyChallenges,
    });
  });

  // --- Student Profile Update ---
  app.put('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    const { name, branch, graduationYear, cgpa, targetRole, skills, linkedinUrl, githubUrl, bio } =
      req.body ?? {};
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUserId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    if (name !== undefined) {
      const cleanName = String(name).trim();
      if (cleanName.length < 2) {
        res.status(400).json({ error: 'Name must be at least 2 characters.' });
        return;
      }
      user.name = cleanName;
    }
    if (branch !== undefined) user.branch = String(branch).trim();
    if (graduationYear !== undefined) user.graduationYear = Number(graduationYear);
    if (cgpa !== undefined) {
      const val = Number(cgpa);
      if (Number.isNaN(val) || val < 0 || val > 10) {
        res.status(400).json({ error: 'CGPA must be between 0.0 and 10.0.' });
        return;
      }
      user.cgpa = Number(val.toFixed(2));
    }
    if (targetRole !== undefined) user.targetRole = String(targetRole).trim();
    if (Array.isArray(skills)) {
      user.skills = skills.map((s) => String(s).trim()).filter(Boolean).slice(0, 30);
    }
    if (linkedinUrl !== undefined) user.linkedinUrl = String(linkedinUrl).trim();
    if (githubUrl !== undefined) user.githubUrl = String(githubUrl).trim();
    if (bio !== undefined) user.bio = String(bio).trim().slice(0, 500);

    saveDb(db);
    const pub = toPublicUser(user);
    res.json({ user: pub, readiness: computeReadinessForUser(db, pub) });
  });

  // --- Daily Challenge Submission ---
  app.post('/api/challenges/:id/complete', requireAuth, (req: AuthedRequest, res) => {
    const { selectedIndex } = req.body ?? {};
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUserId);
    const challenge = db.dailyChallenges.find((c) => c.id === req.params.id);
    if (!user || !challenge) {
      res.status(404).json({ error: 'Challenge not found.' });
      return;
    }

    const isCorrect = Number(selectedIndex) === challenge.correctIndex;
    if (isCorrect && !user.completedChallengeIds.includes(challenge.id)) {
      user.completedChallengeIds.push(challenge.id);
      user.streakDays += 1;
      saveDb(db);
    }
    const pub = toPublicUser(user);
    res.json({
      correct: isCorrect,
      correctIndex: challenge.correctIndex,
      explanation: challenge.explanation,
      user: pub,
      readiness: computeReadinessForUser(db, pub),
    });
  });

  // --- Aptitude Attempt Submission ---
  app.post('/api/aptitude/attempts', requireAuth, (req: AuthedRequest, res) => {
    const { category, answers, timeTakenSec } = req.body ?? {};
    if (!Array.isArray(answers) || answers.length === 0) {
      res.status(400).json({ error: 'Please answer at least one question before submitting.' });
      return;
    }

    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUserId)!;

    let correctCount = 0;
    const topicAgg = new Map<
      string,
      { topic: string; category: 'Quantitative' | 'Logical' | 'Verbal'; correct: number; total: number }
    >();

    const results = answers.map((ans: { questionId: string; selectedIndex: number | null }) => {
      const q = db.questions.find((item) => item.id === ans.questionId);
      if (!q) return null;
      const isCorrect = ans.selectedIndex === q.correctIndex;
      if (isCorrect) correctCount += 1;
      const prev = topicAgg.get(q.topic) ?? {
        topic: q.topic,
        category: q.category,
        correct: 0,
        total: 0,
      };
      prev.total += 1;
      if (isCorrect) prev.correct += 1;
      topicAgg.set(q.topic, prev);
      return {
        questionId: q.id,
        selectedIndex: ans.selectedIndex,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation,
      };
    }).filter(Boolean);

    const attempt: AptitudeAttempt = {
      id: `att-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      category: category || 'Mixed',
      totalQuestions: results.length,
      correctCount,
      scorePercent: results.length > 0 ? Math.round((correctCount / results.length) * 100) : 0,
      timeTakenSec: Math.max(1, Number(timeTakenSec || 60)),
      topicBreakdown: Array.from(topicAgg.values()),
      createdAt: new Date().toISOString(),
    };

    db.attempts.unshift(attempt);
    saveDb(db);
    const pub = toPublicUser(user);
    res.status(201).json({
      attempt,
      results,
      readiness: computeReadinessForUser(db, pub),
    });
  });

  // --- Resume Builder Save ---
  app.put('/api/resume-builder', requireAuth, (req: AuthedRequest, res) => {
    const draft = req.body as Partial<ResumeDraft>;
    if (!draft.fullName || !draft.email) {
      res.status(400).json({ error: 'Full name and email are required for your resume.' });
      return;
    }

    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUserId)!;

    const cleanDraft: ResumeDraft = {
      userId: user.id,
      fullName: String(draft.fullName).trim(),
      email: String(draft.email).trim(),
      phone: String(draft.phone || '').trim(),
      location: String(draft.location || '').trim(),
      linkedin: String(draft.linkedin || '').trim(),
      github: String(draft.github || '').trim(),
      headline: String(draft.headline || '').trim(),
      summary: String(draft.summary || '').trim(),
      skills: Array.isArray(draft.skills) ? draft.skills.map((s) => String(s).trim()).filter(Boolean) : [],
      education: Array.isArray(draft.education) ? draft.education : [],
      experience: Array.isArray(draft.experience) ? draft.experience : [],
      projects: Array.isArray(draft.projects) ? draft.projects : [],
      certifications: Array.isArray(draft.certifications)
        ? draft.certifications.map((c) => String(c).trim()).filter(Boolean)
        : [],
      updatedAt: new Date().toISOString(),
    };

    const idx = db.resumes.findIndex((r) => r.userId === user.id);
    if (idx >= 0) {
      db.resumes[idx] = cleanDraft;
    } else {
      db.resumes.push(cleanDraft);
    }
    saveDb(db);
    const pub = toPublicUser(user);
    res.json({ resumeDraft: cleanDraft, readiness: computeReadinessForUser(db, pub) });
  });

  // --- AI Resume Analyzer (Gemini) ---
  app.post('/api/ai/analyze-resume', requireAuth, async (req: AuthedRequest, res) => {
    const { resumeText, fileName, targetRole } = req.body ?? {};
    const cleanText = String(resumeText || '').trim();
    if (cleanText.length < 80) {
      res.status(400).json({
        error: 'Please upload or paste at least 80 characters of resume text for accurate AI analysis.',
      });
      return;
    }

    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUserId)!;
    const role = String(targetRole || user.targetRole || 'Software Development Engineer').trim();

    try {
      const aiResult = await analyzeResumeWithGemini({ resumeText: cleanText, targetRole: role });
      const record = {
        id: `res-ana-${crypto.randomUUID().slice(0, 8)}`,
        userId: user.id,
        fileName: String(fileName || 'Uploaded_Resume.txt').slice(0, 100),
        targetRole: role,
        ...aiResult,
        overallScore: Math.max(0, Math.min(100, Math.round(aiResult.overallScore))),
        createdAt: new Date().toISOString(),
      };
      db.resumeAnalyses.unshift(record);
      saveDb(db);
      const pub = toPublicUser(user);
      res.json({ analysis: record, readiness: computeReadinessForUser(db, pub) });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'AI resume analysis failed.';
      res.status(502).json({ error: msg });
    }
  });

  // --- AI Mock Interview Feedback (Gemini) ---
  app.post('/api/ai/interview-feedback', requireAuth, async (req: AuthedRequest, res) => {
    const { questionId, answerText } = req.body ?? {};
    const cleanAnswer = String(answerText || '').trim();
    if (cleanAnswer.length < 25) {
      res.status(400).json({ error: 'Please write at least 25 characters for your interview answer.' });
      return;
    }

    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUserId)!;
    const question = db.interviewQuestions.find((q) => q.id === questionId);
    if (!question) {
      res.status(404).json({ error: 'Interview question not found.' });
      return;
    }

    try {
      const aiResult = await evaluateInterviewWithGemini({
        question: question.question,
        category: question.category,
        company: question.company,
        answerText: cleanAnswer,
      });

      const feedback = {
        id: `fb-${crypto.randomUUID().slice(0, 8)}`,
        userId: user.id,
        questionId: question.id,
        questionText: question.question,
        category: question.category,
        company: question.company,
        answerText: cleanAnswer,
        ...aiResult,
        score: Math.max(0, Math.min(100, Math.round(aiResult.score))),
        clarityScore: Math.max(0, Math.min(100, Math.round(aiResult.clarityScore))),
        technicalDepthScore: Math.max(0, Math.min(100, Math.round(aiResult.technicalDepthScore))),
        createdAt: new Date().toISOString(),
      };

      db.interviewFeedbacks.unshift(feedback);
      saveDb(db);
      const pub = toPublicUser(user);
      res.json({ feedback, readiness: computeReadinessForUser(db, pub) });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'AI interview evaluation failed.';
      res.status(502).json({ error: msg });
    }
  });

  // --- AI Personalized Career Roadmap (Gemini) ---
  app.post('/api/ai/roadmap', requireAuth, async (req: AuthedRequest, res) => {
    const { targetRole } = req.body ?? {};
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUserId)!;
    const pub = toPublicUser(user);
    const role = String(targetRole || user.targetRole || 'Software Development Engineer').trim();
    const readiness = computeReadinessForUser(db, pub);

    try {
      const aiRoadmap = await generateRoadmapWithGemini({
        targetRole: role,
        branch: user.branch,
        cgpa: user.cgpa,
        currentSkills: user.skills,
        weakTopics: readiness.weakAreas.filter((w) => w.accuracy < 75).map((w) => w.topic),
      });

      user.targetRole = role;
      const roadmap: CareerRoadmap = {
        userId: user.id,
        targetRole: role,
        summary: aiRoadmap.summary,
        recommendedLanguages: aiRoadmap.recommendedLanguages,
        skillsToLearn: aiRoadmap.skillsToLearn,
        milestones: aiRoadmap.milestones.map((m, idx) => ({
          ...m,
          id: `ms-${crypto.randomUUID().slice(0, 6)}-${idx}`,
          completed: false,
        })),
        updatedAt: new Date().toISOString(),
      };

      const existingIdx = db.roadmaps.findIndex((r) => r.userId === user.id);
      if (existingIdx >= 0) {
        db.roadmaps[existingIdx] = roadmap;
      } else {
        db.roadmaps.push(roadmap);
      }
      saveDb(db);
      const updatedPub = toPublicUser(user);
      res.json({
        roadmap,
        user: updatedPub,
        readiness: computeReadinessForUser(db, updatedPub),
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to generate personalized roadmap.';
      res.status(502).json({ error: msg });
    }
  });

  app.patch('/api/roadmap/milestones/:milestoneId', requireAuth, (req: AuthedRequest, res) => {
    const { completed } = req.body ?? {};
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUserId)!;
    const roadmap = db.roadmaps.find((r) => r.userId === user.id);
    if (!roadmap) {
      res.status(404).json({ error: 'Roadmap not found.' });
      return;
    }
    const milestone = roadmap.milestones.find((m) => m.id === req.params.milestoneId);
    if (!milestone) {
      res.status(404).json({ error: 'Milestone not found.' });
      return;
    }
    milestone.completed = Boolean(completed);
    roadmap.updatedAt = new Date().toISOString();
    saveDb(db);
    const pub = toPublicUser(user);
    res.json({ roadmap, readiness: computeReadinessForUser(db, pub) });
  });

  // --- Placement Drives Apply ---
  app.post('/api/drives/:driveId/apply', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUserId)!;
    const drive = db.drives.find((d) => d.id === req.params.driveId);
    if (!drive) {
      res.status(404).json({ error: 'Placement drive not found.' });
      return;
    }
    if (user.cgpa < drive.minCgpa) {
      res.status(400).json({
        error: `Minimum CGPA required is ${drive.minCgpa.toFixed(1)} (your profile CGPA is ${user.cgpa.toFixed(2)}).`,
      });
      return;
    }
    if (!drive.eligibleBranches.includes(user.branch)) {
      res.status(400).json({
        error: `This drive is restricted to ${drive.eligibleBranches.join(', ')}.`,
      });
      return;
    }
    if (drive.applicants.some((a) => a.userId === user.id)) {
      res.status(409).json({ error: 'You have already applied to this placement drive.' });
      return;
    }

    drive.applicants.push({
      userId: user.id,
      studentName: user.name,
      studentEmail: user.email,
      branch: user.branch,
      cgpa: user.cgpa,
      status: 'Applied',
      appliedAt: new Date().toISOString(),
    });
    saveDb(db);
    res.status(201).json({ drive });
  });

  // --- Admin / Placement Coordinator Routes ---
  app.get('/api/admin/overview', requireAuth, requireAdmin, (_req, res) => {
    const db = loadDb();
    const students = db.users
      .filter((u) => u.role === 'student')
      .map((stu) => {
        const pub = toPublicUser(stu);
        const readiness = computeReadinessForUser(db, pub);
        const attemptCount = db.attempts.filter((a) => a.userId === stu.id).length;
        const applicationsCount = db.drives.filter((d) =>
          d.applicants.some((a) => a.userId === stu.id)
        ).length;
        return {
          ...pub,
          readinessScore: readiness.overall,
          aptitudeScore: readiness.aptitude,
          resumeScore: readiness.resume,
          attemptCount,
          applicationsCount,
        };
      });

    res.json({
      students,
      drives: db.drives,
      questions: db.questions,
    });
  });

  app.patch('/api/admin/students/:studentId', requireAuth, requireAdmin, (req, res) => {
    const { placementStatus, cgpa } = req.body ?? {};
    const db = loadDb();
    const student = db.users.find((u) => u.id === req.params.studentId && u.role === 'student');
    if (!student) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    if (placementStatus && ['Preparing', 'Shortlisted', 'Placed'].includes(placementStatus)) {
      student.placementStatus = placementStatus;
    }
    if (cgpa !== undefined) {
      const val = Number(cgpa);
      if (!Number.isNaN(val) && val >= 0 && val <= 10) {
        student.cgpa = Number(val.toFixed(2));
      }
    }
    saveDb(db);
    res.json({ student: toPublicUser(student) });
  });

  app.post('/api/admin/drives', requireAuth, requireAdmin, (req, res) => {
    const {
      companyName,
      roleTitle,
      ctcPackage,
      jobType,
      location,
      minCgpa,
      eligibleBranches,
      requiredSkills,
      deadline,
      driveDate,
      rounds,
      description,
      companyPrepTips,
    } = req.body ?? {};

    if (!companyName || !roleTitle || !ctcPackage || !deadline) {
      res.status(400).json({ error: 'Company name, role title, CTC package, and deadline are required.' });
      return;
    }

    const db = loadDb();
    const drive: PlacementDrive = {
      id: `drv-${crypto.randomUUID().slice(0, 8)}`,
      companyName: String(companyName).trim(),
      roleTitle: String(roleTitle).trim(),
      ctcPackage: String(ctcPackage).trim(),
      jobType: jobType === 'Internship + PPO' ? 'Internship + PPO' : 'Full-Time',
      location: String(location || 'Bengaluru').trim(),
      minCgpa: Number(minCgpa || 7.0),
      eligibleBranches:
        Array.isArray(eligibleBranches) && eligibleBranches.length > 0
          ? eligibleBranches
          : ['Computer Science & Engineering', 'Information Technology'],
      requiredSkills: Array.isArray(requiredSkills) ? requiredSkills : ['DSA', 'Problem Solving'],
      deadline: String(deadline),
      driveDate: String(driveDate || deadline),
      rounds:
        Array.isArray(rounds) && rounds.length > 0
          ? rounds
          : ['Online Assessment', 'Technical Interview', 'HR Discussion'],
      description: String(description || 'Campus recruitment drive for graduating batch.').trim(),
      companyPrepTips:
        Array.isArray(companyPrepTips) && companyPrepTips.length > 0
          ? companyPrepTips
          : ['Review core CS fundamentals and project architecture.'],
      applicants: [],
    };

    db.drives.unshift(drive);
    saveDb(db);
    res.status(201).json({ drive });
  });

  app.delete('/api/admin/drives/:driveId', requireAuth, requireAdmin, (req, res) => {
    const db = loadDb();
    db.drives = db.drives.filter((d) => d.id !== req.params.driveId);
    saveDb(db);
    res.json({ ok: true });
  });

  app.patch('/api/admin/drives/:driveId/applicants/:userId', requireAuth, requireAdmin, (req, res) => {
    const { status } = req.body ?? {};
    const db = loadDb();
    const drive = db.drives.find((d) => d.id === req.params.driveId);
    if (!drive) {
      res.status(404).json({ error: 'Drive not found.' });
      return;
    }
    const appItem = drive.applicants.find((a) => a.userId === req.params.userId);
    if (!appItem) {
      res.status(404).json({ error: 'Applicant not found.' });
      return;
    }
    if (['Applied', 'Shortlisted', 'Interviewing', 'Selected', 'Rejected'].includes(status)) {
      appItem.status = status;
      const stu = db.users.find((u) => u.id === req.params.userId);
      if (stu) {
        if (status === 'Selected') stu.placementStatus = 'Placed';
        else if (status === 'Shortlisted' || status === 'Interviewing') stu.placementStatus = 'Shortlisted';
      }
      saveDb(db);
    }
    res.json({ drive });
  });

  app.post('/api/admin/questions', requireAuth, requireAdmin, (req, res) => {
    const { category, topic, difficulty, question, options, correctIndex, explanation } = req.body ?? {};
    if (
      !category ||
      !topic ||
      !question ||
      !Array.isArray(options) ||
      options.length !== 4 ||
      options.some((o) => !String(o).trim())
    ) {
      res.status(400).json({ error: 'Category, topic, question, and 4 non-empty options are required.' });
      return;
    }

    const db = loadDb();
    const newQ: AptitudeQuestion = {
      id: `q-${crypto.randomUUID().slice(0, 8)}`,
      category,
      topic: String(topic).trim(),
      difficulty: difficulty || 'Medium',
      question: String(question).trim(),
      options: options.map((o) => String(o).trim()),
      correctIndex: Math.max(0, Math.min(3, Number(correctIndex || 0))),
      explanation: String(explanation || 'Review standard formula and constraints for this topic.').trim(),
    };

    db.questions.unshift(newQ);
    saveDb(db);
    res.status(201).json({ question: newQ });
  });

  app.delete('/api/admin/questions/:questionId', requireAuth, requireAdmin, (req, res) => {
    const db = loadDb();
    db.questions = db.questions.filter((q) => q.id !== req.params.questionId);
    saveDb(db);
    res.json({ ok: true });
  });

  // --- Vite Dev / Production Static Serving ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PlacePrep server listening on http://localhost:${PORT}`);
  });
}

startServer();

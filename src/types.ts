export type UserRole = 'student' | 'admin';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string;
  branch: string;
  graduationYear: number;
  cgpa: number;
  targetRole: string;
  skills: string[];
  linkedinUrl?: string;
  githubUrl?: string;
  bio?: string;
  streakDays: number;
  completedChallengeIds: string[];
  placementStatus: 'Preparing' | 'Shortlisted' | 'Placed';
  createdAt: string;
}

export type AptitudeCategory = 'Quantitative' | 'Logical' | 'Verbal';

export interface AptitudeQuestion {
  id: string;
  category: AptitudeCategory;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AptitudeAttempt {
  id: string;
  userId: string;
  category: AptitudeCategory | 'Mixed';
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  timeTakenSec: number;
  topicBreakdown: {
    topic: string;
    category: AptitudeCategory;
    correct: number;
    total: number;
  }[];
  createdAt: string;
}

export interface ResumeAnalysis {
  id: string;
  userId: string;
  fileName: string;
  targetRole: string;
  overallScore: number;
  detectedSkills: string[];
  missingSections: string[];
  strengths: string[];
  improvements: string[];
  keywordGaps: string[];
  atsSummary: string;
  createdAt: string;
}

export interface ResumeExperience {
  id: string;
  company: string;
  role: string;
  duration: string;
  bullets: string;
}

export interface ResumeProject {
  id: string;
  title: string;
  techStack: string;
  link?: string;
  description: string;
}

export interface ResumeEducation {
  id: string;
  institution: string;
  degree: string;
  year: string;
  score: string;
}

export interface ResumeDraft {
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  headline: string;
  summary: string;
  skills: string[];
  education: ResumeEducation[];
  experience: ResumeExperience[];
  projects: ResumeProject[];
  certifications: string[];
  updatedAt: string;
}

export interface MockInterviewQuestion {
  id: string;
  category: 'Technical' | 'HR' | 'Company-Specific';
  company?: string;
  roleTag: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  question: string;
  sampleAnswer: string;
  keyPoints: string[];
}

export interface MockInterviewFeedback {
  id: string;
  userId: string;
  questionId: string;
  questionText: string;
  category: string;
  company?: string;
  answerText: string;
  score: number;
  clarityScore: number;
  technicalDepthScore: number;
  starAlignment: string;
  strengths: string[];
  improvements: string[];
  idealAnswerOutline: string;
  followUpQuestion: string;
  createdAt: string;
}

export interface DriveApplication {
  userId: string;
  studentName: string;
  studentEmail: string;
  branch: string;
  cgpa: number;
  status: 'Applied' | 'Shortlisted' | 'Interviewing' | 'Selected' | 'Rejected';
  appliedAt: string;
}

export interface PlacementDrive {
  id: string;
  companyName: string;
  roleTitle: string;
  ctcPackage: string;
  jobType: 'Full-Time' | 'Internship + PPO';
  location: string;
  minCgpa: number;
  eligibleBranches: string[];
  requiredSkills: string[];
  deadline: string;
  driveDate: string;
  rounds: string[];
  description: string;
  companyPrepTips: string[];
  applicants: DriveApplication[];
}

export interface RoadmapMilestone {
  id: string;
  phase: string;
  title: string;
  description: string;
  estimatedHours: number;
  resourceTitle: string;
  resourceUrl: string;
  category: 'Core Language' | 'DSA & Problem Solving' | 'System & Projects' | 'Interview Prep';
  completed: boolean;
}

export interface SkillRecommendation {
  name: string;
  priority: 'High' | 'Medium' | 'Recommended';
  reason: string;
  resourceTitle: string;
  resourceUrl: string;
}

export interface CareerRoadmap {
  userId: string;
  targetRole: string;
  summary: string;
  recommendedLanguages: string[];
  skillsToLearn: SkillRecommendation[];
  milestones: RoadmapMilestone[];
  updatedAt: string;
}

export interface DailyChallenge {
  id: string;
  dateLabel: string;
  category: 'Aptitude' | 'Coding Logic' | 'Behavioral';
  title: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  points: number;
}

export interface ReadinessBreakdown {
  overall: number;
  aptitude: number;
  resume: number;
  interview: number;
  skills: number;
  weakAreas: {
    topic: string;
    category: AptitudeCategory;
    accuracy: number;
    attempts: number;
  }[];
  recommendedActions: {
    id: string;
    title: string;
    reason: string;
    targetView: string;
    impactLabel: string;
  }[];
}

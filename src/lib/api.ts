import type {
  AptitudeAttempt,
  AptitudeQuestion,
  CareerRoadmap,
  DailyChallenge,
  MockInterviewFeedback,
  MockInterviewQuestion,
  PlacementDrive,
  ReadinessBreakdown,
  ResumeAnalysis,
  ResumeDraft,
  UserProfile,
} from '../types';

const TOKEN_KEY = 'placeprep_auth_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export interface WorkspaceSnapshot {
  user: UserProfile;
  readiness: ReadinessBreakdown;
  questions: AptitudeQuestion[];
  attempts: AptitudeAttempt[];
  drives: PlacementDrive[];
  resumeAnalyses: ResumeAnalysis[];
  resumeDraft: ResumeDraft | null;
  interviewQuestions: MockInterviewQuestion[];
  interviewFeedbacks: MockInterviewFeedback[];
  roadmap: CareerRoadmap | null;
  dailyChallenges: DailyChallenge[];
}

export interface AdminStudentRow extends UserProfile {
  readinessScore: number;
  aptitudeScore: number;
  resumeScore: number;
  attemptCount: number;
  applicationsCount: number;
}

export interface AdminOverviewData {
  students: AdminStudentRow[];
  drives: PlacementDrive[];
  questions: AptitudeQuestion[];
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  register(payload: {
    name: string;
    email: string;
    password: string;
    branch: string;
    graduationYear: number;
    cgpa: number;
    targetRole: string;
  }) {
    return request<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return request<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  logout() {
    return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  },

  getWorkspace() {
    return request<WorkspaceSnapshot>('/api/workspace');
  },

  updateProfile(payload: Partial<UserProfile>) {
    return request<{ user: UserProfile; readiness: ReadinessBreakdown }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  completeChallenge(challengeId: string, selectedIndex: number) {
    return request<{
      correct: boolean;
      correctIndex: number;
      explanation: string;
      user: UserProfile;
      readiness: ReadinessBreakdown;
    }>(`/api/challenges/${challengeId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ selectedIndex }),
    });
  },

  submitAptitudeAttempt(payload: {
    category: string;
    timeTakenSec: number;
    answers: { questionId: string; selectedIndex: number | null }[];
  }) {
    return request<{
      attempt: AptitudeAttempt;
      results: {
        questionId: string;
        selectedIndex: number | null;
        correctIndex: number;
        isCorrect: boolean;
        explanation: string;
      }[];
      readiness: ReadinessBreakdown;
    }>('/api/aptitude/attempts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  saveResumeDraft(draft: ResumeDraft) {
    return request<{ resumeDraft: ResumeDraft; readiness: ReadinessBreakdown }>('/api/resume-builder', {
      method: 'PUT',
      body: JSON.stringify(draft),
    });
  },

  analyzeResume(payload: { resumeText: string; fileName: string; targetRole: string }) {
    return request<{ analysis: ResumeAnalysis; readiness: ReadinessBreakdown }>('/api/ai/analyze-resume', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  evaluateInterview(payload: { questionId: string; answerText: string }) {
    return request<{ feedback: MockInterviewFeedback; readiness: ReadinessBreakdown }>(
      '/api/ai/interview-feedback',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  generateRoadmap(targetRole: string) {
    return request<{ roadmap: CareerRoadmap; user: UserProfile; readiness: ReadinessBreakdown }>(
      '/api/ai/roadmap',
      {
        method: 'POST',
        body: JSON.stringify({ targetRole }),
      }
    );
  },

  toggleMilestone(milestoneId: string, completed: boolean) {
    return request<{ roadmap: CareerRoadmap; readiness: ReadinessBreakdown }>(
      `/api/roadmap/milestones/${milestoneId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ completed }),
      }
    );
  },

  applyToDrive(driveId: string) {
    return request<{ drive: PlacementDrive }>(`/api/drives/${driveId}/apply`, {
      method: 'POST',
    });
  },

  admin: {
    getOverview() {
      return request<AdminOverviewData>('/api/admin/overview');
    },
    updateStudent(studentId: string, payload: { placementStatus?: string; cgpa?: number }) {
      return request<{ student: UserProfile }>(`/api/admin/students/${studentId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    createDrive(payload: Partial<PlacementDrive>) {
      return request<{ drive: PlacementDrive }>('/api/admin/drives', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    deleteDrive(driveId: string) {
      return request<{ ok: boolean }>(`/api/admin/drives/${driveId}`, {
        method: 'DELETE',
      });
    },
    updateApplicantStatus(driveId: string, userId: string, status: string) {
      return request<{ drive: PlacementDrive }>(
        `/api/admin/drives/${driveId}/applicants/${userId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        }
      );
    },
    createQuestion(payload: Partial<AptitudeQuestion>) {
      return request<{ question: AptitudeQuestion }>('/api/admin/questions', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    deleteQuestion(questionId: string) {
      return request<{ ok: boolean }>(`/api/admin/questions/${questionId}`, {
        method: 'DELETE',
      });
    },
  },
};

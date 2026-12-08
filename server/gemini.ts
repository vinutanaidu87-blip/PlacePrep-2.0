import { GoogleGenAI, Type } from '@google/genai';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function analyzeResumeWithGemini(params: {
  resumeText: string;
  targetRole: string;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Analyze this student's resume for the target campus placement role "${params.targetRole}".
Provide a realistic, rigorous ATS & recruiter evaluation based strictly on the resume content provided.

Resume Content:
"""
${params.resumeText.slice(0, 14000)}
"""`,
    config: {
      systemInstruction:
        'You are a senior university placement advisor and technical recruiter. Score resumes fairly (typically 45-95), identify concrete missing sections, extract real skills present, and provide actionable bullet-level improvements.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallScore: { type: Type.INTEGER, description: 'ATS and quality score from 0 to 100.' },
          detectedSkills: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Technical and professional skills found in the resume.',
          },
          missingSections: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Important resume sections or details missing or weak.',
          },
          strengths: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Concrete strengths of the resume.',
          },
          improvements: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Actionable bullet-level suggestions to improve placement shortlist rate.',
          },
          keywordGaps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'High-value role keywords missing from the resume.',
          },
          atsSummary: {
            type: Type.STRING,
            description: 'Concise 2-sentence executive summary of placement readiness.',
          },
        },
        required: [
          'overallScore',
          'detectedSkills',
          'missingSections',
          'strengths',
          'improvements',
          'keywordGaps',
          'atsSummary',
        ],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text) as {
    overallScore: number;
    detectedSkills: string[];
    missingSections: string[];
    strengths: string[];
    improvements: string[];
    keywordGaps: string[];
    atsSummary: string;
  };
}

export async function evaluateInterviewWithGemini(params: {
  question: string;
  category: string;
  company?: string;
  answerText: string;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Evaluate a student's mock interview response.
Category: ${params.category}${params.company ? ` (${params.company})` : ''}
Interview Question: ${params.question}

Student Answer:
"""
${params.answerText.slice(0, 6000)}
"""`,
    config: {
      systemInstruction:
        'You are a structured campus technical and HR hiring panelist. Grade answers accurately on clarity, depth, and structure (STAR for HR, complexity/trade-offs for Technical). Never inflate empty or vague answers.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER, description: 'Overall interview score 0-100.' },
          clarityScore: { type: Type.INTEGER, description: 'Communication clarity score 0-100.' },
          technicalDepthScore: { type: Type.INTEGER, description: 'Depth and relevance score 0-100.' },
          starAlignment: { type: Type.STRING, description: 'Short 3-6 word assessment of structure.' },
          strengths: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          improvements: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          idealAnswerOutline: {
            type: Type.STRING,
            description: 'Step-by-step outline of an ideal high-scoring answer.',
          },
          followUpQuestion: {
            type: Type.STRING,
            description: 'A realistic follow-up question an interviewer would ask next.',
          },
        },
        required: [
          'score',
          'clarityScore',
          'technicalDepthScore',
          'starAlignment',
          'strengths',
          'improvements',
          'idealAnswerOutline',
          'followUpQuestion',
        ],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text) as {
    score: number;
    clarityScore: number;
    technicalDepthScore: number;
    starAlignment: string;
    strengths: string[];
    improvements: string[];
    idealAnswerOutline: string;
    followUpQuestion: string;
  };
}

export async function generateRoadmapWithGemini(params: {
  targetRole: string;
  branch: string;
  cgpa: number;
  currentSkills: string[];
  weakTopics: string[];
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Create a personalized 6-week campus placement roadmap for a student with:
- Target Role: ${params.targetRole}
- Academic Branch: ${params.branch}
- CGPA: ${params.cgpa}
- Current Skills: ${params.currentSkills.join(', ') || 'Foundational programming'}
- Weak Aptitude Areas: ${params.weakTopics.join(', ') || 'None identified yet'}`,
    config: {
      systemInstruction:
        'You are an expert campus placement strategist. Create practical, realistic milestones, programming language recommendations, and reputable free/official documentation links.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING, description: '2-sentence personalized strategy overview.' },
          recommendedLanguages: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          skillsToLearn: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                priority: { type: Type.STRING, description: 'High, Medium, or Recommended' },
                reason: { type: Type.STRING },
                resourceTitle: { type: Type.STRING },
                resourceUrl: { type: Type.STRING },
              },
              required: ['name', 'priority', 'reason', 'resourceTitle', 'resourceUrl'],
            },
          },
          milestones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                phase: { type: Type.STRING, description: 'e.g. Phase 1 · Weeks 1–2' },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                estimatedHours: { type: Type.INTEGER },
                resourceTitle: { type: Type.STRING },
                resourceUrl: { type: Type.STRING },
                category: {
                  type: Type.STRING,
                  description: 'One of: Core Language, DSA & Problem Solving, System & Projects, Interview Prep',
                },
              },
              required: [
                'phase',
                'title',
                'description',
                'estimatedHours',
                'resourceTitle',
                'resourceUrl',
                'category',
              ],
            },
          },
        },
        required: ['summary', 'recommendedLanguages', 'skillsToLearn', 'milestones'],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text) as {
    summary: string;
    recommendedLanguages: string[];
    skillsToLearn: {
      name: string;
      priority: 'High' | 'Medium' | 'Recommended';
      reason: string;
      resourceTitle: string;
      resourceUrl: string;
    }[];
    milestones: {
      phase: string;
      title: string;
      description: string;
      estimatedHours: number;
      resourceTitle: string;
      resourceUrl: string;
      category: 'Core Language' | 'DSA & Problem Solving' | 'System & Projects' | 'Interview Prep';
    }[];
  };
}

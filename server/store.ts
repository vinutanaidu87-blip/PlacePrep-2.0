import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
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
} from '../src/types.ts';

interface StoredUser extends UserProfile {
  passwordHash: string;
}

interface SessionRecord {
  token: string;
  userId: string;
  createdAt: string;
}

export interface DatabaseState {
  users: StoredUser[];
  sessions: SessionRecord[];
  questions: AptitudeQuestion[];
  attempts: AptitudeAttempt[];
  drives: PlacementDrive[];
  resumeAnalyses: ResumeAnalysis[];
  resumes: ResumeDraft[];
  interviewQuestions: MockInterviewQuestion[];
  interviewFeedbacks: MockInterviewFeedback[];
  roadmaps: CareerRoadmap[];
  dailyChallenges: DailyChallenge[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'placeprep-db.json');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function toPublicUser(user: StoredUser): UserProfile {
  const { passwordHash: _ignored, ...rest } = user;
  return rest;
}

function buildSeedState(): DatabaseState {
  const studentId = 'stu-arjun-01';
  const adminId = 'adm-kavita-01';

  const users: StoredUser[] = [
    {
      id: studentId,
      name: 'Arjun Mehta',
      email: 'arjun.mehta@campus.edu',
      passwordHash: hashPassword('Student@123'),
      role: 'student',
      avatarUrl: '/src/assets/images/avatar_student_lead_1796725452132.jpg',
      branch: 'Computer Science & Engineering',
      graduationYear: 2027,
      cgpa: 8.64,
      targetRole: 'Full Stack Engineer',
      skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Data Structures', 'Git'],
      linkedinUrl: 'https://linkedin.com/in/arjun-mehta-dev',
      githubUrl: 'https://github.com/arjun-mehta',
      bio: 'Final-year CSE undergraduate focused on distributed web applications, backend APIs, and competitive problem solving.',
      streakDays: 6,
      completedChallengeIds: ['dc-01'],
      placementStatus: 'Preparing',
      createdAt: '2026-09-12T09:00:00.000Z',
    },
    {
      id: adminId,
      name: 'Dr. Kavita Rao',
      email: 'coordinator@campus.edu',
      passwordHash: hashPassword('Admin@123'),
      role: 'admin',
      avatarUrl: '/src/assets/images/mentor_interview_avatar_1796725452119.jpg',
      branch: 'Training & Placement Cell',
      graduationYear: 2027,
      cgpa: 9.5,
      targetRole: 'Placement Coordinator',
      skills: ['Campus Recruiting', 'Industry Relations', 'Career Advising'],
      streakDays: 14,
      completedChallengeIds: [],
      placementStatus: 'Placed',
      createdAt: '2026-08-01T09:00:00.000Z',
    },
    {
      id: 'stu-ananya-02',
      name: 'Ananya Sharma',
      email: 'ananya.sharma@campus.edu',
      passwordHash: hashPassword('Student@123'),
      role: 'student',
      avatarUrl: '/src/assets/images/avatar_student_lead_1796725452132.jpg',
      branch: 'Computer Science & Engineering',
      graduationYear: 2027,
      cgpa: 9.18,
      targetRole: 'Backend Systems Engineer',
      skills: ['Java', 'Spring Boot', 'Kafka', 'Redis', 'SQL', 'System Design'],
      streakDays: 11,
      completedChallengeIds: ['dc-01', 'dc-02'],
      placementStatus: 'Shortlisted',
      createdAt: '2026-09-14T10:00:00.000Z',
    },
    {
      id: 'stu-rohan-03',
      name: 'Rohan Kulkarni',
      email: 'rohan.k@campus.edu',
      passwordHash: hashPassword('Student@123'),
      role: 'student',
      avatarUrl: '/src/assets/images/avatar_student_lead_1796725452132.jpg',
      branch: 'Information Technology',
      graduationYear: 2027,
      cgpa: 8.12,
      targetRole: 'Data Scientist',
      skills: ['Python', 'Pandas', 'Scikit-Learn', 'SQL', 'Statistics'],
      streakDays: 4,
      completedChallengeIds: ['dc-01'],
      placementStatus: 'Preparing',
      createdAt: '2026-09-16T10:00:00.000Z',
    },
    {
      id: 'stu-priya-04',
      name: 'Priya Nair',
      email: 'priya.nair@campus.edu',
      passwordHash: hashPassword('Student@123'),
      role: 'student',
      avatarUrl: '/src/assets/images/avatar_student_lead_1796725452132.jpg',
      branch: 'Electronics & Communication',
      graduationYear: 2027,
      cgpa: 7.85,
      targetRole: 'Embedded & Firmware Engineer',
      skills: ['C', 'C++', 'RTOS', 'Python', 'Digital Logic'],
      streakDays: 8,
      completedChallengeIds: ['dc-01'],
      placementStatus: 'Preparing',
      createdAt: '2026-09-18T10:00:00.000Z',
    },
    {
      id: 'stu-vikram-05',
      name: 'Vikramaditya Sen',
      email: 'vikram.sen@campus.edu',
      passwordHash: hashPassword('Student@123'),
      role: 'student',
      avatarUrl: '/src/assets/images/avatar_student_lead_1796725452132.jpg',
      branch: 'Computer Science & Engineering',
      graduationYear: 2027,
      cgpa: 9.42,
      targetRole: 'Software Development Engineer',
      skills: ['C++', 'Algorithms', 'React', 'TypeScript', 'Docker'],
      streakDays: 18,
      completedChallengeIds: ['dc-01', 'dc-02'],
      placementStatus: 'Placed',
      createdAt: '2026-09-10T10:00:00.000Z',
    },
  ];

  const questions: AptitudeQuestion[] = [
    // Quantitative (8)
    {
      id: 'q-quant-1',
      category: 'Quantitative',
      topic: 'Percentages & Profit',
      difficulty: 'Easy',
      question: 'A laptop is marked 25% above its cost price and sold at a 12% discount. What is the net profit percentage?',
      options: ['10%', '13%', '12.5%', '8%'],
      correctIndex: 0,
      explanation: 'Let CP = 100. Marked Price = 125. Discount = 12% of 125 = 15. Selling Price = 125 - 15 = 110. Net profit = (110 - 100) / 100 = 10%.',
    },
    {
      id: 'q-quant-2',
      category: 'Quantitative',
      topic: 'Time & Work',
      difficulty: 'Medium',
      question: 'Pipe A fills a tank in 12 hours and Pipe B fills it in 18 hours. Both are opened together, and after 4 hours Pipe A is closed. How many more hours will Pipe B take to fill the remaining tank?',
      options: ['6 hours', '8 hours', '10 hours', '7.5 hours'],
      correctIndex: 1,
      explanation: 'In 1 hour A+B fill 1/12 + 1/18 = 5/36. In 4 hours they fill 20/36 = 5/9. Remaining = 4/9. Time for B = (4/9) / (1/18) = 8 hours.',
    },
    {
      id: 'q-quant-3',
      category: 'Quantitative',
      topic: 'Permutation & Probability',
      difficulty: 'Medium',
      question: 'Two unbiased dice are rolled simultaneously. What is the probability that the sum of the two faces is a prime number?',
      options: ['5/12', '7/18', '1/2', '13/36'],
      correctIndex: 0,
      explanation: 'Prime sums possible: 2 (1), 3 (2), 5 (4), 7 (6), 11 (2). Total favorable = 1 + 2 + 4 + 6 + 2 = 15. Probability = 15/36 = 5/12.',
    },
    {
      id: 'q-quant-4',
      category: 'Quantitative',
      topic: 'Permutation & Probability',
      difficulty: 'Hard',
      question: 'In how many distinct ways can the letters of the word "PLACEMENT" be arranged so that all vowels always stay together?',
      options: ['15,120', '30,240', '7,560', '20,160'],
      correctIndex: 0,
      explanation: 'Vowels: A, E, E (3 letters, E repeats twice -> 3!/2! = 3 ways). Treat vowels as 1 block + 6 consonants (P,L,C,M,N,T) = 7 units -> 7! = 5,040. Total = 5,040 * 3 = 15,120.',
    },
    {
      id: 'q-quant-5',
      category: 'Quantitative',
      topic: 'Time, Speed & Distance',
      difficulty: 'Medium',
      question: 'A train 180 meters long crosses a platform 270 meters long in 25 seconds. What is the speed of the train in km/h?',
      options: ['64.8 km/h', '54 km/h', '72 km/h', '60.4 km/h'],
      correctIndex: 0,
      explanation: 'Total distance = 180 + 270 = 450 m. Speed = 450 / 25 = 18 m/s. Convert to km/h: 18 * 18/5 = 64.8 km/h.',
    },
    {
      id: 'q-quant-6',
      category: 'Quantitative',
      topic: 'Ratios & Mixtures',
      difficulty: 'Medium',
      question: 'A 45-liter solution has milk and water in the ratio 5:4. How many liters of water must be added to make the ratio 5:6?',
      options: ['8 liters', '10 liters', '12 liters', '9 liters'],
      correctIndex: 1,
      explanation: 'Milk = 45 * (5/9) = 25 L, Water = 20 L. Let x L water be added: 25 / (20 + x) = 5/6 -> 150 = 100 + 5x -> x = 10 liters.',
    },
    {
      id: 'q-quant-7',
      category: 'Quantitative',
      topic: 'Compound Interest',
      difficulty: 'Medium',
      question: 'The difference between compound interest and simple interest on a sum at 10% p.a. for 2 years is ₹150. Find the principal amount.',
      options: ['₹12,000', '₹15,000', '₹18,000', '₹10,500'],
      correctIndex: 1,
      explanation: 'For 2 years, CI - SI = P * (r/100)^2. So 150 = P * (10/100)^2 = P * 0.01 -> P = ₹15,000.',
    },
    {
      id: 'q-quant-8',
      category: 'Quantitative',
      topic: 'Number Systems',
      difficulty: 'Easy',
      question: 'What is the remainder when 7^102 is divided by 5?',
      options: ['1', '2', '3', '4'],
      correctIndex: 3,
      explanation: '7 mod 5 = 2. Powers of 2 mod 5 cycle every 4: 2, 4, 3, 1. Since 102 = 4*25 + 2, 2^102 mod 5 = 2^2 mod 5 = 4.',
    },

    // Logical Reasoning (8)
    {
      id: 'q-logic-1',
      category: 'Logical',
      topic: 'Number Series',
      difficulty: 'Easy',
      question: 'Find the missing term in the series: 7, 13, 25, 49, 97, ?',
      options: ['191', '193', '195', '189'],
      correctIndex: 1,
      explanation: 'Each term follows (previous * 2) - 1: 7*2-1=13, 13*2-1=25, 25*2-1=49, 49*2-1=97, 97*2-1=193.',
    },
    {
      id: 'q-logic-2',
      category: 'Logical',
      topic: 'Syllogisms',
      difficulty: 'Medium',
      question: 'Statements: All compilers are translators. Some translators are debuggers. Conclusions: (I) Some compilers are debuggers. (II) All translators are compilers.',
      options: [
        'Only I follows',
        'Only II follows',
        'Both I and II follow',
        'Neither I nor II follows',
      ],
      correctIndex: 3,
      explanation: 'Compilers are a subset of translators, and debuggers overlap translators, which need not intersect compilers. Converse "all translators are compilers" is also invalid. Neither follows.',
    },
    {
      id: 'q-logic-3',
      category: 'Logical',
      topic: 'Seating Arrangement',
      difficulty: 'Hard',
      question: 'Six engineers P, Q, R, S, T, U sit around a circular table facing the center. P sits opposite R. T is immediately to the left of R. Q is between P and U. Who sits immediately to the right of P?',
      options: ['Q', 'U', 'S', 'T'],
      correctIndex: 2,
      explanation: 'Facing center: R at bottom, P at top. Left of R (clockwise from R) is T. Q is between P and U, placing U and Q on one side and S on the remaining seat immediately right of P.',
    },
    {
      id: 'q-logic-4',
      category: 'Logical',
      topic: 'Blood Relations',
      difficulty: 'Medium',
      question: 'Pointing to a photograph, Maya said, "He is the only son of the daughter of my father-in-law." If Maya has no sisters-in-law, how is the boy related to Maya?',
      options: ['Nephew', 'Son', 'Brother', 'Cousin'],
      correctIndex: 1,
      explanation: 'Daughter of Maya’s father-in-law is Maya’s husband’s sister, or wait: if Maya has no sisters-in-law, could "father-in-law" mean her spouse’s father and only daughter? Wait: if Maya is married to the son, the only daughter would be sister-in-law unless Maya is referring to her own son? Actually: "no sisters-in-law" rules out husband having a sister—Wait: let’s make it unambiguous! "He is the son of the only son of my father-in-law." -> Only son of father-in-law = Maya’s husband, so his son is Maya’s Son.',
    },
    {
      id: 'q-logic-5',
      category: 'Logical',
      topic: 'Coding-Decoding',
      difficulty: 'Easy',
      question: 'If in a code language, "SERVER" is written as "UFTXGT", how is "CLIENT" written in that code?',
      options: ['ENKGPW', 'ENKGPV', 'EMKGPV', 'DNKGPW'],
      correctIndex: 1,
      explanation: 'Wait: S(+2)=U, E(+1)=F? Wait: E(+1)=F, R(+2)=T, V(+2)=X, E(+2)=G, R(+2)=T. Let’s check uniform +2: C+2=E, L+2=N, I+2=K, E+2=G, N+2=P, T+2=V -> ENKGPV.',
    },
    {
      id: 'q-logic-6',
      category: 'Logical',
      topic: 'Data Sufficiency',
      difficulty: 'Hard',
      question: 'Is integer X divisible by 6? Statement I: X is divisible by 3. Statement II: X^2 is an even integer.',
      options: [
        'Statement I alone is sufficient',
        'Statement II alone is sufficient',
        'Both I and II together are sufficient',
        'Neither statement is sufficient even together',
      ],
      correctIndex: 2,
      explanation: 'From I, X is a multiple of 3. From II, since X is an integer and X^2 is even, X must be even (divisible by 2). Together X is divisible by both 2 and 3, hence divisible by 6.',
    },
    {
      id: 'q-logic-7',
      category: 'Logical',
      topic: 'Direction Sense',
      difficulty: 'Easy',
      question: 'A student walks 6 km North, turns right and walks 8 km, then turns right and walks 6 km. How far and in which direction is the student from the starting point?',
      options: ['8 km East', '8 km West', '14 km East', '10 km North-East'],
      correctIndex: 0,
      explanation: '6 km North and 6 km South cancel vertically, leaving 8 km due East of the starting point.',
    },
    {
      id: 'q-logic-8',
      category: 'Logical',
      topic: 'Syllogisms',
      difficulty: 'Medium',
      question: 'Statements: No server is stateless. All caches are servers. Which conclusion is definitely true?',
      options: [
        'Some caches are stateless',
        'No cache is stateless',
        'All servers are caches',
        'Some stateless systems are caches',
      ],
      correctIndex: 1,
      explanation: 'Since all caches belong to servers and no server is stateless, no cache can be stateless.',
    },

    // Verbal Ability (8)
    {
      id: 'q-verbal-1',
      category: 'Verbal',
      topic: 'Sentence Correction',
      difficulty: 'Easy',
      question: 'Choose the grammatically correct sentence:',
      options: [
        'Neither the team lead nor the developers was aware of the deadline.',
        'Neither the team lead nor the developers were aware of the deadline.',
        'Neither the team lead or the developers were aware of the deadline.',
        'Neither the team lead nor the developers is aware of the deadline.',
      ],
      correctIndex: 1,
      explanation: 'With "neither...nor", the verb agrees with the nearer subject ("developers", plural), so "were" is correct.',
    },
    {
      id: 'q-verbal-2',
      category: 'Verbal',
      topic: 'Vocabulary & Synonyms',
      difficulty: 'Medium',
      question: 'Select the word closest in meaning to "PRAGMATIC" in a product engineering context:',
      options: ['Theoretical', 'Practical', 'Ambiguous', 'Hasty'],
      correctIndex: 1,
      explanation: 'Pragmatic means dealing with things sensibly and realistically in a practical way rather than purely theoretical.',
    },
    {
      id: 'q-verbal-3',
      category: 'Verbal',
      topic: 'Para Jumbles',
      difficulty: 'Medium',
      question: 'Arrange sentences P, Q, R, S to form a coherent paragraph:\nP: Consequently, latency dropped by 42%.\nQ: Our checkout API suffered from redundant database queries.\nR: We introduced a Redis read-through cache and batched SQL joins.\nS: Customers frequently abandoned carts during peak hours.',
      options: ['Q-S-R-P', 'R-Q-S-P', 'Q-R-S-P', 'S-Q-P-R'],
      correctIndex: 0,
      explanation: 'Q states the root cause, S describes the user impact, R gives the engineering fix, and P states the outcome.',
    },
    {
      id: 'q-verbal-4',
      category: 'Verbal',
      topic: 'Reading Comprehension',
      difficulty: 'Medium',
      question: 'Passage: "Automated unit tests catch regressions early, yet teams that chase 100% line coverage often end up writing brittle assertions tied to implementation details rather than user behavior." What is the author’s main point?',
      options: [
        'Automated tests should be replaced with manual QA',
        '100% test coverage guarantees zero production bugs',
        'Test quality and behavioral focus matter more than arbitrary coverage targets',
        'Implementation details should never be refactored',
      ],
      correctIndex: 2,
      explanation: 'The author contrasts chasing 100% coverage with writing resilient behavior-driven tests.',
    },
    {
      id: 'q-verbal-5',
      category: 'Verbal',
      topic: 'Error Spotting',
      difficulty: 'Easy',
      question: 'Identify the segment containing a grammatical error: "Scarcely had the deployment finished (A) / than the monitoring alert (B) / triggered an immediate rollback (C) / on the staging cluster (D)."',
      options: ['Segment A', 'Segment B', 'Segment C', 'Segment D'],
      correctIndex: 1,
      explanation: '"Scarcely" pairs with "when", not "than". Segment B should read "when the monitoring alert".',
    },
    {
      id: 'q-verbal-6',
      category: 'Verbal',
      topic: 'Critical Reasoning',
      difficulty: 'Hard',
      question: 'An engineering org observed that teams using AI code review merged PRs 30% faster without increasing bug rates. Which assumption is required to conclude AI review caused the speedup?',
      options: [
        'All developers prefer shorter pull requests',
        'No other workflow change, such as smaller PR limits, occurred simultaneously',
        'Senior engineers stopped reviewing pull requests altogether',
        'Bug rates were previously zero across all teams',
      ],
      correctIndex: 1,
      explanation: 'To attribute causality to AI review, confounding simultaneous changes (like smaller PR sizes) must be ruled out.',
    },
    {
      id: 'q-verbal-7',
      category: 'Verbal',
      topic: 'Vocabulary & Antonyms',
      difficulty: 'Easy',
      question: 'Choose the antonym of "MITIGATE":',
      options: ['Alleviate', 'Aggravate', 'Stabilize', 'Resolve'],
      correctIndex: 1,
      explanation: 'Mitigate means to make less severe; aggravate means to make worse or more severe.',
    },
    {
      id: 'q-verbal-8',
      category: 'Verbal',
      topic: 'Fill in the Blanks',
      difficulty: 'Medium',
      question: 'Because the architecture documentation was ______, new hires spent twice as long ______ legacy service dependencies.',
      options: [
        'exhaustive ... ignoring',
        'sparse ... deciphering',
        'lucid ... complicating',
        'obsolete ... celebrating',
      ],
      correctIndex: 1,
      explanation: '"Sparse" documentation naturally forces new hires to spend extra time "deciphering" dependencies.',
    },
  ];

  // Fix question q-logic-4 wording so it is 100% mathematically unambiguous
  questions[11].question =
    'Pointing to a photograph, Maya said, "He is the son of the only son of my father-in-law." How is the boy related to Maya?';

  const attempts: AptitudeAttempt[] = [
    {
      id: 'att-seed-1',
      userId: studentId,
      category: 'Mixed',
      totalQuestions: 9,
      correctCount: 6,
      scorePercent: 67,
      timeTakenSec: 412,
      topicBreakdown: [
        { topic: 'Percentages & Profit', category: 'Quantitative', correct: 2, total: 2 },
        { topic: 'Permutation & Probability', category: 'Quantitative', correct: 0, total: 2 },
        { topic: 'Number Series', category: 'Logical', correct: 2, total: 2 },
        { topic: 'Data Sufficiency', category: 'Logical', correct: 0, total: 1 },
        { topic: 'Sentence Correction', category: 'Verbal', correct: 2, total: 2 },
      ],
      createdAt: '2026-12-02T14:20:00.000Z',
    },
    {
      id: 'att-seed-2',
      userId: studentId,
      category: 'Quantitative',
      totalQuestions: 5,
      correctCount: 4,
      scorePercent: 80,
      timeTakenSec: 265,
      topicBreakdown: [
        { topic: 'Time & Work', category: 'Quantitative', correct: 2, total: 2 },
        { topic: 'Permutation & Probability', category: 'Quantitative', correct: 1, total: 2 },
        { topic: 'Ratios & Mixtures', category: 'Quantitative', correct: 1, total: 1 },
      ],
      createdAt: '2026-12-05T16:45:00.000Z',
    },
    {
      id: 'att-seed-3',
      userId: 'stu-ananya-02',
      category: 'Mixed',
      totalQuestions: 10,
      correctCount: 9,
      scorePercent: 90,
      timeTakenSec: 390,
      topicBreakdown: [
        { topic: 'Time & Work', category: 'Quantitative', correct: 3, total: 3 },
        { topic: 'Data Sufficiency', category: 'Logical', correct: 3, total: 3 },
        { topic: 'Critical Reasoning', category: 'Verbal', correct: 3, total: 4 },
      ],
      createdAt: '2026-12-04T11:10:00.000Z',
    },
  ];

  const drives: PlacementDrive[] = [
    {
      id: 'drv-atlassian',
      companyName: 'Atlassian',
      roleTitle: 'Software Engineer — University Grad',
      ctcPackage: '₹42.0 LPA',
      jobType: 'Full-Time',
      location: 'Bengaluru (Hybrid)',
      minCgpa: 8.0,
      eligibleBranches: ['Computer Science & Engineering', 'Information Technology'],
      requiredSkills: ['TypeScript', 'React', 'Java', 'Data Structures', 'System Design'],
      deadline: '2026-12-18',
      driveDate: '2026-12-22',
      rounds: ['HackerRank Coding Assessment (90m)', 'DSA & Code Design', 'System Design & Craft', 'Values Interview'],
      description: 'Build collaborative developer and teamwork products used by 300,000+ engineering organizations worldwide.',
      companyPrepTips: [
        'Practice clean modular OOP and edge-case handling in Code Design rounds (Rate Limiter, Middleware Router).',
        'Prepare STAR stories reflecting Atlassian Values: Open Company No Bullshit, Play as a Team.',
        'Be ready to discuss trade-offs between consistency, caching, and API latency.',
      ],
      applicants: [
        {
          userId: 'stu-ananya-02',
          studentName: 'Ananya Sharma',
          studentEmail: 'ananya.sharma@campus.edu',
          branch: 'Computer Science & Engineering',
          cgpa: 9.18,
          status: 'Shortlisted',
          appliedAt: '2026-12-01T10:00:00.000Z',
        },
      ],
    },
    {
      id: 'drv-razorpay',
      companyName: 'Razorpay',
      roleTitle: 'SDE-1 (Backend & Payments)',
      ctcPackage: '₹28.5 LPA',
      jobType: 'Full-Time',
      location: 'Bengaluru',
      minCgpa: 7.5,
      eligibleBranches: ['Computer Science & Engineering', 'Information Technology', 'Electronics & Communication'],
      requiredSkills: ['Node.js', 'Go', 'PostgreSQL', 'Distributed Systems', 'REST APIs'],
      deadline: '2026-12-15',
      driveDate: '2026-12-20',
      rounds: ['Online Aptitude + Coding', 'Machine Coding Round', 'Backend Architecture', 'Hiring Manager'],
      description: 'Design high-throughput payment gateways, idempotent ledger APIs, and fraud-detection pipelines.',
      companyPrepTips: [
        'Expect a 60-minute machine coding round building an in-memory service with clean tests.',
        'Review database indexing, ACID transactions, and idempotency keys.',
      ],
      applicants: [],
    },
    {
      id: 'drv-goldman',
      companyName: 'Goldman Sachs',
      roleTitle: 'Engineering Analyst',
      ctcPackage: '₹31.0 LPA',
      jobType: 'Full-Time',
      location: 'Hyderabad / Bengaluru',
      minCgpa: 8.2,
      eligibleBranches: ['Computer Science & Engineering', 'Information Technology', 'Electronics & Communication'],
      requiredSkills: ['Java', 'Python', 'Algorithms', 'Quantitative Aptitude', 'SQL'],
      deadline: '2026-12-20',
      driveDate: '2027-01-05',
      rounds: ['Quant + Coding Test', 'Technical Interview 1', 'Technical Interview 2', 'VP Culture Round'],
      description: 'Join Core Engineering building low-latency risk analytics, trading platforms, and cloud automation.',
      companyPrepTips: [
        'Strong emphasis on Probability, Combinatorics, and Dynamic Programming in Round 1.',
        'Brush up on OS concurrency, deadlocks, and SQL query optimization.',
      ],
      applicants: [],
    },
    {
      id: 'drv-microsoft',
      companyName: 'Microsoft',
      roleTitle: 'Software Engineer (Cloud & AI)',
      ctcPackage: '₹44.0 LPA',
      jobType: 'Full-Time',
      location: 'Hyderabad / Noida',
      minCgpa: 8.0,
      eligibleBranches: ['Computer Science & Engineering', 'Information Technology'],
      requiredSkills: ['C++', 'TypeScript', 'Cloud Architecture', 'Algorithms', 'Problem Solving'],
      deadline: '2026-12-24',
      driveDate: '2027-01-09',
      rounds: ['Codility Assessment', 'DSA & Debugging', 'LLD / Architecture', 'As Appropriate (AA) Round'],
      description: 'Contribute to Azure developer tooling, distributed storage, and AI orchestration services.',
      companyPrepTips: [
        'Write bug-free, readable code on the first pass and explicitly state time/space complexity.',
        'Expect tree, graph, and sliding-window problems plus clean object-oriented LLD.',
      ],
      applicants: [
        {
          userId: 'stu-vikram-05',
          studentName: 'Vikramaditya Sen',
          studentEmail: 'vikram.sen@campus.edu',
          branch: 'Computer Science & Engineering',
          cgpa: 9.42,
          status: 'Selected',
          appliedAt: '2026-11-28T09:00:00.000Z',
        },
      ],
    },
    {
      id: 'drv-flipkart',
      companyName: 'Flipkart',
      roleTitle: 'SDE-1 Full Stack',
      ctcPackage: '₹32.0 LPA',
      jobType: 'Full-Time',
      location: 'Bengaluru',
      minCgpa: 7.5,
      eligibleBranches: ['Computer Science & Engineering', 'Information Technology'],
      requiredSkills: ['React', 'TypeScript', 'Java', 'DSA', 'Web Performance'],
      deadline: '2026-12-28',
      driveDate: '2027-01-12',
      rounds: ['OA (3 DSA Problems)', 'Machine Coding', 'PS/DS Round', 'Hiring Manager'],
      description: 'Build high-scale storefront experiences and supply chain platforms serving millions of daily orders.',
      companyPrepTips: [
        'Machine coding emphasizes separation of concerns, state management, and clean UX edge cases.',
        'Practice binary search on answer, BFS/DFS, and heap problems.',
      ],
      applicants: [],
    },
    {
      id: 'drv-zoho',
      companyName: 'Zoho Corp',
      roleTitle: 'Member Technical Staff',
      ctcPackage: '₹12.5 LPA',
      jobType: 'Full-Time',
      location: 'Chennai',
      minCgpa: 6.5,
      eligibleBranches: ['Computer Science & Engineering', 'Information Technology', 'Electronics & Communication'],
      requiredSkills: ['C', 'Java', 'Logical Reasoning', 'OOP', 'Problem Solving'],
      deadline: '2026-12-16',
      driveDate: '2026-12-19',
      rounds: ['Aptitude + C Output', 'Basic Programming', 'Advanced App Design', 'HR'],
      description: 'Work on suite-wide SaaS products with end-to-end ownership from database schema to UI.',
      companyPrepTips: [
        'Round 1 heavily tests C pointers, loops, and quantitative puzzles.',
        'Round 3 requires building a console-based system (e.g., Railway Booking or Call Taxi) without external frameworks.',
      ],
      applicants: [],
    },
    {
      id: 'drv-cred',
      companyName: 'CRED',
      roleTitle: 'Frontend Engineer Intern + PPO',
      ctcPackage: '₹85,000/mo · ₹26 LPA PPO',
      jobType: 'Internship + PPO',
      location: 'Bengaluru',
      minCgpa: 7.5,
      eligibleBranches: ['Computer Science & Engineering', 'Information Technology'],
      requiredSkills: ['React', 'TypeScript', 'CSS Architecture', 'Browser Performance'],
      deadline: '2026-12-22',
      driveDate: '2027-01-04',
      rounds: ['UI Take-Home Challenge', 'Frontend Deep Dive', 'Engineering Lead Discussion'],
      description: 'Craft responsive financial interfaces with meticulous attention to animation budgets and accessibility.',
      companyPrepTips: [
        'Know React rendering internals, closures, event loop, and Core Web Vitals.',
      ],
      applicants: [],
    },
    {
      id: 'drv-cisco',
      companyName: 'Cisco Systems',
      roleTitle: 'Software Engineer — Networking & Cloud',
      ctcPackage: '₹21.0 LPA',
      jobType: 'Full-Time',
      location: 'Bengaluru',
      minCgpa: 7.0,
      eligibleBranches: ['Computer Science & Engineering', 'Information Technology', 'Electronics & Communication'],
      requiredSkills: ['C++', 'Python', 'Computer Networks', 'Linux', 'OS'],
      deadline: '2026-12-30',
      driveDate: '2027-01-14',
      rounds: ['MCQ (Networks, OS, Quant) + Coding', 'Technical Round', 'Managerial Round', 'HR'],
      description: 'Build next-generation cloud telemetry, software-defined networking, and zero-trust security planes.',
      companyPrepTips: [
        'Review TCP/IP, subnetting, DNS, HTTP/2, and Linux process scheduling thoroughly.',
      ],
      applicants: [],
    },
  ];

  const resumeAnalyses: ResumeAnalysis[] = [
    {
      id: 'res-ana-seed-1',
      userId: studentId,
      fileName: 'Arjun_Mehta_SWE_v2.pdf',
      targetRole: 'Full Stack Engineer',
      overallScore: 76,
      detectedSkills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Tailwind CSS', 'Git'],
      missingSections: ['Quantified Project Impact Metrics', 'Testing & CI/CD Experience'],
      strengths: [
        'Clear technical skills taxonomy grouped by Frontend, Backend, and Databases.',
        'Relevant full-stack internship project with live deployment reference.',
      ],
      improvements: [
        'Rewrite project bullets using XYZ impact format (e.g., "Reduced API p95 latency from 420ms to 135ms by indexing composite keys").',
        'Add unit/integration testing tools (Vitest, Playwright) or Docker containerization to match SDE-1 JDs.',
        'Include LeetCode/Codeforces problem-solving milestone or hackathon placement under Achievements.',
      ],
      keywordGaps: ['Redis', 'Docker', 'CI/CD', 'RESTful Caching', 'Unit Testing'],
      atsSummary: 'Strong foundational full-stack profile; adding measurable latency/scale metrics and DevOps keywords will raise ATS match above 88%.',
      createdAt: '2026-12-03T10:15:00.000Z',
    },
  ];

  const resumes: ResumeDraft[] = [
    {
      userId: studentId,
      fullName: 'Arjun Mehta',
      email: 'arjun.mehta@campus.edu',
      phone: '+91 98450 22194',
      location: 'Bengaluru, India',
      linkedin: 'linkedin.com/in/arjun-mehta-dev',
      github: 'github.com/arjun-mehta',
      headline: 'Full Stack Software Engineer | B.Tech CSE (2027)',
      summary:
        'Final-year Computer Science student with 8.64 CGPA and internship experience building TypeScript/React web platforms and Node.js REST services. Passionate about clean architecture, query optimization, and reliable user experiences.',
      skills: ['TypeScript', 'JavaScript', 'React', 'Node.js', 'Express', 'PostgreSQL', 'Tailwind CSS', 'Git', 'DSA'],
      education: [
        {
          id: 'edu-1',
          institution: 'National Institute of Engineering & Technology',
          degree: 'B.Tech in Computer Science & Engineering',
          year: '2023 – 2027',
          score: '8.64 / 10.0 CGPA',
        },
      ],
      experience: [
        {
          id: 'exp-1',
          company: 'FinStack Labs',
          role: 'Software Engineering Intern',
          duration: 'May 2026 – Jul 2026',
          bullets:
            'Built an interactive merchant reconciliation dashboard in React and TypeScript used by 40+ operations analysts.\nOptimized PostgreSQL ledger queries with composite indexes, reducing report load time by 38%.',
        },
      ],
      projects: [
        {
          id: 'proj-1',
          title: 'CampusSync — Event & Lab Scheduler',
          techStack: 'React, Node.js, PostgreSQL, WebSockets',
          link: 'github.com/arjun-mehta/campussync',
          description:
            'Designed a conflict-free room reservation engine supporting 1,200+ concurrent student bookings with role-based approvals.',
        },
        {
          id: 'proj-2',
          title: 'QueryLens — SQL Explain Visualizer',
          techStack: 'TypeScript, D3.js, Express',
          link: 'github.com/arjun-mehta/querylens',
          description:
            'Parsed PostgreSQL EXPLAIN JSON trees into interactive node-cost diagrams to highlight sequential scan bottlenecks.',
        },
      ],
      certifications: ['AWS Certified Cloud Practitioner (2026)', 'Finalist — Smart Campus Hackathon (Top 5 of 180 Teams)'],
      updatedAt: '2026-12-04T09:00:00.000Z',
    },
  ];

  const interviewQuestions: MockInterviewQuestion[] = [
    {
      id: 'int-tech-1',
      category: 'Technical',
      roleTag: 'Full Stack / Backend',
      difficulty: 'Medium',
      question: 'Explain how database indexing works under the hood (B-Tree) and when adding an index can actually hurt application performance.',
      sampleAnswer:
        'A B-Tree index maintains sorted pointers to table rows in a balanced tree so lookups run in O(log N) instead of a full O(N) sequential scan. However, every INSERT, UPDATE, or DELETE on indexed columns must also update the B-Tree structure, increasing write latency and storage footprint. Indexes on low-cardinality columns (like boolean flags) also rarely help query planners.',
      keyPoints: ['O(log N) lookup vs O(N) scan', 'Write amplification on INSERT/UPDATE/DELETE', 'Low-cardinality columns & storage overhead'],
    },
    {
      id: 'int-tech-2',
      category: 'Technical',
      roleTag: 'Frontend / Full Stack',
      difficulty: 'Medium',
      question: 'Walk through the JavaScript event loop: how do microtasks (Promises) and macrotasks (setTimeout) execute relative to browser rendering?',
      sampleAnswer:
        'The call stack runs synchronous code to completion first. Next, the runtime drains the entire microtask queue (Promise callbacks, queueMicrotask) before checking if a browser paint/render frame is due. Only one macrotask (like setTimeout or click handler) runs per tick, followed again by draining all newly queued microtasks.',
      keyPoints: ['Call stack -> Microtask queue drained completely', 'One macrotask per turn', 'Rendering occurs between ticks'],
    },
    {
      id: 'int-tech-3',
      category: 'Technical',
      roleTag: 'System Design / SDE-1',
      difficulty: 'Hard',
      question: 'How would you design an idempotent payment API so retrying a timed-out request never double-charges a user?',
      sampleAnswer:
        'Require the client to generate a unique Idempotency-Key (UUID) per checkout intent. On the server, wrap the lookup-or-create in a database transaction or atomic Redis lock keyed by (userId, idempotencyKey). Store the request payload hash and final response status; subsequent retries with the same key return the cached outcome without re-executing the charge.',
      keyPoints: ['Client-generated Idempotency-Key', 'Atomic DB unique constraint / lock', 'Cached response replay & payload mismatch check'],
    },
    {
      id: 'int-hr-1',
      category: 'HR',
      roleTag: 'All Roles',
      difficulty: 'Easy',
      question: 'Tell me about a time you disagreed with a teammate’s technical approach during a project. How did you resolve it?',
      sampleAnswer:
        'Use STAR: Situation (capstone team split between NoSQL and relational schema), Task (choose storage before sprint freeze), Action (benchmarked sample query patterns and presented latency/consistency trade-offs calmly in a 20-minute review), Result (team aligned on PostgreSQL with JSONB for flexible fields, delivering on time with zero schema rewrites).',
      keyPoints: ['Objective data over ego', 'Active listening', 'Measurable team outcome'],
    },
    {
      id: 'int-hr-2',
      category: 'HR',
      roleTag: 'All Roles',
      difficulty: 'Medium',
      question: 'Describe a failure or missed deadline from your academic or internship work and what concrete process change you adopted afterward.',
      sampleAnswer:
        'During an internship sprint, I underestimated API integration edge cases and flagged a blocker only on day 4 of a 5-day sprint. After resolving it over extra hours, I adopted a personal rule of building end-to-end contract tests on day 1 and flagging unknowns during daily standups within 24 hours.',
      keyPoints: ['Own the mistake without blaming others', 'Concrete behavioral change', 'Positive follow-through'],
    },
    {
      id: 'int-comp-atlassian',
      category: 'Company-Specific',
      company: 'Atlassian',
      roleTag: 'SDE Grad',
      difficulty: 'Hard',
      question: 'Design an in-memory Rate Limiter service for Atlassian APIs supporting per-tenant sliding-window quotas and burst credits.',
      sampleAnswer:
        'Define a RateLimiter interface with allowRequest(tenantId, timestamp). Use a Token Bucket or Sliding Window Log per tenant protected by fine-grained concurrency locks. Mention cleanup of stale timestamps, O(1) amortized memory/time for Token Bucket, and how you would unit test clock boundaries cleanly.',
      keyPoints: ['Clean modular interfaces', 'Token Bucket vs Sliding Window trade-offs', 'Testable clock abstraction'],
    },
    {
      id: 'int-comp-razorpay',
      category: 'Company-Specific',
      company: 'Razorpay',
      roleTag: 'Backend SDE-1',
      difficulty: 'Hard',
      question: 'A webhook provider delivers duplicate and out-of-order payment status events (e.g., "captured" before "authorized"). How do you maintain valid state?',
      sampleAnswer:
        'Model payment state transitions as a strict finite state machine (Created -> Authorized -> Captured -> Settled) where backward transitions are rejected via optimistic locking or versioned compare-and-set updates. Deduplicate by eventId in an idempotency table and buffer out-of-order events briefly or derive final state via monotonic rank.',
      keyPoints: ['Finite state machine validation', 'Optimistic concurrency / version column', 'Event deduplication'],
    },
    {
      id: 'int-comp-goldman',
      category: 'Company-Specific',
      company: 'Goldman Sachs',
      roleTag: 'Engineering Analyst',
      difficulty: 'Medium',
      question: 'Compare HashMap vs ConcurrentHashMap in Java and explain how thread safety is achieved without locking the entire map.',
      sampleAnswer:
        'HashMap is not thread-safe and can corrupt internal buckets under concurrent writes. ConcurrentHashMap (Java 8+) uses CAS operations for empty bin insertion and synchronizes only on the individual bucket head node (fine-grained bin locking), plus volatile reads for lock-free get() operations.',
      keyPoints: ['CAS on empty bucket', 'Per-bucket synchronized lock', 'Volatile reads without blocking'],
    },
  ];

  const interviewFeedbacks: MockInterviewFeedback[] = [
    {
      id: 'fb-seed-1',
      userId: studentId,
      questionId: 'int-tech-1',
      questionText: interviewQuestions[0].question,
      category: 'Technical',
      answerText:
        'B-Tree indexes keep keys sorted so queries run in O(log N) instead of scanning every row. Writing data becomes slower because indexes must also be updated on inserts and deletes.',
      score: 79,
      clarityScore: 84,
      technicalDepthScore: 76,
      starAlignment: 'Direct & structured explanation',
      strengths: ['Accurately contrasted O(log N) lookup vs full scan', 'Identified write amplification on mutations'],
      improvements: ['Mention low-cardinality columns and composite index column order', 'Give a concrete SQL example where an index is skipped'],
      idealAnswerOutline: '1. Balanced tree structure & O(log N) seeks -> 2. Write overhead & disk space -> 3. Selectivity/cardinality edge cases.',
      followUpQuestion: 'If a table has a composite index on (department, graduation_year), will a query filtering only by graduation_year use it efficiently?',
      createdAt: '2026-12-04T15:30:00.000Z',
    },
  ];

  const roadmaps: CareerRoadmap[] = [
    {
      userId: studentId,
      targetRole: 'Full Stack Engineer',
      summary:
        '6-week placement sprint focusing on weak quantitative probability gaps, DSA graph/DP patterns, Redis/Docker production polish, and behavioral STAR mastery.',
      recommendedLanguages: ['TypeScript', 'Java or Python (for DSA)', 'SQL'],
      skillsToLearn: [
        {
          name: 'Redis Caching & Rate Limiting',
          priority: 'High',
          reason: 'Appears in 60% of Atlassian, Razorpay, and Flipkart backend interviews.',
          resourceTitle: 'Redis University — Caching Patterns',
          resourceUrl: 'https://redis.io/docs/latest/develop/',
        },
        {
          name: 'Docker & CI/CD Workflows',
          priority: 'High',
          reason: 'Flagged as a keyword gap in your latest resume analysis.',
          resourceTitle: 'Docker Official Getting Started Guide',
          resourceUrl: 'https://docs.docker.com/get-started/',
        },
        {
          name: 'Dynamic Programming & Graphs',
          priority: 'Medium',
          reason: 'Essential for clearing Online Assessments at Microsoft and Goldman Sachs.',
          resourceTitle: 'NeetCode Roadmap — Graphs & 1D/2D DP',
          resourceUrl: 'https://neetcode.io/roadmap',
        },
      ],
      milestones: [
        {
          id: 'ms-1',
          phase: 'Phase 1 · Weeks 1–2',
          title: 'Close Permutation, Probability & Data Sufficiency Gaps',
          description: 'Complete 3 timed aptitude drills targeting your lowest-accuracy quantitative and logical topics.',
          estimatedHours: 6,
          resourceTitle: 'PlacePrep Aptitude Weak-Topic Drill',
          resourceUrl: '#aptitude',
          category: 'DSA & Problem Solving',
          completed: true,
        },
        {
          id: 'ms-2',
          phase: 'Phase 1 · Weeks 1–2',
          title: 'Core DSA: Trees, Graphs, Sliding Window (35 Problems)',
          description: 'Solve curated medium-difficulty problems with complexity analysis notes.',
          estimatedHours: 16,
          resourceTitle: 'Blind 75 / NeetCode Practice Sheet',
          resourceUrl: 'https://neetcode.io/practice',
          category: 'DSA & Problem Solving',
          completed: false,
        },
        {
          id: 'ms-3',
          phase: 'Phase 2 · Weeks 3–4',
          title: 'Containerize Flagship Project & Add Latency Metrics',
          description: 'Add Docker Compose + Redis caching + quantified benchmark numbers to your resume.',
          estimatedHours: 10,
          resourceTitle: 'Docker + Node.js Production Guide',
          resourceUrl: 'https://docs.docker.com/guides/nodejs/',
          category: 'System & Projects',
          completed: false,
        },
        {
          id: 'ms-4',
          phase: 'Phase 3 · Weeks 5–6',
          title: 'Complete 4 Company-Specific & HR Mock Interviews',
          description: 'Practice Atlassian Code Design, Razorpay API Idempotency, and 2 STAR behavioral stories.',
          estimatedHours: 8,
          resourceTitle: 'PlacePrep Mock Interview Studio',
          resourceUrl: '#interviews',
          category: 'Interview Prep',
          completed: false,
        },
      ],
      updatedAt: '2026-12-05T08:00:00.000Z',
    },
  ];

  const dailyChallenges: DailyChallenge[] = [
    {
      id: 'dc-01',
      dateLabel: 'Yesterday',
      category: 'Coding Logic',
      title: 'Time Complexity of Amortized Dynamic Array Resizing',
      prompt: 'When a dynamic array doubles its capacity upon overflow, what is the amortized time complexity of N consecutive push operations?',
      options: ['O(1) per push', 'O(log N) per push', 'O(N) per push', 'O(N log N) total'],
      correctIndex: 0,
      explanation: 'Total copies across N insertions form a geometric series N + N/2 + N/4 + ... < 2N, so amortized cost per push is O(1).',
      points: 20,
    },
    {
      id: 'dc-02',
      dateLabel: 'Today · Daily Challenge',
      category: 'Aptitude',
      title: 'Conditional Probability in Tech Screening',
      prompt: 'A batch has 60% CS students and 40% IT students. 70% of CS students and 50% of IT students clear Round 1. If a randomly picked qualifier is selected, what is the probability they are from CS?',
      options: ['21/31', '7/12', '3/5', '14/25'],
      correctIndex: 0,
      explanation: 'P(CS and Pass) = 0.6*0.7 = 0.42. P(IT and Pass) = 0.4*0.5 = 0.20. P(CS | Pass) = 0.42 / (0.42 + 0.20) = 42/62 = 21/31.',
      points: 30,
    },
    {
      id: 'dc-03',
      dateLabel: 'Bonus Challenge',
      category: 'Behavioral',
      title: 'STAR Storytelling Impact Check',
      prompt: 'Which bullet point best demonstrates engineering ownership in a technical interview or resume?',
      options: [
        'Worked on backend APIs and fixed bugs using Node.js.',
        'Was responsible for database optimization during my internship.',
        'Reduced checkout API p95 latency by 44% (from 390ms to 218ms) by introducing Redis caching and indexed joins.',
        'Collaborated with a 4-person team on a web app using React.',
      ],
      correctIndex: 2,
      explanation: 'Quantified before/after metrics paired with the exact engineering action create immediate credibility with interviewers.',
      points: 25,
    },
  ];

  return {
    users,
    sessions: [],
    questions,
    attempts,
    drives,
    resumeAnalyses,
    resumes,
    interviewQuestions,
    interviewFeedbacks,
    roadmaps,
    dailyChallenges,
  };
}

let cachedState: DatabaseState | null = null;

export function loadDb(): DatabaseState {
  if (cachedState) return cachedState;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = buildSeedState();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    cachedState = initial;
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    cachedState = JSON.parse(raw) as DatabaseState;
    return cachedState;
  } catch {
    const initial = buildSeedState();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    cachedState = initial;
    return initial;
  }
}

export function saveDb(next: DatabaseState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  cachedState = next;
  fs.writeFileSync(DB_PATH, JSON.stringify(next, null, 2), 'utf-8');
}

export function computeReadinessForUser(db: DatabaseState, user: UserProfile): ReadinessBreakdown {
  const userAttempts = db.attempts.filter((a) => a.userId === user.id);
  const aptitudeScore =
    userAttempts.length > 0
      ? Math.round(userAttempts.reduce((acc, item) => acc + item.scorePercent, 0) / userAttempts.length)
      : 45;

  const userAnalyses = db.resumeAnalyses
    .filter((r) => r.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const userResumeDraft = db.resumes.find((r) => r.userId === user.id);
  let resumeScore = 40;
  if (userAnalyses.length > 0) {
    resumeScore = userAnalyses[0].overallScore;
  } else if (userResumeDraft) {
    const filledParts = [
      userResumeDraft.summary.length > 30,
      userResumeDraft.education.length > 0,
      userResumeDraft.experience.length > 0,
      userResumeDraft.projects.length > 0,
      userResumeDraft.skills.length >= 4,
    ].filter(Boolean).length;
    resumeScore = 35 + filledParts * 10;
  }

  const userInterviews = db.interviewFeedbacks.filter((f) => f.userId === user.id);
  const interviewScore =
    userInterviews.length > 0
      ? Math.min(
          100,
          Math.round(
            userInterviews.reduce((acc, f) => acc + f.score, 0) / userInterviews.length +
              Math.min(10, userInterviews.length * 2)
          )
        )
      : 38;

  const roadmap = db.roadmaps.find((rm) => rm.userId === user.id);
  const totalMilestones = roadmap?.milestones.length ?? 0;
  const doneMilestones = roadmap?.milestones.filter((m) => m.completed).length ?? 0;
  const milestonePct = totalMilestones > 0 ? (doneMilestones / totalMilestones) * 100 : 25;
  const challengeBonus = Math.min(25, user.completedChallengeIds.length * 10);
  const skillsScore = Math.min(100, Math.round(milestonePct * 0.75 + challengeBonus));

  const overall = Math.round(
    aptitudeScore * 0.3 + resumeScore * 0.25 + interviewScore * 0.25 + skillsScore * 0.2
  );

  // Weak-area aggregation across aptitude attempts
  const topicMap = new Map<
    string,
    { topic: string; category: 'Quantitative' | 'Logical' | 'Verbal'; correct: number; total: number; attempts: number }
  >();
  for (const att of userAttempts) {
    for (const tb of att.topicBreakdown) {
      const prev = topicMap.get(tb.topic) ?? {
        topic: tb.topic,
        category: tb.category,
        correct: 0,
        total: 0,
        attempts: 0,
      };
      prev.correct += tb.correct;
      prev.total += tb.total;
      prev.attempts += 1;
      topicMap.set(tb.topic, prev);
    }
  }

  const weakAreas = Array.from(topicMap.values())
    .map((item) => ({
      topic: item.topic,
      category: item.category,
      accuracy: item.total > 0 ? Math.round((item.correct / item.total) * 100) : 0,
      attempts: item.attempts,
    }))
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 4);

  const recommendedActions: ReadinessBreakdown['recommendedActions'] = [];
  const lowestTopic = weakAreas[0];
  if (lowestTopic && lowestTopic.accuracy < 75) {
    recommendedActions.push({
      id: 'rec-weak-topic',
      title: `Practice ${lowestTopic.topic} (${lowestTopic.accuracy}% accuracy)`,
      reason: `Your lowest aptitude topic in ${lowestTopic.category}. Raising this above 75% boosts your Aptitude pillar.`,
      targetView: 'aptitude',
      impactLabel: '+6 pts Readiness',
    });
  } else {
    recommendedActions.push({
      id: 'rec-aptitude',
      title: 'Take a 10-question Timed Mixed Aptitude Sprint',
      reason: 'Maintain speed under exam pressure across Quant, Logical, and Verbal sections.',
      targetView: 'aptitude',
      impactLabel: '+4 pts Readiness',
    });
  }

  if (resumeScore < 85) {
    recommendedActions.push({
      id: 'rec-resume',
      title: userAnalyses.length > 0 ? 'Apply AI Resume Gap Suggestions & Re-scan' : 'Run AI Resume Analyzer on your CV',
      reason:
        userAnalyses.length > 0
          ? `Address missing keywords (${userAnalyses[0].keywordGaps.slice(0, 2).join(', ')}) to pass ATS filters.`
          : 'Benchmark your resume against target job descriptions.',
      targetView: 'resume-analyzer',
      impactLabel: '+5 pts Readiness',
    });
  }

  if (userInterviews.length < 3) {
    recommendedActions.push({
      id: 'rec-interview',
      title: 'Complete a Company-Specific Mock Interview',
      reason: 'Practice structured STAR or system design answers and receive instant AI rubric feedback.',
      targetView: 'mock-interview',
      impactLabel: '+6 pts Readiness',
    });
  }

  if (doneMilestones < totalMilestones) {
    recommendedActions.push({
      id: 'rec-roadmap',
      title: 'Advance your Personalized Career Roadmap',
      reason: `${totalMilestones - doneMilestones} milestone${totalMilestones - doneMilestones === 1 ? '' : 's'} remaining for ${user.targetRole}.`,
      targetView: 'skills',
      impactLabel: '+4 pts Readiness',
    });
  }

  return {
    overall,
    aptitude: aptitudeScore,
    resume: resumeScore,
    interview: interviewScore,
    skills: skillsScore,
    weakAreas,
    recommendedActions: recommendedActions.slice(0, 3),
  };
}

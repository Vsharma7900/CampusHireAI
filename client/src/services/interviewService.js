import api from './api.js';
import { INITIAL_JOB_ROLES, MOCK_INTERVIEW_BANK } from './mockData.js';

const DEMO_SESSION_KEY = 'campushire_day2_demo_user';
const SIMULATED_DELAY_MS = 400;

let inMemorySessions = [];

const wait = (ms = SIMULATED_DELAY_MS) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function shouldFallbackToMock(err) {
  if (!err?.response) return true;
  if (err.response.status === 401) {
    try {
      return Boolean(sessionStorage.getItem(DEMO_SESSION_KEY));
    } catch {
      return false;
    }
  }
  return false;
}

function getDemoQuestion(index, jobRole) {
  const bank = MOCK_INTERVIEW_BANK.default;
  const item = bank[index % bank.length];
  if (index === 0 && jobRole) {
    return `For the ${jobRole.title} role at ${jobRole.company}, ${item.question
      .charAt(0)
      .toLowerCase()}${item.question.slice(1)}`;
  }
  return item.question;
}

/**
 * Start a new multi-turn AI mock interview session for a selected JobRole.
 */
export async function startInterview(jobRoleId, jobRole = null) {
  if (!jobRoleId) {
    throw new Error('Please select a target Job Role to start.');
  }

  try {
    const response = await api.post('/interviews', { jobRoleId });
    return response.data?.session;
  } catch (err) {
    if (!shouldFallbackToMock(err)) {
      throw err;
    }

    await wait();
    const role =
      jobRole ||
      INITIAL_JOB_ROLES.find((r) => r._id === jobRoleId) || {
        _id: jobRoleId,
        title: 'Software Developer',
        company: 'Campus Partner',
        requiredSkills: ['JavaScript', 'React', 'Node.js'],
      };

    const newSession = {
      _id: `int_${Date.now()}`,
      userId: 'usr_student_101',
      jobRoleId: {
        _id: role._id,
        title: role.title,
        company: role.company,
        requiredSkills: role.requiredSkills,
      },
      status: 'in_progress',
      turns: [{ question: getDemoQuestion(0, role), answer: '', score: null, feedback: '' }],
      overallScore: 0,
      createdAt: new Date().toISOString(),
    };

    inMemorySessions = [newSession, ...inMemorySessions];
    return newSession;
  }
}

/**
 * Submit the student's answer for the current turn of an in-progress InterviewSession.
 */
export async function submitAnswer(sessionId, answer) {
  const trimmed = String(answer || '').trim();
  if (trimmed.length < 5) {
    throw new Error('Please enter an answer of at least 5 characters.');
  }

  try {
    const response = await api.post(`/interviews/${sessionId}/answer`, {
      answer: trimmed,
    });
    return response.data?.session;
  } catch (err) {
    if (!shouldFallbackToMock(err)) {
      throw err;
    }

    await wait(450);
    const idx = inMemorySessions.findIndex((s) => s._id === sessionId);
    if (idx === -1) {
      throw new Error('Interview session not found.');
    }

    const session = { ...inMemorySessions[idx] };
    const turns = [...session.turns];
    const currentIndex = turns.length - 1;
    const bankItem =
      MOCK_INTERVIEW_BANK.default[currentIndex % MOCK_INTERVIEW_BANK.default.length];

    const lower = trimmed.toLowerCase();
    const matched = bankItem.keywords.filter((kw) => lower.includes(kw));
    const score =
      matched.length === 0
        ? 0
        : Math.min(
            10,
            Math.max(2, 3 + Math.min(4, matched.length * 2) + (trimmed.length > 80 ? 2 : 0))
          );
    const feedback =
      matched.length >= 2
        ? `Solid answer covering ${matched.join(', ')}. Include concrete edge cases or metrics to elevate it further.`
        : matched.length === 1
        ? `Partial match (${matched[0]}). Expand on ${bankItem.keywords.slice(0, 3).join(', ')} with concrete examples.`
        : `Irrelevant or unclear response — no relevant technical concepts (${bankItem.keywords.slice(0, 3).join(', ')}) were addressed.`;

    turns[currentIndex] = {
      ...turns[currentIndex],
      answer: trimmed,
      score,
      feedback,
    };

    if (turns.length < 5) {
      turns.push({
        question: getDemoQuestion(turns.length, session.jobRoleId),
        answer: '',
        score: null,
        feedback: '',
      });
    } else {
      session.status = 'completed';
      const total = turns.reduce((sum, t) => sum + (t.score || 0), 0);
      session.overallScore = Math.round((total / (turns.length * 10)) * 100);
    }

    session.turns = turns;
    inMemorySessions[idx] = session;
    return session;
  }
}

/**
 * Fetch the authenticated user's mock interview sessions (newest first).
 */
export async function getMyInterviews() {
  try {
    const response = await api.get('/interviews/my');
    return response.data?.sessions || [];
  } catch (err) {
    if (shouldFallbackToMock(err)) {
      await wait();
      return [...inMemorySessions];
    }
    throw err;
  }
}

/**
 * Fetch a single InterviewSession by ID.
 */
export async function getInterviewById(sessionId) {
  try {
    const response = await api.get(`/interviews/${sessionId}`);
    return response.data?.session;
  } catch (err) {
    if (shouldFallbackToMock(err)) {
      await wait();
      const found = inMemorySessions.find((s) => s._id === sessionId);
      if (!found) {
        throw new Error('Interview session not found.');
      }
      return found;
    }
    throw err;
  }
}

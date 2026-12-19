import api from './api.js';
import {
  INITIAL_BATCH_ANALYTICS,
  INITIAL_JOB_ROLES,
  INITIAL_RESUME_SCANS,
  MOCK_INTERVIEW_BANK,
} from './mockData.js';

const SIMULATED_DELAY_MS = 400;
const DEMO_SESSION_KEY = 'campushire_day2_demo_user';
export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

let inMemoryScans = [...INITIAL_RESUME_SCANS];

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

const wait = (ms = SIMULATED_DELAY_MS) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function validatePdfFile(file) {
  if (!file) {
    throw new Error('Please attach your resume in PDF format (max 5MB).');
  }
  const isPdf =
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    throw new Error('Only PDF resumes (.pdf) are supported.');
  }
  if (file.size > MAX_RESUME_BYTES) {
    throw new Error('Resume file size must be 5MB or less.');
  }
}

async function createMockScan({ file, jobRoleId, jobRole }) {
  await wait(550);
  if (!jobRoleId) {
    throw new Error('Please select a target Job Role before analyzing.');
  }
  validatePdfFile(file);

  const targetRole =
    jobRole ||
    INITIAL_JOB_ROLES.find((role) => role._id === jobRoleId) || {
      _id: jobRoleId,
      title: 'Selected Campus Role',
      company: 'Campus Partner',
      requiredSkills: ['JavaScript', 'React', 'Node.js', 'SQL'],
    };

  const skills = targetRole.requiredSkills || [];
  const seed = file.name.length + skills.length;
  const matchedSkills = [];
  const missingSkills = [];

  skills.forEach((skill, index) => {
    if ((index + seed) % 3 !== 0 || matchedSkills.length === 0) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  });

  const heuristicScore =
    skills.length > 0
      ? Math.round((matchedSkills.length / skills.length) * 100)
      : 70;

  const feedback =
    missingSkills.length === 0
      ? `Excellent alignment with ${targetRole.title} at ${targetRole.company}.`
      : `Good baseline for ${targetRole.title}. Highlight hands-on projects using ${missingSkills.join(', ')}.`;

  const newScan = {
    _id: `scan_${Date.now()}`,
    userId: 'usr_student_101',
    jobRoleId: {
      _id: targetRole._id,
      title: targetRole.title,
      company: targetRole.company,
      requiredSkills: targetRole.requiredSkills,
    },
    jobTitle: targetRole.title,
    company: targetRole.company,
    fileName: file.name,
    heuristicScore,
    matchedSkills,
    missingSkills,
    feedback,
    createdAt: new Date().toISOString(),
  };

  inMemoryScans = [newScan, ...inMemoryScans];
  return newScan;
}

/**
 * Upload a PDF resume and jobRoleId to POST /api/scans for heuristic skill-gap analysis.
 * Falls back to local mock scan only when backend is offline or Demo Mode is active.
 */
export async function uploadResumeScan(file, jobRoleId, jobRole = null) {
  if (!jobRoleId) {
    throw new Error('Please select a target Job Role before scanning.');
  }
  validatePdfFile(file);

  const formData = new FormData();
  formData.append('resume', file);
  formData.append('jobRoleId', jobRoleId);

  try {
    const response = await api.post('/scans', formData);
    return response.data?.scan;
  } catch (err) {
    if (shouldFallbackToMock(err)) {
      return createMockScan({ file, jobRoleId, jobRole });
    }
    throw err;
  }
}

/**
 * Fetch the authenticated user's resume scan history from GET /api/scans/my.
 * Falls back to local mock scans only when the backend server is offline or in Demo Mode.
 */
export async function getMyScans() {
  try {
    const response = await api.get('/scans/my');
    return response.data?.scans || [];
  } catch (err) {
    if (shouldFallbackToMock(err)) {
      await wait();
      return [...inMemoryScans].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
    }
    throw err;
  }
}

/**
 * Analyze resume via live API, falling back to local Day 2 mock when server is offline or in Demo Mode.
 */
export async function analyzeResume({ jobRoleId, file, jobRole }) {
  return uploadResumeScan(file, jobRoleId, jobRole);
}

/**
 * Fetch batch-wide placement readiness analytics (Admin).
 */
export async function getBatchAnalytics() {
  await wait();

  const extraScans = inMemoryScans.length - INITIAL_RESUME_SCANS.length;
  return {
    ...INITIAL_BATCH_ANALYTICS,
    totalScans: INITIAL_BATCH_ANALYTICS.totalScans + Math.max(0, extraScans),
  };
}

/**
 * Evaluate a single mock interview answer locally before Day 5 LLM interview wiring.
 */
export async function evaluateMockAnswer({ questionIndex, answer, jobRole }) {
  await wait(450);

  const trimmed = (answer || '').trim();
  if (trimmed.length < 15) {
    throw new Error('Please write a more detailed response (at least 15 characters).');
  }

  const bankItem =
    MOCK_INTERVIEW_BANK.default[questionIndex % MOCK_INTERVIEW_BANK.default.length];
  const lower = trimmed.toLowerCase();
  const matchedKeywords = bankItem.keywords.filter((kw) => lower.includes(kw));

  const lengthBonus = trimmed.length > 140 ? 2 : trimmed.length > 60 ? 1 : 0;
  const rawScore = 5 + Math.min(3, matchedKeywords.length) + lengthBonus;
  const score = Math.min(10, Math.max(4, rawScore));

  const roleTitle = jobRole?.title || 'Software Engineering';
  const feedback =
    matchedKeywords.length >= 2
      ? `Strong ${roleTitle} answer! You incorporated key concepts (${matchedKeywords.join(', ')}).`
      : `Good start for ${roleTitle}. Try anchoring your explanation with specific technical concepts (${bankItem.keywords.slice(0, 3).join(', ')}).`;

  return {
    score,
    feedback,
    matchedKeywords,
  };
}

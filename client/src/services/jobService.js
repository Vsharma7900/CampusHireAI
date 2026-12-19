import api from './api.js';
import { INITIAL_JOB_ROLES } from './mockData.js';

const SIMULATED_DELAY_MS = 400;
const DEMO_SESSION_KEY = 'campushire_day2_demo_user';

let inMemoryJobs = [...INITIAL_JOB_ROLES];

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

function getLocalJobs({
  page = 1,
  limit = 5,
  search = '',
  sortBy = 'newest',
  includeInactive = false,
} = {}) {
  const normalizedSearch = search.trim().toLowerCase();

  let filtered = inMemoryJobs.filter((job) =>
    includeInactive ? true : job.isActive
  );

  if (normalizedSearch) {
    filtered = filtered.filter((job) => {
      const inTitle = job.title.toLowerCase().includes(normalizedSearch);
      const inCompany = job.company.toLowerCase().includes(normalizedSearch);
      const inSkills = job.requiredSkills.some((skill) =>
        skill.toLowerCase().includes(normalizedSearch)
      );
      return inTitle || inCompany || inSkills;
    });
  }

  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'oldest':
        return new Date(a.createdAt) - new Date(b.createdAt);
      case 'title_asc':
        return a.title.localeCompare(b.title);
      case 'company_asc':
        return a.company.localeCompare(b.company);
      case 'newest':
      default:
        return new Date(b.createdAt) - new Date(a.createdAt);
    }
  });

  const safeLimit = Math.max(1, Number(limit) || 5);
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const startIndex = (safePage - 1) * safeLimit;
  const jobs = sorted.slice(startIndex, startIndex + safeLimit);

  return {
    jobs,
    total,
    page: safePage,
    limit: safeLimit,
    totalPages,
  };
}

/**
 * Fetch paginated, searchable, and sortable active job roles from /api/jobs,
 * falling back to mockData only when the backend server is unreachable.
 */
export async function getJobs({
  page = 1,
  limit = 5,
  search = '',
  sortBy = 'newest',
  includeInactive = false,
} = {}) {
  try {
    const endpoint = includeInactive ? '/jobs/manage' : '/jobs';
    const response = await api.get(endpoint, {
      params: { page, limit, search, sortBy },
    });
    return response.data;
  } catch (err) {
    if (shouldFallbackToMock(err)) {
      await wait();
      return getLocalJobs({ page, limit, search, sortBy, includeInactive });
    }
    throw err;
  }
}

/**
 * Fetch a single job role by ID.
 */
export async function getJobById(jobId) {
  const result = await getJobs({ page: 1, limit: 50, includeInactive: true });
  const job = result.jobs.find((item) => item._id === jobId);
  if (!job) {
    throw new Error('Job role not found.');
  }
  return job;
}

/**
 * Create a new job role (Admin).
 */
export async function createJob({ title, company, description, requiredSkills }) {
  const skillsArray = Array.isArray(requiredSkills)
    ? requiredSkills
    : String(requiredSkills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  try {
    const response = await api.post('/jobs', {
      title: title.trim(),
      company: company.trim(),
      description: description.trim(),
      requiredSkills: skillsArray,
    });
    return response.data?.job;
  } catch (err) {
    if (shouldFallbackToMock(err)) {
      await wait();
      const newJob = {
        _id: `job_${Date.now()}`,
        title: title.trim(),
        company: company.trim(),
        description: description.trim(),
        requiredSkills: skillsArray,
        isActive: true,
        createdBy: 'usr_admin_001',
        createdAt: new Date().toISOString(),
      };
      inMemoryJobs = [newJob, ...inMemoryJobs];
      return newJob;
    }
    throw err;
  }
}

/**
 * Toggle job role active status (Admin).
 */
export async function toggleJobActive(jobId, nextIsActive) {
  try {
    if (nextIsActive === false) {
      const response = await api.delete(`/jobs/${jobId}`);
      return response.data?.job;
    }
    const response = await api.patch(`/jobs/${jobId}`, {
      isActive: Boolean(nextIsActive),
    });
    return response.data?.job;
  } catch (err) {
    if (shouldFallbackToMock(err)) {
      await wait();
      let updatedJob = null;
      inMemoryJobs = inMemoryJobs.map((job) => {
        if (job._id !== jobId) return job;
        updatedJob = {
          ...job,
          isActive:
            typeof nextIsActive === 'boolean' ? nextIsActive : !job.isActive,
        };
        return updatedJob;
      });
      if (!updatedJob) {
        throw new Error('Job role not found.');
      }
      return updatedJob;
    }
    throw err;
  }
}

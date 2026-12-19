import api from './api.js';
import { DEMO_USERS } from './mockData.js';

const DEMO_SESSION_KEY = 'campushire_day2_demo_user';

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

let mockUsers = [
  {
    ...DEMO_USERS.admin,
    authProvider: 'google',
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    ...DEMO_USERS.student,
    authProvider: 'google',
    createdAt: '2026-12-05T11:20:00.000Z',
  },
  {
    id: 'usr_student_102',
    name: 'Priya Verma',
    email: 'priya.btech26@campus.edu',
    role: 'student',
    authProvider: 'local',
    createdAt: '2026-12-08T14:15:00.000Z',
  },
];

export function getGoogleAuthUrl() {
  const base = (api.defaults.baseURL || 'http://localhost:5000/api').replace(
    /\/$/,
    ''
  );
  return `${base}/auth/google`;
}

export async function fetchMe() {
  const response = await api.get('/auth/me');
  return response.data?.user || null;
}

export async function loginWithPassword({ email, password }) {
  const response = await api.post('/auth/login', { email, password });
  return response.data?.user;
}

export async function registerWithPassword({ name, email, password }) {
  const response = await api.post('/auth/register', { name, email, password });
  return response.data?.user;
}

export async function logoutSession() {
  await api.post('/auth/logout');
}

export async function getUsers() {
  try {
    const response = await api.get('/auth/users');
    return {
      users: response.data?.users || [],
      isMock: false,
    };
  } catch (err) {
    // Graceful fallback when backend server is offline or using Dev Demo Mode
    if (shouldFallbackToMock(err)) {
      return {
        users: [...mockUsers],
        isMock: true,
      };
    }
    throw err;
  }
}

export async function assignUserRole(userId, role) {
  try {
    const response = await api.patch(`/auth/users/${userId}/role`, { role });
    return {
      user: response.data?.user,
      isMock: false,
    };
  } catch (err) {
    if (shouldFallbackToMock(err)) {
      let updated = null;
      mockUsers = mockUsers.map((u) => {
        if (u.id !== userId) return u;
        updated = { ...u, role };
        return updated;
      });
      if (!updated) {
        throw new Error('User not found.');
      }
      return {
        user: updated,
        isMock: true,
      };
    }
    throw err;
  }
}

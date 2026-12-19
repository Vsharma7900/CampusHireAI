import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

import User from '../src/models/User.js';
import JobRole from '../src/models/JobRole.js';
import {
  loginSchema,
  registerSchema,
  updateUserRoleSchema,
} from '../src/validators/auth.validator.js';
import {
  createJobSchema,
  jobQuerySchema,
  updateJobSchema,
} from '../src/validators/job.validator.js';
import validate, {
  containsDollarOperator,
} from '../src/middlewares/validate.middleware.js';
import verifyToken from '../src/middlewares/auth.middleware.js';
import authorizeRoles from '../src/middlewares/rbac.middleware.js';
import {
  getMe,
  googleAuthCallback,
  googleAuthStart,
  listUsers,
  login,
  logout,
  register,
  updateUserRole,
} from '../src/controllers/auth.controller.js';
import {
  resolveUserRoleFromEmail,
  verifyGoogleIdToken,
} from '../src/services/googleAuth.service.js';
import {
  createJob,
  deactivateJob,
  getJobs,
  updateJob,
} from '../src/controllers/job.controller.js';
import { createApp } from '../src/index.js';

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    redirectUrl: null,
    cookies: {},
    clearedCookies: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    redirect(url) {
      this.redirectUrl = url;
      return this;
    },
    cookie(name, value, options) {
      this.cookies[name] = { value, options };
      return this;
    },
    clearCookie(name, options) {
      this.clearedCookies[name] = options;
      return this;
    },
  };
  return res;
}

test('Zod validators enforce auth and job contracts', () => {
  const regValid = registerSchema.safeParse({
    name: '  Aarav Sharma  ',
    email: 'AARAV@CAMPUS.EDU ',
    password: 'secret123',
  });
  assert.equal(regValid.success, true);
  assert.equal(regValid.data.name, 'Aarav Sharma');
  assert.equal(regValid.data.email, 'aarav@campus.edu');

  const regShortPass = registerSchema.safeParse({
    name: 'Aarav',
    email: 'aarav@campus.edu',
    password: '123',
  });
  assert.equal(regShortPass.success, false);

  const loginValid = loginSchema.safeParse({
    email: 'user@campus.edu',
    password: 'password',
  });
  assert.equal(loginValid.success, true);

  const jobValid = createJobSchema.safeParse({
    title: 'Backend Engineer',
    company: 'CampusTech',
    description: 'Build reliable Express and MongoDB REST APIs.',
    requiredSkills: ['Node.js', 'Express'],
  });
  assert.equal(jobValid.success, true);

  const emptyPartial = updateJobSchema.safeParse({});
  assert.equal(emptyPartial.success, false);

  const queryDefaults = jobQuerySchema.parse({});
  assert.deepEqual(queryDefaults, {
    page: 1,
    limit: 10,
    search: '',
    sortBy: 'newest',
  });
});

test('validate middleware blocks $ operator injection and returns field errors', () => {
  assert.equal(containsDollarOperator({ email: { $ne: '' } }), true);
  assert.equal(containsDollarOperator({ nested: [{ $gt: 0 }] }), true);
  assert.equal(containsDollarOperator({ email: 'ok@campus.edu' }), false);

  const middleware = validate(loginSchema, 'body');

  // Block $ injection
  const reqInjected = {
    body: { email: { $ne: null }, password: 'abc' },
    query: {},
    params: {},
  };
  const resInjected = createMockRes();
  let calledNext = false;
  middleware(reqInjected, resInjected, () => {
    calledNext = true;
  });
  assert.equal(calledNext, false);
  assert.equal(resInjected.statusCode, 400);

  // Field-level Zod error
  const reqInvalid = {
    body: { email: 'not-an-email', password: '' },
    query: {},
    params: {},
  };
  const resInvalid = createMockRes();
  middleware(reqInvalid, resInvalid, () => {
    calledNext = true;
  });
  assert.equal(calledNext, false);
  assert.equal(resInvalid.statusCode, 400);
  assert.equal(Array.isArray(resInvalid.body.errors), true);
  assert.equal(resInvalid.body.errors[0].field, 'email');
});

test('verifyToken reads strictly from req.cookies.token and attaches sanitized user', async (t) => {
  process.env.JWT_SECRET = 'test_jwt_secret_key_for_unit_tests_32chars';

  const fakeUserId = new mongoose.Types.ObjectId();
  const token = jwt.sign(
    { sub: fakeUserId.toString(), role: 'student' },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '1h' }
  );

  // Reject Authorization header when cookie is absent
  const reqHeaderOnly = {
    cookies: {},
    headers: { authorization: `Bearer ${token}` },
  };
  const resHeaderOnly = createMockRes();
  let nextCalled = false;
  await verifyToken(reqHeaderOnly, resHeaderOnly, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(resHeaderOnly.statusCode, 401);

  // Accept valid httpOnly cookie
  const originalFindById = User.findById;
  t.after(() => {
    User.findById = originalFindById;
  });

  User.findById = () => ({
    select: async (projection) => {
      assert.equal(projection, '-passwordHash');
      return {
        _id: fakeUserId,
        name: 'Aarav',
        email: 'aarav@campus.edu',
        role: 'student',
      };
    },
  });

  const reqValid = { cookies: { token } };
  const resValid = createMockRes();
  await verifyToken(reqValid, resValid, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  assert.equal(reqValid.user.email, 'aarav@campus.edu');
  assert.equal('passwordHash' in reqValid.user, false);
});

test('authorizeRoles enforces RBAC with 403 Forbidden', () => {
  const adminOnly = authorizeRoles('admin');

  const resStudent = createMockRes();
  let nextCalled = false;
  adminOnly({ user: { role: 'student' } }, resStudent, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(resStudent.statusCode, 403);

  const resAdmin = createMockRes();
  adminOnly({ user: { role: 'admin' } }, resAdmin, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});

test('auth controller registers, logs in with bcrypt, sets httpOnly lax cookie, and logs out', async (t) => {
  process.env.JWT_SECRET = 'test_jwt_secret_key_for_unit_tests_32chars';

  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  t.after(() => {
    User.findOne = originalFindOne;
    User.create = originalCreate;
  });

  const fakeId = new mongoose.Types.ObjectId();
  let storedUser = null;

  User.findOne = async () => storedUser;
  User.create = async (doc) => {
    storedUser = {
      _id: fakeId,
      ...doc,
      createdAt: new Date(),
    };
    return storedUser;
  };

  // Register
  const reqReg = {
    body: {
      name: 'Student One',
      email: 'student1@campus.edu',
      password: 'password123',
    },
  };
  const resReg = createMockRes();
  await register(reqReg, resReg, (err) => {
    throw err;
  });
  assert.equal(resReg.statusCode, 201);
  assert.equal(resReg.body.user.email, 'student1@campus.edu');
  assert.equal('passwordHash' in resReg.body.user, false);
  assert.equal(await bcrypt.compare('password123', storedUser.passwordHash), true);
  assert.equal(resReg.cookies.token.options.httpOnly, true);
  assert.equal(resReg.cookies.token.options.sameSite, 'lax');

  // Login
  const reqLogin = {
    body: { email: 'student1@campus.edu', password: 'password123' },
  };
  const resLogin = createMockRes();
  await login(reqLogin, resLogin, (err) => {
    throw err;
  });
  assert.equal(resLogin.statusCode, 200);
  assert.ok(resLogin.cookies.token.value);

  // getMe
  const resMe = createMockRes();
  getMe({ user: storedUser }, resMe);
  assert.equal(resMe.statusCode, 200);
  assert.equal('passwordHash' in resMe.body.user, false);

  // logout
  const resLogout = createMockRes();
  logout({}, resLogout);
  assert.equal(resLogout.statusCode, 200);
  assert.equal(resLogout.clearedCookies.token.httpOnly, true);
  assert.equal(resLogout.clearedCookies.token.sameSite, 'lax');
});

test('job controller supports active-only query, create, update, and soft deactivate', async (t) => {
  const originalFind = JobRole.find;
  const originalCount = JobRole.countDocuments;
  const originalCreate = JobRole.create;
  const originalUpdate = JobRole.findByIdAndUpdate;
  t.after(() => {
    JobRole.find = originalFind;
    JobRole.countDocuments = originalCount;
    JobRole.create = originalCreate;
    JobRole.findByIdAndUpdate = originalUpdate;
  });

  let capturedFilter = null;
  JobRole.find = (filter) => {
    capturedFilter = filter;
    return {
      sort: () => ({
        skip: () => ({
          limit: () => ({
            lean: async () => [{ _id: '1', title: 'MERN Dev', isActive: true }],
          }),
        }),
      }),
    };
  };
  JobRole.countDocuments = async () => 1;

  const resList = createMockRes();
  await getJobs(
    { query: { page: 1, limit: 5, search: 'React', sortBy: 'newest' } },
    resList,
    (err) => {
      throw err;
    }
  );
  assert.equal(resList.statusCode, 200);
  assert.equal(capturedFilter.isActive, true);
  assert.equal(Array.isArray(capturedFilter.$or), true);
  assert.equal(resList.body.total, 1);

  const adminId = new mongoose.Types.ObjectId();
  JobRole.create = async (payload) => ({ _id: 'job_1', ...payload });
  const resCreate = createMockRes();
  await createJob(
    {
      user: { _id: adminId },
      body: {
        title: 'SDE',
        company: 'Acme',
        description: 'Build backend services.',
        requiredSkills: ['Node.js'],
      },
    },
    resCreate,
    (err) => {
      throw err;
    }
  );
  assert.equal(resCreate.statusCode, 201);
  assert.equal(resCreate.body.job.createdBy, adminId);

  const validJobId = new mongoose.Types.ObjectId().toString();
  JobRole.findByIdAndUpdate = async (id, update) => ({ _id: id, ...update });

  const resPatch = createMockRes();
  await updateJob(
    { params: { id: validJobId }, body: { title: 'Updated SDE' } },
    resPatch,
    (err) => {
      throw err;
    }
  );
  assert.equal(resPatch.statusCode, 200);
  assert.equal(resPatch.body.job.title, 'Updated SDE');

  const resDelete = createMockRes();
  await deactivateJob({ params: { id: validJobId } }, resDelete, (err) => {
    throw err;
  });
  assert.equal(resDelete.statusCode, 200);
  assert.equal(resDelete.body.job.isActive, false);
});

test('Express app mounts /api/health, /api/auth, and /api/jobs', () => {
  const app = createApp();
  const mountedPaths = app._router.stack
    .filter((layer) => layer.route || layer.name === 'router')
    .map((layer) =>
      layer.route ? layer.route.path : layer.regexp.toString()
    );

  assert.equal(mountedPaths.includes('/api/health'), true);
  assert.equal(
    mountedPaths.some((p) => p.includes('auth')),
    true
  );
  assert.equal(
    mountedPaths.some((p) => p.includes('jobs')),
    true
  );
});

test('Google OIDC id_token verifies Header + Payload + Signature via RS256 JWKS', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  const jwk = publicKey.export({ format: 'jwk' });
  jwk.kid = 'google-test-kid-1';
  jwk.alg = 'RS256';
  jwk.use = 'sig';

  const testClientId = 'test-google-client-id.apps.googleusercontent.com';
  const validIdToken = jwt.sign(
    {
      sub: 'google_sub_12345',
      email: 'tpo.officer@campus.edu',
      email_verified: true,
      name: 'TPO Officer',
    },
    privateKey,
    {
      algorithm: 'RS256',
      keyid: 'google-test-kid-1',
      audience: testClientId,
      issuer: 'https://accounts.google.com',
      expiresIn: '10m',
    }
  );

  const profile = await verifyGoogleIdToken(validIdToken, {
    clientId: testClientId,
    jwksKeys: [jwk],
  });
  assert.equal(profile.googleId, 'google_sub_12345');
  assert.equal(profile.email, 'tpo.officer@campus.edu');
  assert.equal(profile.name, 'TPO Officer');

  // Tampered payload/signature must fail
  const parts = validIdToken.split('.');
  const tamperedToken = `${parts[0]}.${parts[1]}.invalid_signature`;
  await assert.rejects(
    verifyGoogleIdToken(tamperedToken, {
      clientId: testClientId,
      jwksKeys: [jwk],
    })
  );
});

test('Google OAuth flow assigns roles via ADMIN_EMAILS and issues HS256 JWT cookie', async (t) => {
  process.env.JWT_SECRET = 'test_jwt_secret_key_for_unit_tests_32chars';
  process.env.CLIENT_URL = 'http://localhost:5173';
  process.env.GOOGLE_CLIENT_ID = 'test-client-id';
  process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret';
  process.env.ADMIN_EMAILS = 'tpo.admin@campus.edu';

  assert.equal(resolveUserRoleFromEmail('tpo.admin@campus.edu'), 'admin');
  assert.equal(resolveUserRoleFromEmail('student@campus.edu'), 'student');
  assert.equal(resolveUserRoleFromEmail('promoted@campus.edu', 'admin'), 'admin');

  // 1. Start Google OAuth sets CSRF state cookie & redirects to Google
  const resStart = createMockRes();
  googleAuthStart({}, resStart);
  assert.ok(resStart.cookies.oauth_state?.value);
  assert.equal(
    resStart.redirectUrl.startsWith('https://accounts.google.com/o/oauth2/v2/auth'),
    true
  );

  // 2. Callback rejects mismatched CSRF state
  const resBadState = createMockRes();
  await googleAuthCallback(
    {
      query: { code: 'abc', state: 'wrong' },
      cookies: { oauth_state: resStart.cookies.oauth_state.value },
    },
    resBadState
  );
  assert.equal(resBadState.redirectUrl, 'http://localhost:5173/login?error=invalid_oauth_state');

  // 3. Valid callback with mocked Google token + JWKS issues HS256 JWT (Header.Payload.Signature)
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  const jwk = publicKey.export({ format: 'jwk' });
  jwk.kid = 'kid-oauth-test';
  const idToken = jwt.sign(
    {
      sub: 'g_999',
      email: 'tpo.admin@campus.edu',
      email_verified: true,
      name: 'Dr. Meera',
    },
    privateKey,
    {
      algorithm: 'RS256',
      keyid: 'kid-oauth-test',
      audience: process.env.GOOGLE_CLIENT_ID,
      issuer: 'https://accounts.google.com',
      expiresIn: '5m',
    }
  );

  const originalFetch = globalThis.fetch;
  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  t.after(() => {
    globalThis.fetch = originalFetch;
    User.findOne = originalFindOne;
    User.create = originalCreate;
  });

  globalThis.fetch = async (url) => {
    if (String(url).includes('oauth2.googleapis.com/token')) {
      return {
        ok: true,
        json: async () => ({ id_token: idToken }),
      };
    }
    return {
      ok: true,
      json: async () => ({ keys: [jwk] }),
    };
  };

  const fakeAdminId = new mongoose.Types.ObjectId();
  User.findOne = async () => null;
  User.create = async (doc) => ({ _id: fakeAdminId, ...doc, createdAt: new Date() });

  const state = resStart.cookies.oauth_state.value;
  const resCallback = createMockRes();
  await googleAuthCallback(
    {
      query: { code: 'valid_code', state },
      cookies: { oauth_state: state },
    },
    resCallback
  );

  assert.equal(resCallback.redirectUrl, 'http://localhost:5173/admin');
  const issuedToken = resCallback.cookies.token?.value;
  assert.ok(issuedToken);

  const decoded = jwt.decode(issuedToken, { complete: true });
  assert.equal(decoded.header.alg, 'HS256');
  assert.equal(decoded.payload.role, 'admin');
  assert.equal(decoded.payload.email, 'tpo.admin@campus.edu');
});

test('Admin role assignment validates role, blocks self-demotion, and updates user role', async (t) => {
  assert.equal(updateUserRoleSchema.safeParse({ role: 'admin' }).success, true);
  assert.equal(updateUserRoleSchema.safeParse({ role: 'superadmin' }).success, false);

  const adminId = new mongoose.Types.ObjectId();
  const targetId = new mongoose.Types.ObjectId();

  // Block self-demotion
  const resSelf = createMockRes();
  await updateUserRole(
    {
      params: { id: adminId.toString() },
      body: { role: 'student' },
      user: { _id: adminId },
    },
    resSelf,
    (err) => {
      throw err;
    }
  );
  assert.equal(resSelf.statusCode, 400);

  const originalFindByIdAndUpdate = User.findByIdAndUpdate;
  const originalFind = User.find;
  t.after(() => {
    User.findByIdAndUpdate = originalFindByIdAndUpdate;
    User.find = originalFind;
  });

  User.findByIdAndUpdate = (id, update) => ({
    select: async () => ({
      _id: id,
      name: 'Student Two',
      email: 'student2@campus.edu',
      role: update.role,
      authProvider: 'google',
    }),
  });

  const resPromote = createMockRes();
  await updateUserRole(
    {
      params: { id: targetId.toString() },
      body: { role: 'admin' },
      user: { _id: adminId },
    },
    resPromote,
    (err) => {
      throw err;
    }
  );
  assert.equal(resPromote.statusCode, 200);
  assert.equal(resPromote.body.user.role, 'admin');

  User.find = () => ({
    select: () => ({
      sort: () => ({
        lean: async () => [
          {
            _id: targetId,
            name: 'Student Two',
            email: 'student2@campus.edu',
            role: 'admin',
            authProvider: 'google',
          },
        ],
      }),
    }),
  });

  const resList = createMockRes();
  await listUsers({}, resList, (err) => {
    throw err;
  });
  assert.equal(resList.statusCode, 200);
  assert.equal(resList.body.users.length, 1);
  assert.equal(resList.body.users[0].role, 'admin');
});

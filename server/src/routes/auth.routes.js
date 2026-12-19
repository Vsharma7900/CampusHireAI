import { Router } from 'express';
import {
  getMe,
  googleAuthCallback,
  googleAuthStart,
  listUsers,
  login,
  logout,
  register,
  updateUserRole,
} from '../controllers/auth.controller.js';
import verifyToken from '../middlewares/auth.middleware.js';
import authorizeRoles from '../middlewares/rbac.middleware.js';
import validate from '../middlewares/validate.middleware.js';
import {
  loginSchema,
  registerSchema,
  updateUserRoleSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/register', validate(registerSchema, 'body'), register);
router.post('/login', validate(loginSchema, 'body'), login);
router.post('/logout', logout);
router.get('/me', verifyToken, getMe);

// Google OAuth2 redirect flow
router.get('/google', googleAuthStart);
router.get('/google/callback', googleAuthCallback);

// Admin user role assignment
router.get('/users', verifyToken, authorizeRoles('admin'), listUsers);
router.patch(
  '/users/:id/role',
  verifyToken,
  authorizeRoles('admin'),
  validate(updateUserRoleSchema, 'body'),
  updateUserRole
);

export default router;

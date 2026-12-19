import { Router } from 'express';
import { createScan, getMyScans } from '../controllers/scan.controller.js';
import verifyToken from '../middlewares/auth.middleware.js';
import upload from '../middlewares/upload.middleware.js';
import validate from '../middlewares/validate.middleware.js';
import { createScanSchema } from '../validators/scan.validator.js';

const router = Router();

router.post(
  '/',
  verifyToken,
  upload.single('resume'),
  validate(createScanSchema, 'body'),
  createScan
);

router.get('/my', verifyToken, getMyScans);

export default router;

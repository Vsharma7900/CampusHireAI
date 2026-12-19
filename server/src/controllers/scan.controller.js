import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import JobRole from '../models/JobRole.js';
import ResumeScan from '../models/ResumeScan.js';
import { analyzeResumeWithLLM } from '../services/llm.service.js';

/**
 * POST /api/scans
 * Extract text from uploaded PDF resume, analyze against active JobRole via LLM/mock,
 * and persist a ResumeScan record for the authenticated user.
 */
export async function createScan(req, res, next) {
  try {
    if (!req.file || !req.file.buffer) {
      return res
        .status(400)
        .json({ message: 'Please upload a PDF resume file (field: resume).' });
    }

    const { jobRoleId } = req.body;

    let extracted;
    try {
      extracted = await pdfParse(new Uint8Array(req.file.buffer));
    } catch {
      return res.status(400).json({
        message: 'Unable to parse the uploaded PDF file. Ensure it is a valid PDF.',
      });
    }

    const resumeText = String(extracted?.text || '').trim();
    if (!resumeText) {
      return res.status(400).json({
        message:
          'No selectable text found in the PDF. Please upload a text-based PDF resume.',
      });
    }

    const jobRole = await JobRole.findOne({
      _id: jobRoleId,
      isActive: true,
    }).lean();

    if (!jobRole) {
      return res
        .status(404)
        .json({ message: 'Active job role not found.' });
    }

    const analysis = await analyzeResumeWithLLM({ resumeText, jobRole });

    const createdScan = await ResumeScan.create({
      userId: req.user._id,
      jobRoleId: jobRole._id,
      fileName: req.file.originalname,
      heuristicScore: analysis.heuristicScore,
      matchedSkills: analysis.matchedSkills,
      missingSkills: analysis.missingSkills,
      feedback: analysis.feedback,
    });

    const scanObj =
      typeof createdScan.toObject === 'function'
        ? createdScan.toObject()
        : { ...createdScan };

    return res.status(201).json({
      scan: {
        ...scanObj,
        jobRoleId: {
          _id: jobRole._id,
          title: jobRole.title,
          company: jobRole.company,
          requiredSkills: jobRole.requiredSkills,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/scans/my
 * Return the authenticated user's ResumeScan history sorted newest first.
 */
export async function getMyScans(req, res, next) {
  try {
    const scans = await ResumeScan.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('jobRoleId', 'title company requiredSkills')
      .lean();

    return res.status(200).json({ scans });
  } catch (err) {
    return next(err);
  }
}

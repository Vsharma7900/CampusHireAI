import mongoose from 'mongoose';
import InterviewSession from '../models/InterviewSession.js';
import JobRole from '../models/JobRole.js';
import {
  evaluateInterviewAnswer,
  generateInterviewQuestion,
} from '../services/llm.service.js';

const MAX_INTERVIEW_TURNS = 5;

function formatPopulatedSession(sessionDoc, jobRole) {
  const sessionObj =
    typeof sessionDoc.toObject === 'function'
      ? sessionDoc.toObject()
      : { ...sessionDoc };

  return {
    ...sessionObj,
    jobRoleId: {
      _id: jobRole._id,
      title: jobRole.title,
      company: jobRole.company,
      requiredSkills: jobRole.requiredSkills,
    },
  };
}

/**
 * POST /api/interviews
 * Start a new 5-turn InterviewSession for an active JobRole and generate Question #1.
 */
export async function startInterview(req, res, next) {
  try {
    const { jobRoleId } = req.body;

    const jobRole = await JobRole.findOne({
      _id: jobRoleId,
      isActive: true,
    }).lean();

    if (!jobRole) {
      return res.status(404).json({ message: 'Active job role not found.' });
    }

    const firstQuestion = await generateInterviewQuestion({
      jobRole,
      previousTurns: [],
    });

    const session = await InterviewSession.create({
      userId: req.user._id,
      jobRoleId: jobRole._id,
      status: 'in_progress',
      turns: [{ question: firstQuestion }],
      overallScore: 0,
    });

    return res.status(201).json({
      session: formatPopulatedSession(session, jobRole),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/interviews/:id/answer
 * Evaluate the current turn's answer, advance to the next question (< 5 turns),
 * or finalize the session (=== 5 turns) with 0-100 overallScore.
 */
export async function submitAnswer(req, res, next) {
  try {
    const { id } = req.params;
    const { answer } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid interview session ID.' });
    }

    const session = await InterviewSession.findById(id);
    if (!session) {
      return res.status(404).json({ message: 'Interview session not found.' });
    }

    if (session.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Forbidden: you cannot access another user’s interview session.',
      });
    }

    if (session.status !== 'in_progress') {
      return res.status(400).json({
        message: 'This interview session is already completed.',
      });
    }

    const lastTurn = session.turns[session.turns.length - 1];
    if (!lastTurn) {
      return res.status(400).json({
        message: 'Interview session has no active question.',
      });
    }

    const jobRole = await JobRole.findById(session.jobRoleId).lean();
    if (!jobRole) {
      return res.status(404).json({ message: 'Associated job role not found.' });
    }

    const evaluation = await evaluateInterviewAnswer({
      jobRole,
      question: lastTurn.question,
      answer,
    });

    lastTurn.answer = answer;
    lastTurn.score = evaluation.score;
    lastTurn.feedback = evaluation.feedback;

    if (session.turns.length < MAX_INTERVIEW_TURNS) {
      const nextQuestion = await generateInterviewQuestion({
        jobRole,
        previousTurns: session.turns,
      });
      session.turns.push({ question: nextQuestion });
    } else {
      session.status = 'completed';
      const totalTurnScore = session.turns.reduce(
        (sum, turn) => sum + (Number(turn.score) || 0),
        0
      );
      session.overallScore = Math.round(
        (totalTurnScore / (session.turns.length * 10)) * 100
      );
    }

    await session.save();

    return res.status(200).json({
      session: formatPopulatedSession(session, jobRole),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/interviews/my
 * Return all InterviewSession records for the authenticated user, newest first.
 */
export async function getMyInterviews(req, res, next) {
  try {
    const sessions = await InterviewSession.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('jobRoleId', 'title company')
      .lean();

    return res.status(200).json({ sessions });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/interviews/:id
 * Return a single InterviewSession after verifying ownership.
 */
export async function getInterviewById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid interview session ID.' });
    }

    const session = await InterviewSession.findById(id)
      .populate('jobRoleId', 'title company requiredSkills')
      .lean();

    if (!session) {
      return res.status(404).json({ message: 'Interview session not found.' });
    }

    if (session.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Forbidden: you do not have access to this interview session.',
      });
    }

    return res.status(200).json({ session });
  } catch (err) {
    return next(err);
  }
}

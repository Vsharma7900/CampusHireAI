import mongoose from 'mongoose';
import JobRole from '../models/JobRole.js';

const SORT_MAP = {
  newest: { createdAt: -1 },
  '-createdAt': { createdAt: -1 },
  oldest: { createdAt: 1 },
  createdAt: { createdAt: 1 },
  title_asc: { title: 1 },
  title: { title: 1 },
  '-title': { title: -1 },
  company_asc: { company: 1 },
  company: { company: 1 },
  '-company': { company: -1 },
};

function escapeRegex(input) {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function queryJobs({ page, limit, search, sortBy }, { includeInactive = false } = {}) {
  const filter = includeInactive ? {} : { isActive: true };

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { title: safeRegex },
      { company: safeRegex },
      { requiredSkills: safeRegex },
    ];
  }

  const sortOption = SORT_MAP[sortBy] || SORT_MAP.newest;
  const skip = (page - 1) * limit;

  const [jobs, total] = await Promise.all([
    JobRole.find(filter).sort(sortOption).skip(skip).limit(limit).lean(),
    JobRole.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    jobs,
    total,
    page,
    limit,
    totalPages,
  };
}

/**
 * GET /api/jobs
 * Public endpoint returning paginated, searchable, sortable active job roles.
 */
export async function getJobs(req, res, next) {
  try {
    const result = await queryJobs(req.query, { includeInactive: false });
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/jobs/manage
 * Admin-only endpoint returning both active and inactive job roles.
 */
export async function getAdminJobs(req, res, next) {
  try {
    const result = await queryJobs(req.query, { includeInactive: true });
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/jobs
 * Admin-only endpoint to create a new JobRole.
 */
export async function createJob(req, res, next) {
  try {
    const { title, company, description, requiredSkills } = req.body;

    const job = await JobRole.create({
      title,
      company,
      description,
      requiredSkills,
      createdBy: req.user._id,
    });

    return res.status(201).json({ job });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/jobs/:id
 * Admin-only endpoint to update an existing JobRole.
 */
export async function updateJob(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid job role ID.' });
    }

    const job = await JobRole.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!job) {
      return res.status(404).json({ message: 'Job role not found.' });
    }

    return res.status(200).json({ job });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/jobs/:id
 * Admin-only endpoint to soft-deactivate a JobRole (isActive: false).
 */
export async function deactivateJob(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid job role ID.' });
    }

    const job = await JobRole.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    );

    if (!job) {
      return res.status(404).json({ message: 'Job role not found.' });
    }

    return res.status(200).json({
      message: 'Job role deactivated successfully.',
      job,
    });
  } catch (err) {
    return next(err);
  }
}

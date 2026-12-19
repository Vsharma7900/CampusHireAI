import mongoose from 'mongoose';

const resumeScanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    jobRoleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobRole',
      required: [true, 'JobRole reference is required'],
    },
    fileName: {
      type: String,
      trim: true,
    },
    heuristicScore: {
      type: Number,
      min: 0,
      max: 100,
      required: [true, 'Heuristic score is required'],
    },
    matchedSkills: {
      type: [String],
      default: [],
    },
    missingSkills: {
      type: [String],
      default: [],
    },
    feedback: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

resumeScanSchema.index({ userId: 1, createdAt: -1 });

const ResumeScan = mongoose.model('ResumeScan', resumeScanSchema);

export default ResumeScan;

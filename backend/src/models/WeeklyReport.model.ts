import mongoose from 'mongoose';

const weeklyReportSchema = new mongoose.Schema(
  {
    managerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true
    },
    weekStart: {
      type: Date,
      required: true
    },
    weekEnd: {
      type: Date,
      required: true
    },
    weekNumber: {
      type: Number,
      min: 1,
      max: 52
    },
    summary: {
      type: String,
      required: true,
      trim: true
    },
    progressPercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    teamPerformance: {
      type: String,
      trim: true
    },
    issuesFaced: {
      type: String,
      trim: true
    },
    nextWeekPlan: {
      type: String,
      trim: true
    },
    status: {
      type: String,
      enum: ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'],
      default: 'DRAFT'
    },
    // Admin review fields
    adminComment: {
      type: String,
      trim: true
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reviewedAt: {
      type: Date
    },
    submittedAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

weeklyReportSchema.index({ managerId: 1, projectId: 1, weekStart: -1 });
weeklyReportSchema.index({ weekStart: -1 });

export default mongoose.model('WeeklyReport', weeklyReportSchema);

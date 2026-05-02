import mongoose, { Document, Schema } from 'mongoose';

export interface IDailyUpdate extends Document {
  employeeId: mongoose.Types.ObjectId;
  managerId: mongoose.Types.ObjectId;
  projectId: mongoose.Types.ObjectId;
  date: Date;
  hours: number; // New field for time tracking
  workDone: string;
  blockers?: string;
  tomorrowPlan?: string;
  status: 'DRAFT' | 'PENDING' | 'REVIEWED' | 'FLAGGED' | 'REJECTED'; 
  managerComment?: string;
  submittedAt?: Date;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const DailyUpdateSchema: Schema = new Schema(
  {
    // The employee submitting the update
    employeeId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true,
      index: true 
    },
    
    // The manager responsible for reviewing this
    managerId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true,
      index: true 
    },

    // The project context
    projectId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Project', 
      required: true,
      index: true
    },

    // Date of the work
    date: { 
      type: Date, 
      default: Date.now,
      index: true 
    },

    // New: Hours worked
    hours: {
      type: Number,
      required: [true, 'Please specify hours worked'],
      min: 0,
      max: 24
    },

    // Core content
    workDone: { 
      type: String, 
      required: [true, 'Please specify what you worked on today'],
      trim: true 
    },
    
    blockers: { type: String, default: '' },
    
    tomorrowPlan: { type: String, default: '' },

    // Workflow Status
    status: {
      type: String,
      enum: ['DRAFT', 'PENDING', 'REVIEWED', 'FLAGGED', 'REJECTED'],
      default: 'DRAFT',
      index: true
    },

    // Manager Actions
    managerComment: { type: String },
    
    // Workflow Metadata
    submittedAt: { type: Date },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date }
  },
  { 
    timestamps: true 
  }
);

// Optional: Index to prevent duplicate drafts/updates for same project/date if desired
// DailyUpdateSchema.index({ employeeId: 1, projectId: 1, date: 1 }, { unique: true });

export default mongoose.model<IDailyUpdate>('DailyUpdate', DailyUpdateSchema);
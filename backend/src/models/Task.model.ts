import mongoose, { Document, Schema } from 'mongoose';

// --- Sub-interfaces for specific features ---

interface IChecklistItem {
  _id: mongoose.Types.ObjectId;
  text: string;
  isCompleted: boolean;
}

interface IChecklist {
  _id: mongoose.Types.ObjectId;
  title: string;
  items: IChecklistItem[];
}

interface ITaskDependency {
  dependentTaskId: mongoose.Types.ObjectId;
  relationType: 'BLOCKING' | 'WAITING_ON';
}

interface ICustomFieldValue {
  fieldDefinitionId: mongoose.Types.ObjectId;
  value: any;
}

interface ITaskSpecificField {
  key: string;
  value: string;
}

// --- Main Task Interface ---

export interface ITask extends Document {
  projectId: mongoose.Types.ObjectId;
  parentTaskId?: mongoose.Types.ObjectId | null;
  taskKey: string;
  title: string;
  
  // CHANGED: Supports Tiptap JSON object
  description?: any;
  
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
  
  assigneeIds: mongoose.Types.ObjectId[]; 
  reporterId: mongoose.Types.ObjectId;
  
  dueDate?: Date;
  startDate?: Date;
  labels: string[];
  
  estimatedHours?: number;
  actualHours?: number;

  // NEW: Stores URLs of files uploaded to this task
  attachments: string[];

  // Advanced Features (Preserved from Backend1)
  dependencies: ITaskDependency[];
  checklists: IChecklist[];
  customFieldValues: ICustomFieldValue[];
  taskSpecificFields: ITaskSpecificField[];

  createdAt: Date;
  updatedAt: Date;
}

const TaskSchema: Schema = new Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true
    },
    
    parentTaskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
      index: true
    },

    taskKey: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    
    // CHANGED: Set to Mixed to store Tiptap JSON
    description: { 
      type: mongoose.Schema.Types.Mixed, 
      default: {} 
    },

    priority: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'HIGH',
      index: true
    },

    status: {
      type: String,
      enum: ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'],
      default: 'TODO',
      index: true
    },

    assigneeIds: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true
    }],

    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    dueDate: { type: Date },
    startDate: { type: Date },
    labels: [{ type: String, trim: true }],

    taskSpecificFields: [
      {
        key: { type: String, required: true, trim: true },
        value: { type: String, required: true, trim: true }
      }
    ],
    
    // NEW: Attachment URLs
    attachments: [{ type: String }],

    estimatedHours: { type: Number, min: 0 },
    actualHours: { type: Number, min: 0, default: 0 },

    // --- Advanced Features ---
    dependencies: [
      {
        dependentTaskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
        relationType: { type: String, enum: ['BLOCKING', 'WAITING_ON'], required: true }
      }
    ],

    checklists: [
      {
        title: { type: String, default: 'Checklist' },
        items: [
          {
            text: { type: String, required: true },
            isCompleted: { type: Boolean, default: false }
          }
        ]
      }
    ],

    customFieldValues: [
      {
        fieldDefinitionId: { type: mongoose.Schema.Types.ObjectId, required: true }, 
        value: { type: mongoose.Schema.Types.Mixed } 
      }
    ]
  },
  { 
    timestamps: true 
  }
);

TaskSchema.index({ assigneeIds: 1, status: 1 });

export default mongoose.model<ITask>('Task', TaskSchema);
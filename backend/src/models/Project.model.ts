import mongoose, { Document, Schema } from 'mongoose';

// Interface for Custom Field Definitions (The "Template")
export interface ICustomFieldDefinition {
  _id: mongoose.Types.ObjectId;
  name: string;
  type: 'TEXT' | 'NUMBER' | 'DROPDOWN' | 'DATE' | 'CHECKBOX';
  options?: string[]; // For dropdowns
}

export interface IProject extends Document {
  name: string;
  key: string;
  description?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'PLANNING' | 'ONGOING' | 'ON HOLD' | 'COMPLETED' | 'CANCELLED';
  startDate?: Date;
  endDate?: Date;
  assignedManagerId: mongoose.Types.ObjectId;
  
  // NEW: Link Project to a Team
  team?: mongoose.Types.ObjectId;
  
  createdBy: mongoose.Types.ObjectId;
  
  // Definitions for custom fields available in this project
  customFieldDefinitions: ICustomFieldDefinition[];
  
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema: Schema = new Schema(
  {
    name: { type: String, required: [true, 'Project name is required'], trim: true },
    key: { 
      type: String, 
      required: [true, 'Project Key is required'], 
      unique: true, 
      uppercase: true, 
      trim: true, 
      minlength: 2, 
      maxlength: 10 
    },
    description: { type: String, default: '' },
    priority: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'MEDIUM'
    },
    status: {
      type: String,
      enum: ['PLANNING', 'ONGOING', 'ON HOLD', 'COMPLETED', 'CANCELLED'],
      default: 'PLANNING'
    },
    startDate: { type: Date },
    endDate: { type: Date },
    
    assignedManagerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'A project must have an assigned Manager'],
      index: true
    },

    // --- NEW: Team Association ---
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: false // Optional in DB, but UI should enforce it for task assignment to work
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    // Custom Field Definitions
    customFieldDefinitions: [
      {
        name: { type: String, required: true },
        type: { 
          type: String, 
          enum: ['TEXT', 'NUMBER', 'DROPDOWN', 'DATE', 'CHECKBOX'], 
          required: true 
        },
        options: [{ type: String }] 
      }
    ]
  },
  { timestamps: true }
);

export default mongoose.model<IProject>('Project', ProjectSchema);

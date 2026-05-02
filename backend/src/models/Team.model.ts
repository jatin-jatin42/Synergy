import mongoose, { Document, Schema } from 'mongoose';

export interface ITeam extends Document {
  name: string;
  members: mongoose.Types.ObjectId[];
  managerId?: mongoose.Types.ObjectId;
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt?: Date;
  description?: string;
  projectId: mongoose.Types.ObjectId;
}

const TeamSchema: Schema<ITeam> = new Schema(
  {
    name: { 
      type: String, 
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    managerId: { 
      type: Schema.Types.ObjectId, 
      ref: "User", 
      required: true 
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    members: [{ 
      type: Schema.Types.ObjectId, 
      ref: "User" 
    }],
    createdBy: { 
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User' }
  },
  { timestamps: true }
);

export default mongoose.model<ITeam>('Team', TeamSchema);
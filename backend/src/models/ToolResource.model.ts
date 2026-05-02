import mongoose, { Document, Schema } from 'mongoose';

export interface IToolResource extends Document {
  toolName: string;
  description?: string;
  category: 'DevOps' | 'Frontend' | 'Backend' | 'Database' | 'Design' | 'Testing';
  officialUrl: string;
  documentationUrl?: string;
  logoUrl?: string;
  tags: string[];
  techStack: string[];
  pricing: 'Free' | 'Freemium' | 'Paid' | 'Open Source';
  features: string[];
  useCases: string[];
  createdBy: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  isActive: boolean;
  rating?: number;
  createdAt: Date;
  updatedAt: Date;
}

const ToolResourceSchema: Schema = new Schema(
  {
    toolName: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    category: {
      type: String,
      enum: ['DevOps', 'Frontend', 'Backend', 'Database', 'Design', 'Testing'],
      required: true
    },
    officialUrl: { type: String, required: true },
    documentationUrl: { type: String },
    logoUrl: { type: String },
    tags: [{ type: String }],
    techStack: [{ type: String }],
    pricing: { type: String, enum: ['Free', 'Freemium', 'Paid', 'Open Source'], default: 'Free' },
    features: [{ type: String }],
    useCases: [{ type: String }],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    isActive: { type: Boolean, default: true },
    rating: { type: Number, min: 1, max: 5 }
  },
  { timestamps: true }
);

export default mongoose.model<IToolResource>('ToolResource', ToolResourceSchema);

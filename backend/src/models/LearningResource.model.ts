import mongoose, { Document, Schema } from 'mongoose';

export interface ILearningResource extends Document {
  title: string;
  description?: string;
  category: 'Tutorial' | 'Article' | 'Video' | 'Course' | 'Documentation';
  url: string;
  tags: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  createdBy: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  isActive: boolean;
  views: number;
  likes: number;
  likedBy: mongoose.Types.ObjectId[];
  viewedBy: {
    user: mongoose.Types.ObjectId;
    viewedAt: Date;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const LearningResourceSchema: Schema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    category: {
      type: String,
      enum: ['Tutorial', 'Article', 'Video', 'Course', 'Documentation'],
      required: true
    },
    url: { type: String, required: true },
    tags: [{ type: String }],
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner'
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    isActive: { type: Boolean, default: true },
    views: { type: Number, default: 0 },
    likes: { type: Number, default: 0 },
    likedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    viewedBy: [{ 
      user: { type: Schema.Types.ObjectId, ref: 'User' },
      viewedAt: { type: Date, default: Date.now }
    }],
  },
  { timestamps: true }
);

export default mongoose.model<ILearningResource>('LearningResource', LearningResourceSchema);

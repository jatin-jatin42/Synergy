import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';
  managerId?: mongoose.Types.ObjectId | null;
  active?: boolean;
  createdAt: Date;
  updatedAt: Date;
  teamId?: string;
}

const UserSchema: Schema = new Schema<IUser>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ['ADMIN', 'MANAGER', 'EMPLOYEE', 'INTERN'],
    default: 'EMPLOYEE',
  },
  managerId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  active: { type: Boolean, default: true },
  teamId: { type: String }
});

export default mongoose.model<IUser>('User', UserSchema);

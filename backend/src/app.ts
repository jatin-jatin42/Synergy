// src/app.ts
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import session from 'express-session';
import issueRoutes from './routes/issues.routes';
import uploadRoutes from './routes/upload.routes';
import userRoutes from './routes/user.routes';
import authRoutes from './routes/auth.routes';
import meetingRoutes from './routes/meetings.routes';
import passport from './config/googlelogin';
import messageRoutes from './routes/message.routes';
import projectRoutes from './routes/project.routes';
import dailyUpdateRoutes from './routes/dailyupdate.routes';
import weeklyUpdateRoutes  from './routes/weeklyupdate.routes';
import taskRoutes from './routes/task.routes';
import learningResourceRoutes from './routes/learningResource.routes';
import toolResourceRoutes from './routes/toolResource.routes';
import notificationRoutes from './routes/notification.routes';
import teamRoutes from './routes/team.routes';

dotenv.config();

const app = express();

// CORS Configuration - MUST be before routes
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));


app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session middleware (required by passport for Google OAuth)
app.use(
  session({
    secret: process.env.JWT_SECRET as string,
    resave: false,
    saveUninitialized: false,
  })
);

// Initialize passport (Google login)
app.use(passport.initialize());
app.use(passport.session());

// Connect to MongoDB
mongoose
  .connect(process.env.MONGO_URI as string)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => {
    console.error('Failed to connect to MongoDB', err);
    process.exit(1);
  });

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/meetings', meetingRoutes);
app.use('/api/issues', issueRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/daily-updates', dailyUpdateRoutes);
app.use('/api/uploads', uploadRoutes); 

app.use('/api/weekly-reports', weeklyUpdateRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/resources/learning', learningResourceRoutes);
app.use('/api/resources/tools-tech', toolResourceRoutes);
app.use('/api/notifications', 
  notificationRoutes);
app.use('/api/teams', teamRoutes);
// Health check route
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

export default app;

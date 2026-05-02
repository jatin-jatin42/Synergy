// In your routes file (e.g., test.routes.ts)
import { Router } from 'express';
import { notifyProjectChange } from '../utils/notificationEngine';

const router = Router();

// Test notification endpoint
router.post('/test-notification', async (req, res) => {
  try {
    const { projectId, projectName, teamIds, action, userId } = req.body;
    
    await notifyProjectChange(projectId, projectName, teamIds, action, userId);
    
    res.json({ success: true, message: 'Notification sent' });
  } catch (error : any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

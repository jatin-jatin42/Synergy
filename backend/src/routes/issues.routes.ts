// src/routes/issues.routes.ts
import { Router } from 'express';
import { protect } from '../middleware/auth.middleware';
import multer from 'multer';
import {
  createIssue,
  getIssues,
  getIssueById,
  updateIssue,
  deleteIssue,
  addComment,
  deleteComment,
  deleteAttachment,
} from '../controllers/issues.controller';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(), // ⬅️ store in memory, not disk
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'text/csv',
    ];
    if (allowedMimes.includes(file.mimetype)) cb(null, true);
    else cb(new Error(`File type ${file.mimetype} not allowed`));
  },
});

// Create issue with files embedded in MongoDB
router.post('/', protect, upload.array('attachments', 10), createIssue);
router.get('/', protect, getIssues);
router.get('/:id', protect, getIssueById);
router.patch('/:id', protect, updateIssue);
router.delete('/:id', protect, deleteIssue);

router.post('/:id/comments', protect, addComment);
router.delete('/:issueId/comments/:commentId', protect, deleteComment);

router.delete('/:issueId/attachments/:attachmentId', protect, deleteAttachment);

export default router;

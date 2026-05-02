import { Router } from 'express';
import { upload } from '../config/multer';
import { protect } from '../middleware/auth.middleware';

const router = Router();

// Route: POST /api/uploads
// Access: Private (Logged in users only)
router.post('/', protect, upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
    }

    // Construct the public URL
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const fileUrl = `${baseUrl}/uploads/${req.file.filename}`;

    res.json({ 
        url: fileUrl,
        filename: req.file.filename,
        mimetype: req.file.mimetype
    });
});

export default router;
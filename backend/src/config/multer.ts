import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../../public/uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // Create unique filename: "file-timestamp-originalName"
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const cleanName = file.originalname.replace(/\s+/g, '-'); // Replace spaces with dashes
        cb(null, uniqueSuffix + '-' + cleanName);
    }
});

// File filter (Optional: restrict to images/docs)
const fileFilter = (req: any, file: Express.Multer.File, cb: any) => {
    // Accept images and common docs
    if (file.mimetype.match(/^image\/(jpeg|png|gif|webp)$/) || 
        file.mimetype.match(/application\/(pdf|msword|vnd.openxmlformats-officedocument.wordprocessingml.document)/)) {
        cb(null, true);
    } else {
        // You can choose to reject or just accept everything
        cb(null, true); 
    }
};

export const upload = multer({ 
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
    fileFilter: fileFilter
});
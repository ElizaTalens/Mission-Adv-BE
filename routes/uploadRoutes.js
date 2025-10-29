const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const uploadController = require('../controllers/uploadController');

const uploadDir = path.resolve(__dirname, '..', 'upload');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const timestamp = Date.now();
    const safeName = file.originalname.replace(/\s+/g, '_');
    cb(null, `${timestamp}-${safeName}`);
  },
});

const upload = multer({ storage });

const router = express.Router();

router.post('/upload', upload.single('file'), uploadController.handleUpload);

module.exports = router;

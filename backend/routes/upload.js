import express from 'express';
import multer from 'multer';
import path from 'path';
import { pool } from "../db.js";

const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'backend/uploads');
  },
  filename: function (req, file, cb) {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, unique + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

router.post('/', upload.single('file'), (req, res) => {
  res.json({ url: `/uploads/${req.file.filename}` });
});

export default router;

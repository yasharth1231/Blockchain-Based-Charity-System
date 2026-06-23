// FileName: /2nd copy/backend/app.js
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/auth.js';
import uploadRoutes from './routes/upload.js';
import campaignRoutes from './routes/campaigns.js'; // Will be updated
import donationRoutes from './routes/donations.js'; // Will be created/updated
dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));
// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// Serve compiled contract artifacts to the frontend
app.use('/build', express.static(path.join(__dirname, '..', 'build')));
// Serve the frontend
app.use('/', express.static(path.join(__dirname, '..', 'public')));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/campaigns', campaignRoutes); // This will include the new /all-donations route
app.use('/api/donations', donationRoutes); // This will include the new /history route
// Fallback to index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
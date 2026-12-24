import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import api from './routes/api.js';
import { errorHandler } from './middleware/error.js';

if (!process.env.JWT_SECRET || !process.env.MONGO_URI) throw new Error('Set JWT_SECRET and MONGO_URI in server/.env');

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json({ limit: '100kb' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.get('/', (req, res) => res.send('FloodGuard API is running. Open http://localhost:5173'));
app.use('/api/auth', authRoutes);
app.use('/api', api);
app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found.' }));
app.use(errorHandler);

await connectDB();
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`API on http://localhost:${port}`));

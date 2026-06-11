import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

import connectDB from './config/database.js';
import authRoutes         from './routes/authRoutes.js';
import jobRoutes          from './routes/jobRoutes.js';
import applicationRoutes  from './routes/applicationRoutes.js';
import adminRoutes        from './routes/adminRoutes.js';
import uploadRoutes       from './routes/uploadRoutes.js';
import notificationRoutes  from './routes/notificationRoutes.js';
import convocationRoutes           from './routes/convocationRoutes.js';
import standaloneConvocationRoutes from './routes/standaloneConvocationRoutes.js';

connectDB();

const app    = express();
const isProd = process.env.NODE_ENV === 'production';

// ── Security ──────────────────────────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));

// ── CORS ──────────────────────────────────────────────────────────────────────
const allowedOrigins = [
  'http://localhost:5173', 'http://localhost:3000',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin) || !isProd) return cb(null, true);
    cb(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true,
  methods: ['GET','POST','PUT','DELETE','PATCH','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}));

// ── Body + files ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Rate limiting ─────────────────────────────────────────────────────────────
app.use('/api/', rateLimit({ windowMs: 15*60*1000, max: isProd ? 300 : 5000, standardHeaders: true }));
app.use('/api/auth/login',    rateLimit({ windowMs: 15*60*1000, max: isProd ? 10 : 200, skipSuccessfulRequests: true }));
app.use('/api/auth/register', rateLimit({ windowMs: 60*60*1000, max: isProd ? 5  : 100 }));

// ── Static uploads ────────────────────────────────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Dev logging ───────────────────────────────────────────────────────────────
if (!isProd) {
  app.use((req, _, next) => { console.log(`${new Date().toISOString().slice(11,19)} ${req.method} ${req.path}`); next(); });
}

// ── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/auth',          authRoutes);
app.use('/api/jobs',          jobRoutes);
app.use('/api/applications',  applicationRoutes);
app.use('/api/admin',         adminRoutes);
app.use('/api/upload',        uploadRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/convocations',           convocationRoutes);
app.use('/api/standalone-convocations', standaloneConvocationRoutes);

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({
  success: true, status: 'operational',
  service: 'Portail Recrutement — الديوان الوطني للبريد التونسي',
  version: '1.0.0', environment: process.env.NODE_ENV || 'development',
  timestamp: new Date().toISOString(),
}));

// ── Production: serve frontend ────────────────────────────────────────────────
if (isProd) {
  const dist = path.join(__dirname, '../front/dist');
  app.use(express.static(dist));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api') && !req.path.startsWith('/uploads'))
      res.sendFile(path.join(dist, 'index.html'));
  });
}

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use('/api/*', (req, res) => res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` }));

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Global error:', err.name, err.message);
  if (err.name === 'ValidationError')
    return res.status(400).json({ success: false, message: 'Validation error', errors: Object.values(err.errors).map(e=>e.message) });
  if (err.name === 'CastError')
    return res.status(400).json({ success: false, message: 'Invalid ID format' });
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(400).json({ success: false, message: `${field} already in use` });
  }
  if (err.name === 'JsonWebTokenError')
    return res.status(401).json({ success: false, message: 'Invalid token' });
  if (err.name === 'TokenExpiredError')
    return res.status(401).json({ success: false, message: 'Session expired — please log in again' });
  if (err.message?.includes('LIMIT_FILE_SIZE'))
    return res.status(400).json({ success: false, message: 'File too large (max 5 MB)' });
  res.status(err.statusCode || 500).json({
    success: false, message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🏛️  Portail Recrutement — الديوان الوطني للبريد`);
  console.log(`📍 Port: ${PORT}  |  Mode: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 API: http://localhost:${PORT}/api`);
  console.log(`💚 Health: http://localhost:${PORT}/api/health\n`);
});

process.on('SIGTERM', () => server.close(() => process.exit(0)));
process.on('SIGINT',  () => server.close(() => process.exit(0)));
process.on('uncaughtException', err => { console.error('Uncaught:', err); process.exit(1); });
process.on('unhandledRejection', reason => console.error('Unhandled rejection:', reason));

export default app;

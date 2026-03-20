// Load .env in development (Render/Railway inject env vars directly in production)
if (process.env.NODE_ENV !== 'production') { try { require('dotenv').config(); } catch {} }
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';

import authRoutes      from './routes/auth';
import amenityRoutes   from './routes/amenities';
import eventRoutes     from './routes/events';
import uploadRoutes    from './routes/upload';
import adminUserRoutes from './routes/admin/users';
import savedRoutes     from './routes/saved';
import itineraryRoutes from './routes/itineraries';
import historyRoutes   from './routes/history';
import resourceRoutes  from './routes/resources';
import { apiLimiter }  from './middleware/rateLimit';

const app  = express();
const PORT = parseInt(process.env.PORT ?? '4000');

// ── Security & parsing ────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin:      process.env.FRONTEND_URL ?? 'http://localhost:3000',
  credentials: true, // required for cookies
}));
app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ── Rate limiting ─────────────────────────────────────────────
app.use('/api/', apiLimiter);

// ── Routes ────────────────────────────────────────────────────
app.use('/api/auth',         authRoutes);
app.use('/api/amenities',    amenityRoutes);
app.use('/api/events',       eventRoutes);
app.use('/api/upload',       uploadRoutes);
app.use('/api/admin/users',  adminUserRoutes);
app.use('/api/saved',        savedRoutes);
app.use('/api/itineraries',  itineraryRoutes);
app.use('/api/history',      historyRoutes);
app.use('/api/resources',    resourceRoutes);

// ── Health check ──────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// ── 404 ───────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

// ── Global error handler ──────────────────────────────────────
app.use((err: any, _req: any, res: any, _next: any) => {
  console.error('[unhandled]', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`\n🚀 Jewish Denver API running on http://localhost:${PORT}`);
  console.log(`   ENV: ${process.env.NODE_ENV ?? 'development'}\n`);
});

export default app;
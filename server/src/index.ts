import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { prisma } from './lib/prisma';
import { errorHandler } from './middleware/errorHandler';
import authRouter from './routes/auth';
import categoriesRouter from './routes/categories';
import leadsRouter from './routes/leads';
import dashboardRouter from './routes/dashboard';
import reportsRouter from './routes/reports';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      service: 'leadscope-api',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      status: 'error',
      service: 'leadscope-api',
      database: 'disconnected',
      message: error instanceof Error ? error.message : 'Database connection failed',
    });
  }
});

app.use('/api', authRouter);
app.use('/api', categoriesRouter);
app.use('/api', leadsRouter);
app.use('/api', dashboardRouter);
app.use('/api', reportsRouter);

app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found', code: 'NOT_FOUND' });
});

app.use(errorHandler);

export { app };

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`LeadScope API listening on http://localhost:${PORT}`);
  });
}

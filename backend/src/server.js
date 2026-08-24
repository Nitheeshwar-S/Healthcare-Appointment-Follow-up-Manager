const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const routes = require('./routes');
const { errorHandler } = require('./middleware/errorHandler.middleware');
const { initBackgroundJobs } = require('./jobs');

const app = express();

// Security & Middleware
app.use(helmet());
app.use(
  cors({
    origin: env.FRONTEND_URL || '*',
    credentials: true,
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate Limiting on Auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: 100, // Limit each IP
  message: { success: false, message: 'Too many login attempts. Please try again later.', code: 'RATE_LIMIT_EXCEEDED' },
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api', routes);

// Global Error Handler
app.use(errorHandler);

// Start Server & Background Jobs if not in test environment
let server;
let jobs;

if (process.env.NODE_ENV !== 'test') {
  jobs = initBackgroundJobs();
  server = app.listen(env.PORT, () => {
    console.log(`====================================================`);
    console.log(` Healthcare Appointment & Follow-up Manager Backend`);
    console.log(` Running on port: ${env.PORT}`);
    console.log(` Environment: ${env.NODE_ENV}`);
    console.log(` Database: ${env.DATABASE_URL.split('@')[1] || 'PostgreSQL'}`);
    console.log(`====================================================`);
  });
}

// Graceful Shutdown
const gracefulShutdown = () => {
  console.log('\n[Server] Shutting down gracefully...');
  if (jobs) jobs.stop();
  if (server) {
    server.close(() => {
      console.log('[Server] HTTP server closed.');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

module.exports = app;

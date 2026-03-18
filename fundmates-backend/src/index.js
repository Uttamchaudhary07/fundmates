import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import fileUpload from 'express-fileupload';

// Import routes
import authRoutes from './routes/authRoutes.js';
import memberRoutes from './routes/memberRoutes.js';
import loanRoutes from './routes/loanRoutes.js';
import contributionRoutes from './routes/contributionRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import reportsRoutes from './routes/reportsRoutes.js';
import roleRoutes from './routes/roleRoutes.js';

// Import middleware
import { errorHandler } from './middleware/errorHandler.js';
import { ensureDefaultRoles } from './services/rbacService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;
let server;
let isShuttingDown = false;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(fileUpload());

const connectDatabase = async () => {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fundmates');
  console.log('✓ MongoDB connected');
  await ensureDefaultRoles();
  console.log('✓ System roles initialized');
};

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/contributions', contributionRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/roles', roleRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling middleware (must be last)
app.use(errorHandler);

const gracefulShutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\n⚠ Received ${signal}. Starting graceful shutdown...`);

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) return reject(error);
          resolve();
        });
      });
      console.log('✓ HTTP server closed');
    }

    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
      console.log('✓ MongoDB connection closed');
    }

    console.log('✓ Graceful shutdown complete');
    process.exit(0);
  } catch (error) {
    console.error('✗ Error during graceful shutdown:', error.message);
    process.exit(1);
  }
};

const startServer = async () => {
  try {
    await connectDatabase();

    server = app.listen(PORT, () => {
      console.log(`✓ Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('✗ Failed to start server:', error.message);
    process.exit(1);
  }
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

process.on('uncaughtException', (error) => {
  console.error('✗ Uncaught Exception:', error.message);
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  console.error('✗ Unhandled Rejection:', message);
  gracefulShutdown('unhandledRejection');
});

startServer();

export default app;

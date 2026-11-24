import dotenv from 'dotenv';

dotenv.config();

const { connectDB } = await import('./config/db.js');
const { createApp } = await import('./app.js');

async function start() {
  await connectDB();

  const app = createApp();
  const port = process.env.PORT || 5000;

  const server = app.listen(port, () => {
    console.log(`[server] EcoSphere API listening on port ${port} (${process.env.NODE_ENV || 'development'})`);
  });

  const shutdown = (signal) => {
    console.log(`[server] Received ${signal}, shutting down gracefully...`);
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});

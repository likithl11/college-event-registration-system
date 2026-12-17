require('dotenv').config();

const app = require('./app');
const { connectDB } = require('./config/db');
const { seedDatabase } = require('./services/seedService');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await connectDB(process.env.MONGO_URI);
    console.log('Connected to MongoDB successfully');

    if (process.env.AUTO_SEED === 'true') {
      await seedDatabase();
    }

    const server = app.listen(PORT, () => {
      console.log(`College Event API server running on port ${PORT}`);
    });

    const shutdown = (signal) => {
      console.log(`Received ${signal}. Shutting down gracefully...`);
      server.close(() => {
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();

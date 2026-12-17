const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the configured URI.
 * Throws if MONGO_URI is missing so misconfigurations fail fast.
 */
async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI environment variable is not defined');
  }

  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(mongoUri);
  return conn;
}

module.exports = { connectDB };

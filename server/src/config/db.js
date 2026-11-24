import mongoose from 'mongoose';

/**
 * Connects to MongoDB (Atlas or any Mongo URI) using Mongoose.
 * Exits the process on failure in non-test environments so the app
 * never silently runs without a database.
 */
export async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env and configure it.');
  }

  mongoose.set('strictQuery', true);

  try {
    const conn = await mongoose.connect(uri);
    console.log(`[db] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    console.error('[db] MongoDB connection failed:', err.message);
    if (process.env.NODE_ENV !== 'test') {
      process.exit(1);
    } else {
      throw err;
    }
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
}

import mongoose from 'mongoose';

const globalCache = globalThis.__campushireMongoose || {
  conn: null,
  promise: null,
};
globalThis.__campushireMongoose = globalCache;

/**
 * Connect to MongoDB using Mongoose ODM with connection caching for serverless environments.
 */
export async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is required.');
  }

  if (globalCache.conn && mongoose.connection.readyState === 1) {
    return globalCache.conn;
  }

  if (!globalCache.promise) {
    globalCache.promise = mongoose
      .connect(mongoUri, {
        serverSelectionTimeoutMS: 10000,
        family: 4,
      })
      .then((mongooseInstance) => {
        console.log(`MongoDB connected: ${mongooseInstance.connection.host}`);
        return mongooseInstance;
      })
      .catch((err) => {
        globalCache.promise = null;
        const msg = err?.message || '';
        if (msg.includes('SSL alert') || msg.includes('tlsv1 alert internal error')) {
          throw new Error(
            `MongoDB Atlas TLS handshake rejected (${msg}). Add your current IP (or 0.0.0.0/0) under MongoDB Atlas -> Network Access.`
          );
        }
        throw err;
      });
  }

  globalCache.conn = await globalCache.promise;
  return globalCache.conn;
}

export default connectDB;

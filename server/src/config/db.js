import mongoose from 'mongoose';

/**
 * Connect to MongoDB using Mongoose ODM.
 */
export async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is required.');
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
      family: 4,
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    const msg = err?.message || '';
    if (msg.includes('SSL alert') || msg.includes('tlsv1 alert internal error')) {
      throw new Error(
        `MongoDB Atlas TLS handshake rejected (${msg}). Add your current IP (or 0.0.0.0/0) under MongoDB Atlas -> Network Access.`
      );
    }
    throw err;
  }
}

export default connectDB;

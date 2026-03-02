const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the URI from environment variables.
 * Uses retry logic with exponential backoff to handle intermittent connectivity.
 * Scaling note: For multi-site deployment, use MongoDB Atlas with connection pooling
 * and replica sets. For 100+ cameras, shard by worker_id or workstation_id.
 */
const connectDB = async (retries = 5, delay = 3000) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      // Mongoose v9+: no options needed — useNewUrlParser/useUnifiedTopology are removed
      const conn = await mongoose.connect(process.env.MONGO_URI);
      console.log(`✅ MongoDB connected: ${conn.connection.host}`);
      return;
    } catch (err) {
      console.error(`❌ MongoDB connection attempt ${attempt}/${retries} failed: ${err.message}`);
      if (attempt === retries) {
        console.error('🔥 All MongoDB connection attempts failed. Exiting.');
        process.exit(1);
      }
      // Exponential backoff: wait longer between each retry
      await new Promise((res) => setTimeout(res, delay * attempt));
    }
  }
};

module.exports = connectDB;

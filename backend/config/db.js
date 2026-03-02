const mongoose = require('mongoose');
const connectDB = async (retries = 5, delay = 3000) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const conn = await mongoose.connect(process.env.MONGO_URI);
      console.log(`✅ MongoDB connected: ${conn.connection.host}`);
      return;
    } catch (err) {
      console.error(`❌ MongoDB connection attempt ${attempt}/${retries} failed: ${err.message}`);
      if (attempt === retries) {
        console.error('🔥 All MongoDB connection attempts failed. Exiting.');
        process.exit(1);
      }
      await new Promise((res) => setTimeout(res, delay * attempt));
    }
  }
};
module.exports = connectDB;

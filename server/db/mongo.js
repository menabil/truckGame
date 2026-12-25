const mongoose = require("mongoose");

async function connectDatabase() {
  const uri = process.env.MONGODB_URL;
  if (!uri) {
    console.warn("MONGODB_URL is not set — using in-memory fallback store.");
    return false;
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log(`MongoDB connected: ${mongoose.connection.name}`);
    return true;
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    return false;
  }
}

module.exports = { connectDatabase };

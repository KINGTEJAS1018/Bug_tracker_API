const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the URI configured in environment variables.
 */
const connectDB = async () => {
  const conn = await mongoose.connect(process.env.MONGO_URI);
  console.log(`MongoDB connected: ${conn.connection.host}`);
};

module.exports = connectDB;

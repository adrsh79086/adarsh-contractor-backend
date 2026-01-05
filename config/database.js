const mongoose = require('mongoose');
const User = require('../models/User');

const MONGO_URI = process.env.MONGO_URI;

class Database {
  async init() {
    try {
      if (!MONGO_URI) {
        throw new Error('MONGO_URI is not defined in environment variables');
      }

      await mongoose.connect(MONGO_URI);
      console.log('Connected to MongoDB');

      await this.createDefaultAdmin();
    } catch (error) {
      console.error('MongoDB connection error:', error);
      process.exit(1);
    }
  }

  async createDefaultAdmin() {
    try {
      const adminExists = await User.findOne({ username: 'admin' });

      if (!adminExists) {
        await User.create({
          username: 'admin',
          email: 'admin@adarshcontractor.com',
          password: 'admin123', // will be hashed by pre-save hook
          role: 'admin'
        });

        console.log('✅ Default admin created');
        console.log('👉 username: admin');
        console.log('👉 password: admin123');
      } else {
        console.log('ℹ️ Default admin already exists');
      }
    } catch (error) {
      console.error('Error creating default admin:', error);
    }
  }

  async disconnect() {
    await mongoose.disconnect();
  }
}

module.exports = new Database();

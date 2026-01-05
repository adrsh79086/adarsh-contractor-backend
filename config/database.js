const mongoose = require('mongoose');
const User = require('../models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/adarsh-contractor';

class Database {
  async init() {
    try {
      await mongoose.connect(MONGODB_URI, {
        useNewUrlParser: true,
        useUnifiedTopology: true
      });
      console.log('Connected to MongoDB');
      await this.createDefaultAdmin();
    } catch (error) {
      console.error('MongoDB connection error:', error);
      throw error;
    }
  }

  async createDefaultAdmin() {
    try {
      const adminExists = await User.findOne({ username: 'admin' });
      
      if (!adminExists) {
        // Password will be hashed automatically by the User model's pre-save hook
        await User.create({
          username: 'admin',
          email: 'admin@adarshcontractor.com',
          password: 'admin123', // Plain password - will be hashed by pre-save hook
          role: 'admin'
        });
        console.log('Default admin created (username: admin, password: admin123)');
      } else {
        console.log('Default admin already exists');
        // Reset admin password if it exists (in case it was double-hashed)
        const admin = await User.findOne({ username: 'admin' });
        if (admin) {
          admin.password = 'admin123'; // Will be re-hashed by pre-save hook
          await admin.save();
          console.log('Admin password reset to default');
        }
      }
    } catch (error) {
      console.error('Error creating default admin:', error);
    }
  }

  async disconnect() {
    await mongoose.disconnect();
  }
}

const database = new Database();
module.exports = database;

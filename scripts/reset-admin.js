require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/adarsh-contractor';

async function resetAdmin() {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('Connected to MongoDB');

    // Find or create admin user
    let admin = await User.findOne({ username: 'admin' });
    
    if (admin) {
      // Reset password - will be hashed by pre-save hook
      admin.password = 'admin123';
      await admin.save();
      console.log('✓ Admin password reset successfully');
    } else {
      // Create new admin
      admin = await User.create({
        username: 'admin',
        email: 'admin@adarshcontractor.com',
        password: 'admin123',
        role: 'admin'
      });
      console.log('✓ Admin user created successfully');
    }

    console.log('Admin credentials:');
    console.log('  Username: admin');
    console.log('  Password: admin123');
    
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

resetAdmin();


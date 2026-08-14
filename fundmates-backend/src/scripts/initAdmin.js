import User from '../models/User.js';

export const initializeAdminUser = async () => {
  try {
    // Check if admin already exists
    const adminExists = await User.findOne({ email: 'admin@fundmates.com' });
    
    if (!adminExists) {
      console.log('Creating default admin user...');
      
      const admin = new User({
        email: 'admin@fundmates.com',
        password: 'admin123',
        name: 'Admin User',
        phone: '1234567890',
        role: 'platform_admin',
        status: 'active'
      });
      
      await admin.save();
      console.log('✓ Default admin user created');
      console.log('  Email: admin@fundmates.com');
      console.log('  Password: admin123');
    } else {
      console.log('✓ Admin user already exists');
    }
  } catch (error) {
    console.error('Error initializing admin user:', error.message);
  }
};

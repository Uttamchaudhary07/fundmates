import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import { MEMBER_ROLE } from '../config/roles.js';
import { ensureDefaultRoles, syncUserRoles } from '../services/rbacService.js';

dotenv.config();

// Parse command line arguments
const parseArgs = () => {
  const args = process.argv.slice(2);
  const parsed = {
    admin: null,
    password: null,
    name: null,
    phone: null,
    role: 'platform_admin'
  };

  args.forEach(arg => {
    if (arg.startsWith('admin:')) {
      parsed.admin = arg.split(':')[1];
    } else if (arg.startsWith('password:')) {
      parsed.password = arg.split(':')[1];
    } else if (arg.startsWith('name:')) {
      parsed.name = arg.split(':')[1].replace(/['"]/g, '');
    } else if (arg.startsWith('phone:')) {
      parsed.phone = arg.split(':')[1];
    } else if (arg.startsWith('role:')) {
      parsed.role = arg.split(':')[1];
    }
  });

  return parsed;
};

const seedAdmin = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fundmates');
    console.log('✓ Connected to MongoDB');
    await ensureDefaultRoles();
    console.log('✓ System roles initialized');

    const cmdArgs = parseArgs();

    // If custom admin provided via command line
    if (cmdArgs.admin && cmdArgs.password) {
      const customAdminExists = await User.findOne({ email: cmdArgs.admin });
      
      if (customAdminExists) {
        console.log(`ℹ User ${cmdArgs.admin} already exists`);
      } else {
        const customAdmin = new User({
          email: cmdArgs.admin,
          password: cmdArgs.password,
          name: cmdArgs.name || 'Admin User',
          phone: cmdArgs.phone || '1234567890',
          role: MEMBER_ROLE,
          roles: [],
          status: 'active'
        });
        await customAdmin.save();

        const elevatedRoles = cmdArgs.role && cmdArgs.role !== MEMBER_ROLE ? [cmdArgs.role] : [];
        await syncUserRoles(customAdmin, elevatedRoles, null);

        console.log(`✓ User created successfully`);
        console.log(`  Email: ${cmdArgs.admin}`);
        console.log(`  Password: ${cmdArgs.password}`);
        console.log(`  Roles: ${elevatedRoles.length ? elevatedRoles.join(', ') : 'member'}`);
      }
    } else {
      // Default seeding behavior
      console.log('📝 Creating default users...\n');
      
      // Check if admin already exists
      const adminExists = await User.findOne({ email: 'admin@fundmates.com' });
      
      if (adminExists) {
        console.log('ℹ Admin user already exists');
      } else {
        // Create admin user
        const admin = new User({
          email: 'admin@fundmates.com',
          password: 'admin123',
          name: 'Admin User',
          phone: '1234567890',
          role: MEMBER_ROLE,
          roles: [],
          status: 'active'
        });
        await admin.save();
        await syncUserRoles(admin, ['platform_admin'], null);
        console.log('✓ Admin user created successfully');
        console.log('  Email: admin@fundmates.com');
        console.log('  Password: admin123');
      }

      // Check if demo member exists
      const memberExists = await User.findOne({ email: 'member@fundmates.com' });
      
      if (memberExists) {
        console.log('ℹ Demo member already exists');
      } else {
        // Create demo member user
        const member = new User({
          email: 'member@fundmates.com',
          password: 'member123',
          name: 'Demo Member',
          phone: '9876543210',
          role: MEMBER_ROLE,
          roles: [],
          status: 'active'
        });
        await member.save();
        console.log('✓ Demo member created successfully');
        console.log('  Email: member@fundmates.com');
        console.log('  Password: member123');
      }
    }

    console.log('\n✅ Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error.message);
    process.exit(1);
  }
};

seedAdmin();

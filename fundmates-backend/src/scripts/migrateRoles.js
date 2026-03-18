import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import { normalizeRoleName } from '../config/roles.js';
import { ensureDefaultRoles, getUserSystemRoleNames, syncUserRoles } from '../services/rbacService.js';

dotenv.config();

const migrateRoles = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fundmates');
    console.log('✓ Connected to MongoDB');

    await ensureDefaultRoles();
    console.log('✓ System roles initialized');

    const users = await User.find({}).populate('roles', 'roleName');
    console.log(`📊 Found ${users.length} users`);

    let migratedCount = 0;

    for (const user of users) {
      const existingRoles = await getUserSystemRoleNames(user);
      const legacyRole = normalizeRoleName(user.role);

      if (existingRoles.length === 0 && legacyRole && legacyRole !== 'member') {
        await syncUserRoles(user, [legacyRole], null);
        migratedCount += 1;
        console.log(`✓ Migrated ${user.email}: [${legacyRole}]`);
      }
    }

    console.log(`✅ Migration complete. Updated ${migratedCount} users.`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  }
};

migrateRoles();

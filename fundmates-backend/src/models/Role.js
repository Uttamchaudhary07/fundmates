import mongoose from 'mongoose';
import { ALL_ROLES, ROLE_PERMISSIONS } from '../config/roles.js';

const roleSchema = new mongoose.Schema({
  roleName: {
    type: String,
    enum: ALL_ROLES,
    unique: true,
    required: true,
    trim: true
  },
  slug: {
    type: String,
    unique: true,
    required: true,
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  permissions: {
    type: [String],
    default: []
  },
  isSystem: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

roleSchema.pre('validate', function autoPermissions(next) {
  if (this.roleName && !this.slug) {
    this.slug = this.roleName;
  }

  if (this.roleName && (!this.permissions || this.permissions.length === 0)) {
    this.permissions = ROLE_PERMISSIONS[this.roleName] || [];
  }
  next();
});

const Role = mongoose.model('Role', roleSchema);

export default Role;

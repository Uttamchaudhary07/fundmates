import mongoose from 'mongoose';

const userRoleSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  roleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role',
    required: true
  },
  assignedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  }
}, { timestamps: true });

userRoleSchema.index({ userId: 1, roleId: 1 }, { unique: true });
userRoleSchema.index({ roleId: 1 });

const UserRole = mongoose.model('UserRole', userRoleSchema);

export default UserRole;

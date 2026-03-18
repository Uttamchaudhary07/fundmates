import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: [
      'contribution_submitted',
      'contribution_approved',
      'contribution_rejected',
      'loan_requested',
      'loan_approved',
      'loan_rejected',
      'loan_disbursed',
      'payment_overdue',
      'role_assigned',
      'role_removed',
      'system_announcement'
    ],
    required: true
  },
  isRead: {
    type: Boolean,
    default: false
  },
  relatedId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },
  relatedModel: {
    type: String,
    enum: ['Contribution', 'Loan', 'User', null],
    default: null
  },
  actionUrl: {
    type: String,
    default: null
  },
  icon: {
    type: String,
    default: null // e.g., 'check', 'cross', 'info'
  },
  color: {
    type: String,
    default: null // e.g., 'green', 'red', 'blue'
  },
  readAt: {
    type: Date,
    default: null
  }
}, { timestamps: true });

// Index for efficient queries
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, isRead: 1 });

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;

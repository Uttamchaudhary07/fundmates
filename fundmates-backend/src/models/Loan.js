import mongoose from 'mongoose';

const loanSchema = new mongoose.Schema({
  borrowerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  reason: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['pending_review', 'awaiting_guarantors', 'approved', 'rejected', 'disbursed', 'active', 'completed', 'defaulted'],
    default: 'pending_review'
  },
  interestRate: {
    type: Number,
    default: 5 // percent per annum
  },
  duration: {
    type: Number,
    required: true // in months
  },
  guarantors: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending'
    }
  }],
  approvalHistory: [{
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvalDate: { type: Date, default: Date.now },
    stage: String // e.g., "admin_approval", "treasurer_approval"
  }],
  disbursalDate: {
    type: Date,
    default: null
  },
  expectedCompletionDate: {
    type: Date,
    default: null
  },
  overdueNotifiedAt: {
    type: Date,
    default: null
  },
  actualCompletionDate: {
    type: Date,
    default: null
  },
  rejectionReason: {
    type: String,
    default: null
  },
  notes: {
    type: String,
    default: null
  },
  attachments: [{
    type: String // File paths/URLs
  }],
  sheetsSync: {
    isSynced: { type: Boolean, default: false },
    syncedAt: Date,
    sheetRow: Number
  }
}, { timestamps: true });

// Index for efficient queries
loanSchema.index({ borrowerId: 1, status: 1 });
loanSchema.index({ status: 1 });

const Loan = mongoose.model('Loan', loanSchema);
export default Loan;

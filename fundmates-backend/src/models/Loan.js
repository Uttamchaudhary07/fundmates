import mongoose from 'mongoose';

const loanSchema = new mongoose.Schema({
  communityId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Community',
    default: null
  },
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
    enum: [
      'pending_guarantor',
      'guarantor_rejected',
      'pending_review',
      'pool_rejected',
      'approved',
      'rejected',
      'active',
      'closed'
    ],
    default: 'pending_guarantor'
  },
  interestRate: {
    type: Number,
    default: 1.5
  },
  lateFeeRate: {
    type: Number,
    default: 2
  },
  duration: {
    type: Number,
    required: true // in months
  },
  guarantors: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
    remark: { type: String, default: null },
    actedAt: { type: Date, default: null }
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
  firstDueDate: {
    type: Date,
    default: null
  },
  nextDueDate: {
    type: Date,
    default: null
  },
  principalOutstanding: {
    type: Number,
    default: 0
  },
  currentInterestDue: {
    type: Number,
    default: 0
  },
  currentLateFeeDue: {
    type: Number,
    default: 0
  },
  principalInstallmentAmount: {
    type: Number,
    default: 0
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
  guarantorDecisionReason: {
    type: String,
    default: null
  },
  poolCheckReason: {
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

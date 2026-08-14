import mongoose from 'mongoose';

const contributionSchema = new mongoose.Schema({
  memberId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  communityId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Community',
    default: null
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  month: {
    type: String,
    required: true // Format: "YYYY-MM"
  },
  transactionId: {
    type: String,
    unique: true,
    sparse: true
  },
  method: {
    type: String,
    enum: ['cash', 'cheque', 'bank_transfer', 'digital_wallet'],
    default: 'cash'
  },
  status: {
    type: String,
    enum: ['SUBMITTED', 'VERIFIED', 'REJECTED'],
    default: 'SUBMITTED'
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  rejectionReason: {
    type: String,
    default: null
  },
  notes: {
    type: String,
    default: null
  },
  proofUrl: {
    type: String,
    default: null
  },
  monthlyExpectedAmount: {
    type: Number,
    default: 1000
  },
  accountingPostedAt: {
    type: Date,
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
contributionSchema.index({ memberId: 1, month: 1 });
contributionSchema.index({ status: 1, month: 1 });

const Contribution = mongoose.model('Contribution', contributionSchema);
export default Contribution;

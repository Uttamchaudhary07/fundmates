import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
  communityId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Community',
    default: null
  },
  transactionType: {
    type: String,
    enum: ['contribution', 'loan_disbursement', 'loan_repayment', 'expense', 'other'],
    required: true
  },
  relatedId: {
    type: mongoose.Schema.Types.ObjectId
  },
  relatedModel: {
    type: String,
    enum: ['Contribution', 'Loan', 'LoanPayment', null]
  },
  amount: {
    type: Number,
    required: true
  },
  debit: {
    type: Number,
    default: 0
  },
  credit: {
    type: Number,
    default: 0
  },
  description: {
    type: String,
    required: true
  },
  transactionDate: {
    type: Date,
    required: true
  },
  balance: {
    type: Number,
    default: 0
  },
  recordedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  notes: {
    type: String,
    default: null
  },
  sheetsSync: {
    isSynced: { type: Boolean, default: false },
    syncedAt: Date,
    sheetRow: Number
  }
}, { timestamps: true });

// Index for efficient queries
transactionSchema.index({ transactionDate: -1 });
transactionSchema.index({ transactionType: 1, transactionDate: -1 });

const Transaction = mongoose.model('Transaction', transactionSchema);
export default Transaction;

import mongoose from 'mongoose';

const loanPaymentSchema = new mongoose.Schema({
  communityId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Community',
    default: null
  },
  loanId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Loan',
    required: true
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
  principalAmount: {
    type: Number,
    default: 0
  },
  interestAmount: {
    type: Number,
    default: 0
  },
  lateFeeAmount: {
    type: Number,
    default: 0
  },
  excessToPrincipalAmount: {
    type: Number,
    default: 0
  },
  billId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LoanBill',
    default: null
  },
  paymentDate: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['SUBMITTED', 'VERIFIED', 'REJECTED'],
    default: 'SUBMITTED'
  },
  method: {
    type: String,
    enum: ['cash', 'cheque', 'bank_transfer', 'digital_wallet'],
    default: 'cash'
  },
  notes: {
    type: String,
    default: null
  },
  proofUrl: {
    type: String,
    default: null
  },
  recordedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  verifiedAt: {
    type: Date,
    default: null
  },
  rejectionReason: {
    type: String,
    default: null
  },
  accountingPostedAt: {
    type: Date,
    default: null
  },
  sheetsSync: {
    isSynced: { type: Boolean, default: false },
    syncedAt: Date,
    sheetRow: Number
  }
}, { timestamps: true });

// Index for efficient queries
loanPaymentSchema.index({ loanId: 1, paymentDate: -1 });
loanPaymentSchema.index({ borrowerId: 1, status: 1 });

const LoanPayment = mongoose.model('LoanPayment', loanPaymentSchema);
export default LoanPayment;

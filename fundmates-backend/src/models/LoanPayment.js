import mongoose from 'mongoose';

const loanPaymentSchema = new mongoose.Schema({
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
    required: true
  },
  interestAmount: {
    type: Number,
    default: 0
  },
  paymentDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'late', 'defaulted'],
    default: 'pending'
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
  recordedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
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

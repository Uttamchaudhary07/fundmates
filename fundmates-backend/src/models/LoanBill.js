import mongoose from 'mongoose';

const loanBillSchema = new mongoose.Schema({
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
  communityId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Community',
    default: null
  },
  cycleMonth: {
    type: String,
    required: true
  },
  dueDate: {
    type: Date,
    required: true
  },
  principalDue: {
    type: Number,
    default: 0
  },
  interestDue: {
    type: Number,
    default: 0
  },
  lateFeeDue: {
    type: Number,
    default: 0
  },
  totalDue: {
    type: Number,
    default: 0
  },
  totalPaid: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['UNPAID', 'PARTIAL', 'PAID', 'OVERDUE'],
    default: 'UNPAID'
  }
}, { timestamps: true });

loanBillSchema.index({ loanId: 1, dueDate: 1 });
loanBillSchema.index({ borrowerId: 1, status: 1 });

const LoanBill = mongoose.model('LoanBill', loanBillSchema);
export default LoanBill;

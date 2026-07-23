import mongoose from 'mongoose';

const bidSchema = new mongoose.Schema(
  {
    auction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Auction',
      required: true,
    },
    bidder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: [true, 'Bid amount is required'],
      min: [0, 'Bid amount cannot be negative'],
    },
    isWinning: {
      type: Boolean,
      default: false,
    },
    isAutoBid: {
      type: Boolean,
      default: false,
    },
    maxAutoBid: {
      type: Number,
    },
  },
  { timestamps: true }
);

bidSchema.index({ auction: 1, amount: -1 });
bidSchema.index({ bidder: 1, createdAt: -1 });
bidSchema.index({ auction: 1, bidder: 1 });

const Bid = mongoose.model('Bid', bidSchema);
export default Bid;

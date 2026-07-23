import mongoose from 'mongoose';

const auctionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    images: [
      {
        url: String,
        publicId: String,
      },
    ],
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    startingPrice: {
      type: Number,
      required: [true, 'Starting price is required'],
      min: [0, 'Starting price cannot be negative'],
    },
    currentPrice: {
      type: Number,
      default: function () {
        return this.startingPrice;
      },
    },
    reservePrice: {
      type: Number,
      min: [0, 'Reserve price cannot be negative'],
    },
    bidIncrement: {
      type: Number,
      default: 1,
      min: [1, 'Bid increment must be at least 1'],
    },
    startTime: {
      type: Date,
      required: [true, 'Start time is required'],
    },
    endTime: {
      type: Date,
      required: [true, 'End time is required'],
    },
    status: {
      type: String,
      enum: ['draft', 'scheduled', 'active', 'ended', 'cancelled', 'sold'],
      default: 'draft',
    },
    winner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    winningBid: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bid',
    },
    totalBids: {
      type: Number,
      default: 0,
    },
    condition: {
      type: String,
      enum: ['new', 'like-new', 'good', 'fair', 'poor'],
      default: 'good',
    },
    location: {
      city: String,
      state: String,
      country: String,
    },
    views: {
      type: Number,
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

auctionSchema.index({ title: 'text', description: 'text' });
auctionSchema.index({ status: 1, endTime: 1 });
auctionSchema.index({ category: 1, status: 1 });
auctionSchema.index({ seller: 1 });

auctionSchema.methods.isActive = function () {
  const now = new Date();
  return this.status === 'active' && now >= this.startTime && now < this.endTime;
};

auctionSchema.methods.getTimeRemaining = function () {
  const now = new Date();
  const remaining = this.endTime - now;
  return remaining > 0 ? remaining : 0;
};

const Auction = mongoose.model('Auction', auctionSchema);
export default Auction;

import { body } from 'express-validator';
import Bid from '../models/Bid.js';
import Auction from '../models/Auction.js';
import { catchAsync } from '../utils/AppError.js';
import { placeBid } from '../services/auctionService.js';
import { notifyOutbid, notifyBidPlaced } from '../services/notificationService.js';

export const bidValidation = [
  body('amount').isFloat({ min: 0 }).withMessage('Valid bid amount is required'),
];

export const createBid = catchAsync(async (req, res) => {
  const { amount } = req.body;
  const auctionId = req.params.auctionId;
  const io = req.app.get('io');

  try {
    const { bid, auction, previousBidderId } = await placeBid(
      auctionId,
      req.user._id,
      parseFloat(amount),
      io
    );

    if (previousBidderId && previousBidderId.toString() !== req.user._id.toString()) {
      await notifyOutbid(previousBidderId, auction, amount);
    }

    await notifyBidPlaced(req.user._id, auction, amount);

    res.status(201).json({ success: true, bid, auction: {
      _id: auction._id,
      currentPrice: auction.currentPrice,
      totalBids: auction.totalBids,
    }});
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

export const getBidHistory = catchAsync(async (req, res) => {
  const bids = await Bid.find({ auction: req.params.auctionId })
    .populate('bidder', 'name avatar')
    .sort('-createdAt')
    .limit(50);

  res.status(200).json({ success: true, data: bids });
});

export const getHighestBid = catchAsync(async (req, res) => {
  const bid = await Bid.findOne({ auction: req.params.auctionId })
    .sort({ amount: -1 })
    .populate('bidder', 'name avatar');

  res.status(200).json({ success: true, bid });
});

export const getUserBidOnAuction = catchAsync(async (req, res) => {
  const bid = await Bid.findOne({
    auction: req.params.auctionId,
    bidder: req.user._id,
  }).sort('-amount');

  res.status(200).json({ success: true, bid });
});

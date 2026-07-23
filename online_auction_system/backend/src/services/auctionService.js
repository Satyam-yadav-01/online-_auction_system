import Auction from '../models/Auction.js';
import Bid from '../models/Bid.js';
import {
  notifyAuctionEnded,
  notifyAuctionWon,
} from './notificationService.js';
import { sendAuctionWonEmail } from '../utils/email.js';
import User from '../models/User.js';

export const finalizeAuction = async (auctionId) => {
  const auction = await Auction.findById(auctionId);
  if (!auction || auction.status === 'ended' || auction.status === 'sold') {
    return auction;
  }

  const highestBid = await Bid.findOne({ auction: auctionId })
    .sort({ amount: -1 })
    .populate('bidder', 'name email');

  auction.status = 'ended';

  if (highestBid) {
    const meetsReserve =
      !auction.reservePrice || highestBid.amount >= auction.reservePrice;

    if (meetsReserve) {
      auction.winner = highestBid.bidder._id;
      auction.winningBid = highestBid._id;
      auction.currentPrice = highestBid.amount;
      auction.status = 'sold';
      highestBid.isWinning = true;
      await highestBid.save();

      await Bid.updateMany(
        { auction: auctionId, _id: { $ne: highestBid._id } },
        { isWinning: false }
      );

      await notifyAuctionWon(highestBid.bidder._id, auction);
      try {
        await sendAuctionWonEmail(highestBid.bidder, auction);
      } catch (err) {
        console.error('Failed to send auction won email:', err.message);
      }
    }
  }

  await auction.save();
  await notifyAuctionEnded(auction.seller, auction, !!auction.winner);

  return auction;
};

export const activateScheduledAuctions = async () => {
  const now = new Date();
  const result = await Auction.updateMany(
    {
      status: 'scheduled',
      startTime: { $lte: now },
      endTime: { $gt: now },
    },
    { status: 'active' }
  );
  return result.modifiedCount;
};

export const processExpiredAuctions = async () => {
  const now = new Date();
  const expiredAuctions = await Auction.find({
    status: { $in: ['active', 'scheduled'] },
    endTime: { $lte: now },
  }).select('_id');

  const results = [];
  for (const auction of expiredAuctions) {
    const finalized = await finalizeAuction(auction._id);
    results.push(finalized);
  }
  return results;
};

export const placeBid = async (auctionId, bidderId, amount, io) => {
  const auction = await Auction.findById(auctionId).populate('seller', 'name');
  if (!auction) {
    throw new Error('Auction not found');
  }

  const now = new Date();
  if (auction.status !== 'active' || now < auction.startTime || now >= auction.endTime) {
    throw new Error('Auction is not active');
  }

  if (auction.seller._id.toString() === bidderId.toString()) {
    throw new Error('You cannot bid on your own auction');
  }

  const minBid = auction.currentPrice + auction.bidIncrement;
  if (amount < minBid) {
    throw new Error(`Minimum bid is $${minBid}`);
  }

  const previousWinningBid = await Bid.findOne({ auction: auctionId, isWinning: true });

  await Bid.updateMany({ auction: auctionId }, { isWinning: false });

  const bid = await Bid.create({
    auction: auctionId,
    bidder: bidderId,
    amount,
    isWinning: true,
  });

  auction.currentPrice = amount;
  auction.totalBids += 1;
  await auction.save();

  const populatedBid = await Bid.findById(bid._id).populate('bidder', 'name avatar');

  if (io) {
    io.to(`auction:${auctionId}`).emit('newBid', {
      bid: populatedBid,
      auction: {
        _id: auction._id,
        currentPrice: auction.currentPrice,
        totalBids: auction.totalBids,
        endTime: auction.endTime,
      },
    });
  }

  return { bid: populatedBid, auction, previousBidderId: previousWinningBid?.bidder };
};

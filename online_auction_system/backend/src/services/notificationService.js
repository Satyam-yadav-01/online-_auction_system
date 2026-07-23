import Notification from '../models/Notification.js';

let ioInstance = null;

export const setIO = (io) => {
  ioInstance = io;
};

export const createNotification = async ({ userId, type, title, message, data = {} }) => {
  const notification = await Notification.create({
    user: userId,
    type,
    title,
    message,
    data,
  });

  if (ioInstance) {
    ioInstance.to(`user:${userId}`).emit('notification', notification);
  }

  return notification;
};

export const notifyOutbid = async (previousBidderId, auction, newAmount) => {
  if (!previousBidderId) return;
  await createNotification({
    userId: previousBidderId,
    type: 'outbid',
    title: 'You have been outbid!',
    message: `Someone placed a higher bid of $${newAmount} on "${auction.title}".`,
    data: { auctionId: auction._id },
  });
};

export const notifyAuctionWon = async (winnerId, auction) => {
  await createNotification({
    userId: winnerId,
    type: 'auction_won',
    title: 'Congratulations! You won!',
    message: `You won the auction for "${auction.title}" at $${auction.currentPrice}.`,
    data: { auctionId: auction._id },
  });
};

export const notifyAuctionEnded = async (sellerId, auction, hasWinner) => {
  await createNotification({
    userId: sellerId,
    type: 'auction_ended',
    title: 'Auction Ended',
    message: hasWinner
      ? `Your auction "${auction.title}" ended with a winning bid of $${auction.currentPrice}.`
      : `Your auction "${auction.title}" ended with no bids.`,
    data: { auctionId: auction._id },
  });
};

export const notifyBidPlaced = async (bidderId, auction, amount) => {
  await createNotification({
    userId: bidderId,
    type: 'bid_placed',
    title: 'Bid Placed Successfully',
    message: `Your bid of $${amount} on "${auction.title}" was placed.`,
    data: { auctionId: auction._id },
  });
};

export const notifyPaymentSuccess = async (userId, auction, amount) => {
  await createNotification({
    userId,
    type: 'payment_success',
    title: 'Payment Successful',
    message: `Payment of $${amount} for "${auction.title}" was successful.`,
    data: { auctionId: auction._id },
  });
};

import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { placeBid } from '../services/auctionService.js';
import { notifyOutbid, notifyBidPlaced } from '../services/notificationService.js';
import { finalizeAuction } from '../services/auctionService.js';

export const initializeSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.user = await User.findById(decoded.id);
      }
      next();
    } catch {
      next();
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}${socket.user ? ` (${socket.user.name})` : ''}`);

    if (socket.user) {
      socket.join(`user:${socket.user._id}`);
    }

    socket.on('joinAuction', (auctionId) => {
      socket.join(`auction:${auctionId}`);
      socket.emit('joinedAuction', { auctionId });
    });

    socket.on('leaveAuction', (auctionId) => {
      socket.leave(`auction:${auctionId}`);
    });

    socket.on('placeBid', async ({ auctionId, amount }) => {
      if (!socket.user) {
        return socket.emit('bidError', { message: 'Authentication required' });
      }

      try {
        const { bid, auction, previousBidderId } = await placeBid(
          auctionId,
          socket.user._id,
          parseFloat(amount),
          io
        );

        if (previousBidderId && previousBidderId.toString() !== socket.user._id.toString()) {
          await notifyOutbid(previousBidderId, auction, amount);
        }

        await notifyBidPlaced(socket.user._id, auction, amount);

        socket.emit('bidSuccess', { bid, auction: {
          _id: auction._id,
          currentPrice: auction.currentPrice,
          totalBids: auction.totalBids,
        }});
      } catch (error) {
        socket.emit('bidError', { message: error.message });
      }
    });

    socket.on('auctionEnded', async (auctionId) => {
      try {
        const auction = await finalizeAuction(auctionId);
        io.to(`auction:${auctionId}`).emit('auctionFinalized', { auction });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });
};

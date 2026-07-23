import cron from 'node-cron';
import {
  processExpiredAuctions,
  activateScheduledAuctions,
} from '../services/auctionService.js';

export const startCronJobs = (io) => {
  cron.schedule('* * * * *', async () => {
    try {
      const activated = await activateScheduledAuctions();
      const finalized = await processExpiredAuctions();

      if (finalized.length > 0 && io) {
        finalized.forEach((auction) => {
          io.to(`auction:${auction._id}`).emit('auctionFinalized', { auction });
        });
      }

      if (activated > 0 || finalized.length > 0) {
        console.log(`Cron: activated ${activated}, finalized ${finalized.length} auctions`);
      }
    } catch (error) {
      console.error('Cron job error:', error.message);
    }
  });

  console.log('Auction cron jobs started (every minute)');
};

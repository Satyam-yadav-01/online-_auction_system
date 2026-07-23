import { Router } from 'express';
import {
  createBid,
  getBidHistory,
  getHighestBid,
  getUserBidOnAuction,
  bidValidation,
} from '../controllers/bidController.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router({ mergeParams: true });

router.get('/history', getBidHistory);
router.get('/highest', getHighestBid);

router.use(protect, restrictTo('buyer', 'seller', 'admin'));

router.get('/my-bid', getUserBidOnAuction);
router.post('/', bidValidation, validate, createBid);

export default router;

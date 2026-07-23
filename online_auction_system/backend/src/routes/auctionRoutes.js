import { Router } from 'express';
import {
  getAuctions,
  getAuction,
  createAuction,
  updateAuction,
  deleteAuction,
  getSellerAuctions,
  getSellerStats,
  getAuctionBids,
  getMyBids,
  endAuctionEarly,
  getFeaturedAuctions,
  auctionValidation,
} from '../controllers/auctionController.js';
import { protect, restrictTo, optionalAuth } from '../middleware/auth.js';
import { validate, upload } from '../middleware/validate.js';

const router = Router();

router.get('/', optionalAuth, getAuctions);
router.get('/featured', getFeaturedAuctions);
router.get('/my-bids', protect, restrictTo('buyer', 'seller', 'admin'), getMyBids);
router.get('/seller/mine', protect, restrictTo('seller', 'admin'), getSellerAuctions);
router.get('/seller/stats', protect, restrictTo('seller', 'admin'), getSellerStats);
router.get('/:id', optionalAuth, getAuction);
router.get('/:id/bids', getAuctionBids);

router.use(protect);

router.post(
  '/',
  restrictTo('seller', 'admin'),
  upload.array('images', 10),
  auctionValidation,
  validate,
  createAuction
);

router.put(
  '/:id',
  restrictTo('seller', 'admin'),
  upload.array('images', 10),
  updateAuction
);

router.delete('/:id', restrictTo('seller', 'admin'), deleteAuction);
router.post('/:id/end', restrictTo('seller', 'admin'), endAuctionEarly);

export default router;

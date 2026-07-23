import { Router } from 'express';
import {
  createReview,
  getUserReviews,
  getAuctionReviews,
  updateReview,
  deleteReview,
  reviewValidation,
} from '../controllers/reviewController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/user/:userId', getUserReviews);
router.get('/auction/:auctionId', getAuctionReviews);

router.use(protect);

router.post('/:auctionId', reviewValidation, validate, createReview);
router.put('/:id', updateReview);
router.delete('/:id', deleteReview);
router.get('/my-reviews', getUserReviews);

export default router;

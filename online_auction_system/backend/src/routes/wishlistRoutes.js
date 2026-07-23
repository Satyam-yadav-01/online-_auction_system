import { Router } from 'express';
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  toggleWishlist,
} from '../controllers/wishlistController.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = Router();

router.use(protect, restrictTo('buyer', 'seller', 'admin'));

router.get('/', getWishlist);
router.post('/:auctionId', addToWishlist);
router.delete('/:auctionId', removeFromWishlist);
router.put('/:auctionId/toggle', toggleWishlist);

export default router;

import { Router } from 'express';
import {
  createCheckout,
  verifyRazorpay,
  confirmStripe,
  getMyOrders,
  getPayment,
  getWonAuctions,
} from '../controllers/paymentController.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = Router();

router.use(protect, restrictTo('buyer', 'seller', 'admin'));

router.get('/orders', getMyOrders);
router.get('/won-auctions', getWonAuctions);
router.get('/:id', getPayment);
router.post('/checkout/:auctionId', createCheckout);
router.post('/razorpay/verify', verifyRazorpay);
router.post('/stripe/confirm', confirmStripe);

export default router;

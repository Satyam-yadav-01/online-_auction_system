import { Router } from 'express';
import {
  getDashboardStats,
  getAllUsers,
  updateUser,
  deleteUser,
  getAllAuctionsAdmin,
  updateAuctionAdmin,
  getAllPayments,
  getReports,
  createCategory,
  updateCategory,
  deleteCategory,
  getAllReviewsAdmin,
  deleteReview,
  categoryValidation,
} from '../controllers/adminController.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect, restrictTo('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/reports', getReports);

router.get('/users', getAllUsers);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);

router.get('/auctions', getAllAuctionsAdmin);
router.put('/auctions/:id', updateAuctionAdmin);

router.get('/payments', getAllPayments);

router.post('/categories', categoryValidation, validate, createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

router.get('/reviews', getAllReviewsAdmin);
router.delete('/reviews/:id', deleteReview);

export default router;

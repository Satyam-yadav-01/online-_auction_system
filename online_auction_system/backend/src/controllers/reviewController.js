import mongoose from 'mongoose';
import { body } from 'express-validator';
import Review from '../models/Review.js';
import Auction from '../models/Auction.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import { catchAsync } from '../utils/AppError.js';
import { getPagination, paginateResponse } from '../utils/pagination.js';
import { createNotification } from '../services/notificationService.js';

export const reviewValidation = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').optional().trim().isLength({ max: 1000 }),
  body('type').isIn(['buyer-to-seller', 'seller-to-buyer']).withMessage('Invalid review type'),
];

export const createReview = catchAsync(async (req, res) => {
  const { auctionId } = req.params;
  const { rating, comment, type } = req.body;

  const auction = await Auction.findById(auctionId);
  if (!auction || auction.status !== 'sold') {
    return res.status(400).json({ success: false, message: 'Cannot review this auction' });
  }

  let revieweeId;
  if (type === 'buyer-to-seller') {
    if (auction.winner?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the buyer can review the seller' });
    }
    revieweeId = auction.seller;
    const payment = await Payment.findOne({
      user: req.user._id,
      auction: auctionId,
      status: 'completed',
    });
    if (!payment) {
      return res.status(400).json({ success: false, message: 'Payment must be completed before reviewing' });
    }
  } else {
    if (auction.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the seller can review the buyer' });
    }
    revieweeId = auction.winner;
  }

  const existing = await Review.findOne({ auction: auctionId, reviewer: req.user._id });
  if (existing) {
    return res.status(400).json({ success: false, message: 'You already reviewed this auction' });
  }

  const review = await Review.create({
    reviewer: req.user._id,
    reviewee: revieweeId,
    auction: auctionId,
    rating,
    comment,
    type,
  });

  await createNotification({
    userId: revieweeId,
    type: 'review_received',
    title: 'New Review Received',
    message: `You received a ${rating}-star review.`,
    data: { auctionId },
  });

  const populated = await Review.findById(review._id)
    .populate('reviewer', 'name avatar')
    .populate('reviewee', 'name');

  res.status(201).json({ success: true, review: populated });
});

export const getUserReviews = catchAsync(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const userId = req.params.userId || req.user._id;

  const [reviews, total] = await Promise.all([
    Review.find({ reviewee: userId })
      .populate('reviewer', 'name avatar')
      .populate('auction', 'title')
      .sort('-createdAt')
      .skip(skip)
      .limit(limit),
    Review.countDocuments({ reviewee: userId }),
  ]);

  const stats = await Review.aggregate([
    { $match: { reviewee: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  res.status(200).json({
    ...paginateResponse(reviews, total, page, limit),
    stats: stats[0] || { averageRating: 0, totalReviews: 0 },
  });
});

export const getAuctionReviews = catchAsync(async (req, res) => {
  const reviews = await Review.find({ auction: req.params.auctionId })
    .populate('reviewer', 'name avatar')
    .sort('-createdAt');

  res.status(200).json({ success: true, data: reviews });
});

export const updateReview = catchAsync(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    return res.status(404).json({ success: false, message: 'Review not found' });
  }

  if (review.reviewer.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }

  review.rating = req.body.rating ?? review.rating;
  review.comment = req.body.comment ?? review.comment;
  await review.save();

  res.status(200).json({ success: true, review });
});

export const deleteReview = catchAsync(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    return res.status(404).json({ success: false, message: 'Review not found' });
  }

  if (review.reviewer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }

  await review.deleteOne();
  res.status(200).json({ success: true, message: 'Review deleted' });
});

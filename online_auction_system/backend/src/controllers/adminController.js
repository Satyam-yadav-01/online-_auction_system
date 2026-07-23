import { body } from 'express-validator';
import User from '../models/User.js';
import Auction from '../models/Auction.js';
import Payment from '../models/Payment.js';
import Bid from '../models/Bid.js';
import Category from '../models/Category.js';
import Review from '../models/Review.js';
import { catchAsync } from '../utils/AppError.js';
import { getPagination, paginateResponse } from '../utils/pagination.js';

export const getDashboardStats = catchAsync(async (req, res) => {
  const [
    totalUsers,
    totalSellers,
    totalBuyers,
    totalAuctions,
    activeAuctions,
    totalRevenue,
    totalBids,
    totalCategories,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'seller' }),
    User.countDocuments({ role: 'buyer' }),
    Auction.countDocuments(),
    Auction.countDocuments({ status: 'active' }),
    Payment.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Bid.countDocuments(),
    Category.countDocuments(),
  ]);

  const recentAuctions = await Auction.find()
    .populate('seller', 'name email')
    .populate('category', 'name')
    .sort('-createdAt')
    .limit(5);

  const recentPayments = await Payment.find({ status: 'completed' })
    .populate('user', 'name email')
    .populate('auction', 'title')
    .sort('-createdAt')
    .limit(5);

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalUsers,
        totalSellers,
        totalBuyers,
        totalAuctions,
        activeAuctions,
        totalRevenue: totalRevenue[0]?.total || 0,
        totalBids,
        totalCategories,
      },
      recentAuctions,
      recentPayments,
    },
  });
});

export const getAllUsers = catchAsync(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (req.query.role) filter.role = req.query.role;
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } },
    ];
  }
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';

  const [users, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.status(200).json(paginateResponse(users, total, page, limit));
});

export const updateUser = catchAsync(async (req, res) => {
  const { role, isActive, isVerified } = req.body;
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role, isActive, isVerified },
    { new: true, runValidators: true }
  );

  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  res.status(200).json({ success: true, user });
});

export const deleteUser = catchAsync(async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }
  res.status(200).json({ success: true, message: 'User deleted' });
});

export const getAllAuctionsAdmin = catchAsync(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const [auctions, total] = await Promise.all([
    Auction.find(filter)
      .populate('seller', 'name email')
      .populate('category', 'name')
      .sort('-createdAt')
      .skip(skip)
      .limit(limit),
    Auction.countDocuments(filter),
  ]);

  res.status(200).json(paginateResponse(auctions, total, page, limit));
});

export const updateAuctionAdmin = catchAsync(async (req, res) => {
  const auction = await Auction.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  })
    .populate('seller', 'name')
    .populate('category', 'name');

  if (!auction) {
    return res.status(404).json({ success: false, message: 'Auction not found' });
  }

  res.status(200).json({ success: true, auction });
});

export const getAllPayments = catchAsync(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .populate('user', 'name email')
      .populate('auction', 'title')
      .sort('-createdAt')
      .skip(skip)
      .limit(limit),
    Payment.countDocuments(filter),
  ]);

  res.status(200).json(paginateResponse(payments, total, page, limit));
});

export const getReports = catchAsync(async (req, res) => {
  const { startDate, endDate } = req.query;
  const dateFilter = {};
  if (startDate || endDate) {
    dateFilter.createdAt = {};
    if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
    if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
  }

  const [revenueByMonth, auctionsByStatus, topCategories, topSellers] = await Promise.all([
    Payment.aggregate([
      { $match: { status: 'completed', ...dateFilter } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          revenue: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Auction.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Auction.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: '$category' },
      { $project: { name: '$category.name', count: 1 } },
    ]),
    Auction.aggregate([
      { $match: { status: 'sold', ...dateFilter } },
      { $group: { _id: '$seller', totalSales: { $sum: '$currentPrice' }, count: { $sum: 1 } } },
      { $sort: { totalSales: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'seller',
        },
      },
      { $unwind: '$seller' },
      { $project: { name: '$seller.name', email: '$seller.email', totalSales: 1, count: 1 } },
    ]),
  ]);

  res.status(200).json({
    success: true,
    data: { revenueByMonth, auctionsByStatus, topCategories, topSellers },
  });
});

export const categoryValidation = [
  body('name').trim().notEmpty().withMessage('Category name is required'),
];

export const createCategory = catchAsync(async (req, res) => {
  const category = await Category.create(req.body);
  res.status(201).json({ success: true, category });
});

export const updateCategory = catchAsync(async (req, res) => {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!category) {
    return res.status(404).json({ success: false, message: 'Category not found' });
  }
  res.status(200).json({ success: true, category });
});

export const deleteCategory = catchAsync(async (req, res) => {
  const auctionCount = await Auction.countDocuments({ category: req.params.id });
  if (auctionCount > 0) {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete category with existing auctions',
    });
  }
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) {
    return res.status(404).json({ success: false, message: 'Category not found' });
  }
  res.status(200).json({ success: true, message: 'Category deleted' });
});

export const getAllReviewsAdmin = catchAsync(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const [reviews, total] = await Promise.all([
    Review.find()
      .populate('reviewer', 'name')
      .populate('reviewee', 'name')
      .populate('auction', 'title')
      .sort('-createdAt')
      .skip(skip)
      .limit(limit),
    Review.countDocuments(),
  ]);
  res.status(200).json(paginateResponse(reviews, total, page, limit));
});

export const deleteReview = catchAsync(async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) {
    return res.status(404).json({ success: false, message: 'Review not found' });
  }
  res.status(200).json({ success: true, message: 'Review deleted' });
});

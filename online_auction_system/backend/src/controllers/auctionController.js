import { body } from 'express-validator';
import Auction from '../models/Auction.js';
import Bid from '../models/Bid.js';
import Wishlist from '../models/Wishlist.js';
import { catchAsync, AppError } from '../utils/AppError.js';
import {
  getPagination,
  paginateResponse,
  buildSort,
  buildAuctionFilter,
} from '../utils/pagination.js';
import { uploadMultipleImages, deleteMultipleImages } from '../services/uploadService.js';
import { finalizeAuction } from '../services/auctionService.js';

export const auctionValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('category').notEmpty().withMessage('Category is required'),
  body('startingPrice').isFloat({ min: 0 }).withMessage('Valid starting price is required'),
  body('startTime').isISO8601().withMessage('Valid start time is required'),
  body('endTime').isISO8601().withMessage('Valid end time is required'),
];

export const getAuctions = catchAsync(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = buildAuctionFilter(req.query);
  const sort = buildSort(req.query.sort);

  const [auctions, total] = await Promise.all([
    Auction.find(filter)
      .populate('seller', 'name avatar')
      .populate('category', 'name slug')
      .populate('winner', 'name')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Auction.countDocuments(filter),
  ]);

  res.status(200).json(paginateResponse(auctions, total, page, limit));
});

export const getAuction = catchAsync(async (req, res) => {
  const auction = await Auction.findById(req.params.id)
    .populate('seller', 'name email avatar phone')
    .populate('category', 'name slug')
    .populate('winner', 'name email');

  if (!auction) {
    return res.status(404).json({ success: false, message: 'Auction not found' });
  }

  auction.views += 1;
  await auction.save({ validateBeforeSave: false });

  const recentBids = await Bid.find({ auction: auction._id })
    .populate('bidder', 'name avatar')
    .sort('-amount')
    .limit(20);

  let isInWishlist = false;
  if (req.user) {
    const wishlistItem = await Wishlist.findOne({
      user: req.user._id,
      auction: auction._id,
    });
    isInWishlist = !!wishlistItem;
  }

  res.status(200).json({
    success: true,
    auction,
    recentBids,
    isInWishlist,
    timeRemaining: auction.getTimeRemaining(),
  });
});

export const createAuction = catchAsync(async (req, res) => {
  const images = await uploadMultipleImages(req.files);

  const startTime = new Date(req.body.startTime);
  const endTime = new Date(req.body.endTime);

  if (endTime <= startTime) {
    throw new AppError('End time must be after start time', 400);
  }

  const now = new Date();
  let status = 'draft';
  if (req.body.status === 'scheduled' || req.body.publish === 'true') {
    status = startTime <= now && endTime > now ? 'active' : 'scheduled';
  }

  const auction = await Auction.create({
    ...req.body,
    seller: req.user._id,
    images,
    startTime,
    endTime,
    status,
    currentPrice: parseFloat(req.body.startingPrice),
    reservePrice: req.body.reservePrice ? parseFloat(req.body.reservePrice) : undefined,
    bidIncrement: req.body.bidIncrement ? parseFloat(req.body.bidIncrement) : 1,
  });

  const populated = await Auction.findById(auction._id)
    .populate('category', 'name')
    .populate('seller', 'name');

  res.status(201).json({ success: true, auction: populated });
});

export const updateAuction = catchAsync(async (req, res) => {
  let auction = await Auction.findById(req.params.id);
  if (!auction) {
    return res.status(404).json({ success: false, message: 'Auction not found' });
  }

  if (auction.seller.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }

  if (['ended', 'sold'].includes(auction.status)) {
    return res.status(400).json({ success: false, message: 'Cannot edit ended auction' });
  }

  if (req.files?.length > 0) {
    const newImages = await uploadMultipleImages(req.files);
    auction.images = [...auction.images, ...newImages];
  }

  if (req.body.removeImages) {
    const toRemove = JSON.parse(req.body.removeImages);
    const removedImages = auction.images.filter((img) => toRemove.includes(img.publicId));
    await deleteMultipleImages(removedImages);
    auction.images = auction.images.filter((img) => !toRemove.includes(img.publicId));
  }

  const allowedFields = [
    'title', 'description', 'category', 'startingPrice', 'reservePrice',
    'bidIncrement', 'startTime', 'endTime', 'condition', 'location', 'status',
  ];
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      auction[field] = req.body[field];
    }
  });

  if (req.body.startTime) auction.startTime = new Date(req.body.startTime);
  if (req.body.endTime) auction.endTime = new Date(req.body.endTime);

  await auction.save();

  const populated = await Auction.findById(auction._id)
    .populate('category', 'name')
    .populate('seller', 'name');

  res.status(200).json({ success: true, auction: populated });
});

export const deleteAuction = catchAsync(async (req, res) => {
  const auction = await Auction.findById(req.params.id);
  if (!auction) {
    return res.status(404).json({ success: false, message: 'Auction not found' });
  }

  if (auction.seller.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }

  if (auction.totalBids > 0 && auction.status === 'active') {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete active auction with bids',
    });
  }

  await deleteMultipleImages(auction.images);
  await Auction.findByIdAndDelete(req.params.id);
  await Bid.deleteMany({ auction: req.params.id });

  res.status(200).json({ success: true, message: 'Auction deleted' });
});

export const getSellerAuctions = catchAsync(async (req, res) => {
  req.query.seller = req.user._id;
  return getAuctions(req, res);
});

export const getSellerStats = catchAsync(async (req, res) => {
  const sellerId = req.user._id;

  const [totalAuctions, activeAuctions, soldAuctions, totalRevenue, totalBids] =
    await Promise.all([
      Auction.countDocuments({ seller: sellerId }),
      Auction.countDocuments({ seller: sellerId, status: 'active' }),
      Auction.countDocuments({ seller: sellerId, status: 'sold' }),
      Auction.aggregate([
        { $match: { seller: sellerId, status: 'sold' } },
        { $group: { _id: null, total: { $sum: '$currentPrice' } } },
      ]),
      Bid.countDocuments({ auction: { $in: await Auction.find({ seller: sellerId }).distinct('_id') } }),
    ]);

  res.status(200).json({
    success: true,
    data: {
      totalAuctions,
      activeAuctions,
      soldAuctions,
      totalRevenue: totalRevenue[0]?.total || 0,
      totalBids,
    },
  });
});

export const getAuctionBids = catchAsync(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { auction: req.params.id };

  const [bids, total] = await Promise.all([
    Bid.find(filter)
      .populate('bidder', 'name avatar')
      .sort('-amount')
      .skip(skip)
      .limit(limit),
    Bid.countDocuments(filter),
  ]);

  res.status(200).json(paginateResponse(bids, total, page, limit));
});

export const getMyBids = catchAsync(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const [bids, total] = await Promise.all([
    Bid.find({ bidder: req.user._id })
      .populate({
        path: 'auction',
        populate: { path: 'category', select: 'name' },
      })
      .sort('-createdAt')
      .skip(skip)
      .limit(limit),
    Bid.countDocuments({ bidder: req.user._id }),
  ]);

  res.status(200).json(paginateResponse(bids, total, page, limit));
});

export const endAuctionEarly = catchAsync(async (req, res) => {
  const auction = await Auction.findById(req.params.id);
  if (!auction) {
    return res.status(404).json({ success: false, message: 'Auction not found' });
  }

  if (auction.seller.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }

  const finalized = await finalizeAuction(auction._id);
  res.status(200).json({ success: true, auction: finalized });
});

export const getFeaturedAuctions = catchAsync(async (req, res) => {
  const auctions = await Auction.find({ isFeatured: true, status: 'active' })
    .populate('seller', 'name')
    .populate('category', 'name')
    .sort('-createdAt')
    .limit(8);

  res.status(200).json({ success: true, data: auctions });
});

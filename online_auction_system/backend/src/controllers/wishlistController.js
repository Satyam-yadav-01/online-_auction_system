import Wishlist from '../models/Wishlist.js';
import Auction from '../models/Auction.js';
import { catchAsync } from '../utils/AppError.js';
import { getPagination, paginateResponse } from '../utils/pagination.js';

export const getWishlist = catchAsync(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const [items, total] = await Promise.all([
    Wishlist.find({ user: req.user._id })
      .populate({
        path: 'auction',
        populate: [
          { path: 'category', select: 'name' },
          { path: 'seller', select: 'name' },
        ],
      })
      .sort('-createdAt')
      .skip(skip)
      .limit(limit),
    Wishlist.countDocuments({ user: req.user._id }),
  ]);

  res.status(200).json(paginateResponse(items, total, page, limit));
});

export const addToWishlist = catchAsync(async (req, res) => {
  const auction = await Auction.findById(req.params.auctionId);
  if (!auction) {
    return res.status(404).json({ success: false, message: 'Auction not found' });
  }

  const existing = await Wishlist.findOne({
    user: req.user._id,
    auction: req.params.auctionId,
  });

  if (existing) {
    return res.status(400).json({ success: false, message: 'Already in wishlist' });
  }

  const item = await Wishlist.create({
    user: req.user._id,
    auction: req.params.auctionId,
  });

  res.status(201).json({ success: true, item });
});

export const removeFromWishlist = catchAsync(async (req, res) => {
  const item = await Wishlist.findOneAndDelete({
    user: req.user._id,
    auction: req.params.auctionId,
  });

  if (!item) {
    return res.status(404).json({ success: false, message: 'Not in wishlist' });
  }

  res.status(200).json({ success: true, message: 'Removed from wishlist' });
});

export const toggleWishlist = catchAsync(async (req, res) => {
  const existing = await Wishlist.findOne({
    user: req.user._id,
    auction: req.params.auctionId,
  });

  if (existing) {
    await existing.deleteOne();
    return res.status(200).json({ success: true, inWishlist: false });
  }

  await Wishlist.create({
    user: req.user._id,
    auction: req.params.auctionId,
  });

  res.status(200).json({ success: true, inWishlist: true });
});

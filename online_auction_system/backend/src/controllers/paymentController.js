import Payment from '../models/Payment.js';
import { catchAsync } from '../utils/AppError.js';
import { getPagination, paginateResponse } from '../utils/pagination.js';
import {
  createPaymentSession,
  verifyRazorpayPayment,
  confirmStripePayment,
  handleStripeWebhook,
} from '../services/paymentService.js';
import stripe from '../config/stripe.js';

export const createCheckout = catchAsync(async (req, res) => {
  const result = await createPaymentSession(req.user, req.params.auctionId);
  res.status(200).json({ success: true, ...result });
});

export const verifyRazorpay = catchAsync(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const payment = await verifyRazorpayPayment(
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    req.user._id
  );
  res.status(200).json({ success: true, payment });
});

export const confirmStripe = catchAsync(async (req, res) => {
  const { sessionId } = req.body;
  const payment = await confirmStripePayment(sessionId, req.user._id);
  res.status(200).json({ success: true, payment });
});

export const stripeWebhook = catchAsync(async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    return res.status(400).json({ success: false, message: `Webhook Error: ${err.message}` });
  }

  await handleStripeWebhook(event);
  res.status(200).json({ received: true });
});

export const getMyOrders = catchAsync(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const [payments, total] = await Promise.all([
    Payment.find({ user: req.user._id })
      .populate({
        path: 'auction',
        populate: { path: 'seller', select: 'name email' },
      })
      .sort('-createdAt')
      .skip(skip)
      .limit(limit),
    Payment.countDocuments({ user: req.user._id }),
  ]);

  res.status(200).json(paginateResponse(payments, total, page, limit));
});

export const getPayment = catchAsync(async (req, res) => {
  const payment = await Payment.findById(req.params.id)
    .populate('auction')
    .populate('user', 'name email');

  if (!payment) {
    return res.status(404).json({ success: false, message: 'Payment not found' });
  }

  if (payment.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }

  res.status(200).json({ success: true, payment });
});

export const getWonAuctions = catchAsync(async (req, res) => {
  const Auction = (await import('../models/Auction.js')).default;
  const { page, limit, skip } = getPagination(req.query);

  const [auctions, total] = await Promise.all([
    Auction.find({ winner: req.user._id, status: 'sold' })
      .populate('seller', 'name email')
      .populate('category', 'name')
      .sort('-updatedAt')
      .skip(skip)
      .limit(limit),
    Auction.countDocuments({ winner: req.user._id, status: 'sold' }),
  ]);

  const payments = await Payment.find({
    user: req.user._id,
    auction: { $in: auctions.map((a) => a._id) },
  });

  const paymentMap = {};
  payments.forEach((p) => {
    paymentMap[p.auction.toString()] = p;
  });

  const data = auctions.map((auction) => ({
    auction,
    payment: paymentMap[auction._id.toString()] || null,
  }));

  res.status(200).json(paginateResponse(data, total, page, limit));
});

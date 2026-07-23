import stripe from '../config/stripe.js';
import razorpay from '../config/razorpay.js';
import Payment from '../models/Payment.js';
import Auction from '../models/Auction.js';
import { AppError } from '../utils/AppError.js';
import { notifyPaymentSuccess } from './notificationService.js';

const getProvider = () => process.env.PAYMENT_PROVIDER || 'stripe';

export const createPaymentSession = async (user, auctionId) => {
  const auction = await Auction.findById(auctionId).populate('winner', 'name email');
  if (!auction) throw new AppError('Auction not found', 404);
  if (auction.status !== 'sold') throw new AppError('Auction is not available for payment', 400);
  if (!auction.winner || auction.winner._id.toString() !== user._id.toString()) {
    throw new AppError('You are not the winner of this auction', 403);
  }

  const existingPayment = await Payment.findOne({
    user: user._id,
    auction: auctionId,
    status: 'completed',
  });
  if (existingPayment) throw new AppError('Payment already completed', 400);

  let payment = await Payment.findOne({
    user: user._id,
    auction: auctionId,
    status: 'pending',
  });

  if (!payment) {
    payment = await Payment.create({
      user: user._id,
      auction: auctionId,
      amount: auction.currentPrice,
      currency: 'USD',
      provider: getProvider(),
      status: 'pending',
    });
  }

  const provider = getProvider();

  if (provider === 'stripe') {
    if (!stripe) throw new AppError('Stripe is not configured', 500);

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      customer_email: user.email,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: auction.title,
              description: `Auction payment for ${auction.title}`,
              images: auction.images?.[0]?.url ? [auction.images[0].url] : [],
            },
            unit_amount: Math.round(auction.currentPrice * 100),
          },
          quantity: 1,
        },
      ],
      metadata: {
        paymentId: payment._id.toString(),
        auctionId: auctionId.toString(),
        userId: user._id.toString(),
      },
      success_url: `${process.env.CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.CLIENT_URL}/payment/cancel?auction=${auctionId}`,
    });

    payment.stripeSessionId = session.id;
    payment.providerOrderId = session.id;
    await payment.save();

    return { provider: 'stripe', sessionId: session.id, url: session.url, payment };
  }

  if (provider === 'razorpay') {
    if (!razorpay) throw new AppError('Razorpay is not configured', 500);

    const order = await razorpay.orders.create({
      amount: Math.round(auction.currentPrice * 100),
      currency: 'INR',
      receipt: `auction_${auctionId}_${Date.now()}`,
      notes: {
        paymentId: payment._id.toString(),
        auctionId: auctionId.toString(),
        userId: user._id.toString(),
      },
    });

    payment.razorpayOrderId = order.id;
    payment.providerOrderId = order.id;
    payment.currency = 'INR';
    await payment.save();

    return {
      provider: 'razorpay',
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      payment,
    };
  }

  throw new AppError('Invalid payment provider', 500);
};

export const verifyRazorpayPayment = async (orderId, paymentId, signature, userId) => {
  const crypto = await import('crypto');
  const body = orderId + '|' + paymentId;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');

  if (expectedSignature !== signature) {
    throw new AppError('Invalid payment signature', 400);
  }

  const payment = await Payment.findOne({ razorpayOrderId: orderId, user: userId });
  if (!payment) throw new AppError('Payment not found', 404);

  payment.status = 'completed';
  payment.razorpayPaymentId = paymentId;
  payment.razorpaySignature = signature;
  payment.providerPaymentId = paymentId;
  await payment.save();

  const auction = await Auction.findById(payment.auction);
  await notifyPaymentSuccess(userId, auction, payment.amount);

  return payment;
};

export const handleStripeWebhook = async (event) => {
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const payment = await Payment.findById(session.metadata.paymentId);
    if (payment && payment.status !== 'completed') {
      payment.status = 'completed';
      payment.providerPaymentId = session.payment_intent;
      payment.receiptUrl = session.url;
      await payment.save();

      const auction = await Auction.findById(payment.auction);
      await notifyPaymentSuccess(payment.user, auction, payment.amount);
    }
  }
};

export const confirmStripePayment = async (sessionId, userId) => {
  if (!stripe) throw new AppError('Stripe is not configured', 500);

  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.payment_status !== 'paid') {
    throw new AppError('Payment not completed', 400);
  }

  const payment = await Payment.findOne({ stripeSessionId: sessionId, user: userId });
  if (!payment) throw new AppError('Payment not found', 404);

  if (payment.status !== 'completed') {
    payment.status = 'completed';
    payment.providerPaymentId = session.payment_intent;
    await payment.save();

    const auction = await Auction.findById(payment.auction);
    await notifyPaymentSuccess(userId, auction, payment.amount);
  }

  return payment;
};

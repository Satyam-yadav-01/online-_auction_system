import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { auctionAPI, bidAPI, wishlistAPI, paymentAPI, reviewAPI } from '../../services/api';
import BidPanel from '../../components/auction/BidPanel';
import CountdownTimer from '../../components/auction/CountdownTimer';
import StarRating from '../../components/ui/StarRating';
import { PageLoader } from '../../components/ui/Spinner';
import { formatCurrency, formatDate, getAuctionStatusColor, getAuctionStatusLabel, loadRazorpayScript } from '../../utils/helpers';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const AuctionDetail = () => {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const [auction, setAuction] = useState(null);
  const [recentBids, setRecentBids] = useState([]);
  const [userBid, setUserBid] = useState(null);
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '', type: 'buyer-to-seller' });

  const fetchAuction = useCallback(async () => {
    try {
      const { data } = await auctionAPI.getById(id);
      setAuction(data.auction);
      setRecentBids(data.recentBids);
      setIsInWishlist(data.isInWishlist);
    } catch {
      toast.error('Auction not found');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchAuction();
    reviewAPI.getAuctionReviews(id).then(({ data }) => setReviews(data.data)).catch(() => {});
    if (isAuthenticated) {
      bidAPI.getMyBid(id).then(({ data }) => setUserBid(data.bid)).catch(() => {});
    }
  }, [id, isAuthenticated, fetchAuction]);

  useEffect(() => {
    const handleBid = (e) => {
      if (e.detail.auction?._id === id) {
        setAuction((prev) => prev ? { ...prev, ...e.detail.auction } : prev);
        if (e.detail.bid) setRecentBids((prev) => [e.detail.bid, ...prev.filter((b) => b._id !== e.detail.bid._id)].slice(0, 20));
      }
    };
    const handleEnded = (e) => {
      if (e.detail.auction?._id === id) fetchAuction();
    };
    window.addEventListener('auction:bid', handleBid);
    window.addEventListener('auction:ended', handleEnded);
    return () => {
      window.removeEventListener('auction:bid', handleBid);
      window.removeEventListener('auction:ended', handleEnded);
    };
  }, [id, fetchAuction]);

  const handleBidPlaced = (data) => {
    setAuction((prev) => prev ? { ...prev, currentPrice: data.auction.currentPrice, totalBids: data.auction.totalBids } : prev);
    if (data.bid) {
      setUserBid(data.bid);
      setRecentBids((prev) => [data.bid, ...prev].slice(0, 20));
    }
  };

  const toggleWishlist = async () => {
    if (!isAuthenticated) return toast.error('Please login first');
    try {
      const { data } = await wishlistAPI.toggle(id);
      setIsInWishlist(data.inWishlist);
      toast.success(data.inWishlist ? 'Added to wishlist' : 'Removed');
    } catch (err) {
      toast.error(err.response?.data?.message);
    }
  };

  const handlePayment = async () => {
    try {
      const { data } = await paymentAPI.checkout(id);
      if (data.provider === 'stripe' && data.url) {
        window.location.href = data.url;
      } else if (data.provider === 'razorpay') {
        const loaded = await loadRazorpayScript();
        if (!loaded) return toast.error('Failed to load Razorpay');
        const options = {
          key: data.keyId,
          amount: data.amount,
          currency: data.currency,
          order_id: data.orderId,
          name: 'AuctionHub',
          description: auction.title,
          handler: async (response) => {
            await paymentAPI.verifyRazorpay({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            toast.success('Payment successful!');
            fetchAuction();
          },
        };
        new window.Razorpay(options).open();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed');
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await reviewAPI.create(id, reviewForm);
      toast.success('Review submitted!');
      const { data } = await reviewAPI.getAuctionReviews(id);
      setReviews(data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    }
  };

  if (loading) return <PageLoader />;
  if (!auction) return <div className="text-center py-16">Auction not found</div>;

  const images = auction.images?.length ? auction.images : [{ url: 'https://via.placeholder.com/600x400?text=No+Image' }];
  const isWinner = user && auction.winner?._id === user._id;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <div className="aspect-[4/3] rounded-xl overflow-hidden mb-4">
            <img src={images[selectedImage].url} alt={auction.title} className="w-full h-full object-cover" />
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {images.map((img, i) => (
                <button key={i} onClick={() => setSelectedImage(i)} className={`w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 border-2 ${selectedImage === i ? 'border-primary-600' : 'border-transparent'}`}>
                  <img src={img.url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex items-start justify-between mb-4">
            <div>
              <span className={`badge ${getAuctionStatusColor(auction.status)}`}>{getAuctionStatusLabel(auction.status)}</span>
              <h1 className="text-3xl font-bold mt-2">{auction.title}</h1>
              {auction.category && <p className="text-gray-500 mt-1">{auction.category.name}</p>}
            </div>
            {isAuthenticated && (
              <button onClick={toggleWishlist} className="btn-secondary text-sm">
                {isInWishlist ? '♥ Saved' : '♡ Save'}
              </button>
            )}
          </div>

          {auction.status === 'active' && (
            <div className="mb-4">
              <p className="text-sm text-gray-500">Time Remaining</p>
              <CountdownTimer endTime={auction.endTime} size="lg" onExpire={fetchAuction} />
            </div>
          )}

          {user && auction.seller?._id !== user._id && auction.status === 'active' && (
            <BidPanel auction={auction} userBid={userBid} onBidPlaced={handleBidPlaced} />
          )}

          {isWinner && auction.status === 'sold' && (
            <div className="card p-6 mt-4 bg-green-50 border-green-200">
              <h3 className="font-bold text-green-800 mb-2">🎉 You won this auction!</h3>
              <p className="text-green-700 mb-4">Complete your payment to finalize the purchase.</p>
              <button onClick={handlePayment} className="btn-primary">Pay Now - {formatCurrency(auction.currentPrice)}</button>
            </div>
          )}

          <div className="card p-4 mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Starting Price</span><span>{formatCurrency(auction.startingPrice)}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Total Bids</span><span>{auction.totalBids}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Condition</span><span className="capitalize">{auction.condition}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Ends</span><span>{formatDate(auction.endTime)}</span></div>
            {auction.seller && (
              <div className="flex justify-between">
                <span className="text-gray-500">Seller</span>
                <span>{auction.seller.name}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <h2 className="text-xl font-bold mb-4">Description</h2>
          <p className="text-gray-700 whitespace-pre-wrap">{auction.description}</p>
        </div>
        <div>
          <h2 className="text-xl font-bold mb-4">Bid History</h2>
          <div className="card divide-y max-h-96 overflow-y-auto">
            {recentBids.length === 0 ? (
              <p className="p-4 text-gray-500 text-sm">No bids yet</p>
            ) : (
              recentBids.map((bid) => (
                <div key={bid._id} className="p-3 flex justify-between items-center">
                  <div>
                    <p className="font-medium text-sm">{bid.bidder?.name}</p>
                    <p className="text-xs text-gray-500">{formatDate(bid.createdAt)}</p>
                  </div>
                  <span className="font-bold text-primary-600">{formatCurrency(bid.amount)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {reviews.length > 0 && (
        <div className="mt-12">
          <h2 className="text-xl font-bold mb-4">Reviews</h2>
          <div className="space-y-4">
            {reviews.map((r) => (
              <div key={r._id} className="card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <StarRating rating={r.rating} />
                  <span className="font-medium text-sm">{r.reviewer?.name}</span>
                </div>
                {r.comment && <p className="text-gray-600 text-sm">{r.comment}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {isWinner && auction.status === 'sold' && (
        <div className="mt-8 card p-6">
          <h3 className="font-bold mb-4">Leave a Review</h3>
          <form onSubmit={submitReview} className="space-y-4">
            <StarRating rating={reviewForm.rating} interactive onChange={(r) => setReviewForm({ ...reviewForm, rating: r })} />
            <textarea value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} className="input" rows={3} placeholder="Share your experience..." />
            <button type="submit" className="btn-primary">Submit Review</button>
          </form>
        </div>
      )}
    </div>
  );
};

export default AuctionDetail;

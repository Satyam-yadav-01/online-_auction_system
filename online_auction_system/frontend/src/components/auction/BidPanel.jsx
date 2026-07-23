import { useState, useEffect } from 'react';
import { bidAPI } from '../../services/api';
import { placeBidSocket, joinAuction } from '../../services/socket';
import { formatCurrency } from '../../utils/helpers';
import toast from 'react-hot-toast';

const BidPanel = ({ auction, userBid, onBidPlaced }) => {
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const minBid = auction.currentPrice + (auction.bidIncrement || 1);

  useEffect(() => {
    setAmount(minBid.toString());
  }, [minBid]);

  useEffect(() => {
    joinAuction(auction._id);
    const socket = placeBidSocket(auction._id, 0);

    const handleBidSuccess = (data) => {
      if (data.auction?._id === auction._id) {
        onBidPlaced?.(data);
      }
    };

    const handleBidError = (data) => {
      toast.error(data.message);
      setLoading(false);
    };

    socket.on('bidSuccess', handleBidSuccess);
    socket.on('bidError', handleBidError);

    return () => {
      socket.off('bidSuccess', handleBidSuccess);
      socket.off('bidError', handleBidError);
    };
  }, [auction._id, onBidPlaced]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const bidAmount = parseFloat(amount);
    if (bidAmount < minBid) {
      toast.error(`Minimum bid is ${formatCurrency(minBid)}`);
      return;
    }

    setLoading(true);
    try {
      const { data } = await bidAPI.place(auction._id, bidAmount);
      onBidPlaced?.(data);
      toast.success('Bid placed successfully!');
      setAmount((bidAmount + (auction.bidIncrement || 1)).toString());
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place bid');
    } finally {
      setLoading(false);
    }
  };

  const quickBid = (increment) => {
    setAmount((auction.currentPrice + increment).toString());
  };

  if (auction.status !== 'active') {
    return (
      <div className="card p-6 text-center">
        <p className="text-gray-600">This auction is not active for bidding.</p>
        {auction.winner && (
          <p className="mt-2 font-semibold text-primary-600">
            Winner: {auction.winner.name}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="card p-6">
      <div className="mb-4">
        <p className="text-sm text-gray-500">Current Price</p>
        <p className="text-3xl font-bold text-primary-600">
          {formatCurrency(auction.currentPrice)}
        </p>
        <p className="text-sm text-gray-500 mt-1">
          Minimum bid: {formatCurrency(minBid)}
        </p>
        {userBid && (
          <p className="text-sm text-green-600 mt-1">
            Your highest bid: {formatCurrency(userBid.amount)}
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Your Bid ($)</label>
          <input
            type="number"
            step="0.01"
            min={minBid}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="input"
            required
          />
        </div>
        <div className="flex gap-2">
          {[1, 5, 10, 25].map((inc) => (
            <button
              key={inc}
              type="button"
              onClick={() => quickBid(inc)}
              className="btn-secondary text-xs flex-1 py-1"
            >
              +${inc}
            </button>
          ))}
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? 'Placing Bid...' : 'Place Bid'}
        </button>
      </form>
    </div>
  );
};

export default BidPanel;

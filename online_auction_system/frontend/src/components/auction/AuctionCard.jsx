import { Link } from 'react-router-dom';
import { FiHeart } from 'react-icons/fi';
import { FaHeart } from 'react-icons/fa';
import CountdownTimer from './CountdownTimer';
import { formatCurrency, getAuctionStatusColor, getAuctionStatusLabel } from '../../utils/helpers';

const AuctionCard = ({ auction, isInWishlist, onToggleWishlist, showWishlist = true }) => {
  const imageUrl = auction.images?.[0]?.url || 'https://via.placeholder.com/400x300?text=No+Image';

  return (
    <div className="card group hover:shadow-lg transition-shadow duration-300">
      <div className="relative aspect-[4/3] overflow-hidden">
        <Link to={`/auctions/${auction._id}`}>
          <img
            src={imageUrl}
            alt={auction.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </Link>
        <span className={`badge absolute top-3 left-3 ${getAuctionStatusColor(auction.status)}`}>
          {getAuctionStatusLabel(auction.status)}
        </span>
        {showWishlist && onToggleWishlist && (
          <button
            onClick={(e) => {
              e.preventDefault();
              onToggleWishlist(auction._id);
            }}
            className="absolute top-3 right-3 p-2 bg-white/90 rounded-full hover:bg-white transition-colors"
          >
            {isInWishlist ? (
              <FaHeart className="text-red-500" size={18} />
            ) : (
              <FiHeart className="text-gray-600" size={18} />
            )}
          </button>
        )}
      </div>
      <div className="p-4">
        <Link to={`/auctions/${auction._id}`}>
          <h3 className="font-semibold text-gray-900 hover:text-primary-600 line-clamp-1 mb-1">
            {auction.title}
          </h3>
        </Link>
        {auction.category && (
          <p className="text-xs text-gray-500 mb-2">{auction.category.name}</p>
        )}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500">Current Bid</p>
            <p className="text-lg font-bold text-primary-600">
              {formatCurrency(auction.currentPrice)}
            </p>
          </div>
          {auction.status === 'active' && (
            <CountdownTimer endTime={auction.endTime} size="sm" />
          )}
        </div>
        <div className="flex items-center justify-between mt-3 text-xs text-gray-500">
          <span>{auction.totalBids || 0} bids</span>
          {auction.seller && <span>by {auction.seller.name}</span>}
        </div>
      </div>
    </div>
  );
};

export default AuctionCard;

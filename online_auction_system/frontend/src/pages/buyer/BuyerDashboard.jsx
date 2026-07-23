import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { auctionAPI, paymentAPI } from '../../services/api';
import { formatCurrency } from '../../utils/helpers';
import { PageLoader } from '../../components/ui/Spinner';

const BuyerDashboard = () => {
  const [bids, setBids] = useState([]);
  const [wonAuctions, setWonAuctions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      auctionAPI.getMyBids({ limit: 5 }),
      paymentAPI.getWonAuctions({ limit: 5 }),
    ]).then(([bidsRes, wonRes]) => {
      setBids(bidsRes.data.data);
      setWonAuctions(wonRes.data.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-6">
          <p className="text-sm text-gray-500">Active Bids</p>
          <p className="text-2xl font-bold">{bids.filter((b) => b.auction?.status === 'active').length}</p>
        </div>
        <div className="card p-6">
          <p className="text-sm text-gray-500">Won Auctions</p>
          <p className="text-2xl font-bold">{wonAuctions.length}</p>
        </div>
        <Link to="/buyer/wishlist" className="card p-6 hover:shadow-md transition-shadow">
          <p className="text-sm text-gray-500">Wishlist</p>
          <p className="text-primary-600 font-medium mt-2">View Saved Items →</p>
        </Link>
      </div>

      <div className="card p-6">
        <div className="flex justify-between mb-4">
          <h3 className="font-bold">Recent Bids</h3>
          <Link to="/buyer/bids" className="text-primary-600 text-sm">View All</Link>
        </div>
        {bids.length === 0 ? (
          <p className="text-gray-500 text-sm">No bids yet. <Link to="/auctions" className="text-primary-600">Browse auctions</Link></p>
        ) : (
          <div className="space-y-3">
            {bids.map((b) => (
              <div key={b._id} className="flex justify-between border-b pb-2">
                <Link to={`/auctions/${b.auction?._id}`} className="font-medium hover:text-primary-600">{b.auction?.title}</Link>
                <div className="text-right">
                  <p className="font-bold">{formatCurrency(b.amount)}</p>
                  <span className="badge bg-gray-100 text-xs">{b.auction?.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {wonAuctions.length > 0 && (
        <div className="card p-6">
          <h3 className="font-bold mb-4">Won Auctions - Pending Payment</h3>
          <div className="space-y-3">
            {wonAuctions.filter((w) => !w.payment || w.payment.status !== 'completed').map(({ auction, payment }) => (
              <div key={auction._id} className="flex justify-between items-center border-b pb-2">
                <span className="font-medium">{auction.title}</span>
                <Link to={`/auctions/${auction._id}`} className="btn-primary text-sm py-1">
                  Pay {formatCurrency(auction.currentPrice)}
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default BuyerDashboard;

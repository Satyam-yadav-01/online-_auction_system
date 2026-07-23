import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { auctionAPI } from '../../services/api';
import { formatCurrency } from '../../utils/helpers';
import { PageLoader } from '../../components/ui/Spinner';

const SellerDashboard = () => {
  const [stats, setStats] = useState(null);
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      auctionAPI.getSellerStats(),
      auctionAPI.getSellerAuctions({ limit: 5 }),
    ]).then(([statsRes, auctionsRes]) => {
      setStats(statsRes.data.data);
      setAuctions(auctionsRes.data.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div />
        <Link to="/seller/auctions/new" className="btn-primary">Create Auction</Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Auctions', value: stats.totalAuctions },
          { label: 'Active', value: stats.activeAuctions },
          { label: 'Sold', value: stats.soldAuctions },
          { label: 'Revenue', value: formatCurrency(stats.totalRevenue) },
        ].map((s) => (
          <div key={s.label} className="card p-6">
            <p className="text-sm text-gray-500">{s.label}</p>
            <p className="text-2xl font-bold">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="card p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold">Recent Auctions</h3>
          <Link to="/seller/auctions" className="text-primary-600 text-sm hover:underline">View All</Link>
        </div>
        <div className="space-y-3">
          {auctions.map((a) => (
            <div key={a._id} className="flex justify-between items-center border-b pb-2">
              <div>
                <Link to={`/auctions/${a._id}`} className="font-medium hover:text-primary-600">{a.title}</Link>
                <p className="text-xs text-gray-500">{a.totalBids} bids</p>
              </div>
              <div className="text-right">
                <p className="font-bold">{formatCurrency(a.currentPrice)}</p>
                <span className="badge bg-gray-100 text-xs">{a.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SellerDashboard;

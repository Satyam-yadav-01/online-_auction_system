import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { auctionAPI } from '../../services/api';
import Pagination from '../../components/ui/Pagination';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { PageLoader } from '../../components/ui/Spinner';

const MyBids = () => {
  const [bids, setBids] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetch = async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await auctionAPI.getMyBids({ page });
      setBids(data.data);
      setPagination(data.pagination);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, []);

  if (loading) return <PageLoader />;

  return (
    <div>
      <h2 className="text-xl font-bold mb-6">My Bids</h2>
      {bids.length === 0 ? (
        <p className="text-gray-500">No bids placed yet.</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-4">Auction</th>
                <th className="text-left p-4">Your Bid</th>
                <th className="text-left p-4">Current Price</th>
                <th className="text-left p-4">Status</th>
                <th className="text-left p-4">Date</th>
              </tr>
            </thead>
            <tbody>
              {bids.map((b) => (
                <tr key={b._id} className="border-t">
                  <td className="p-4">
                    <Link to={`/auctions/${b.auction?._id}`} className="font-medium hover:text-primary-600">
                      {b.auction?.title}
                    </Link>
                  </td>
                  <td className="p-4 font-bold">{formatCurrency(b.amount)}</td>
                  <td className="p-4">{formatCurrency(b.auction?.currentPrice)}</td>
                  <td className="p-4">
                    <span className={`badge ${b.isWinning ? 'bg-green-100 text-green-800' : 'bg-gray-100'}`}>
                      {b.isWinning ? 'Winning' : 'Outbid'}
                    </span>
                  </td>
                  <td className="p-4 text-gray-500">{formatDate(b.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination pagination={pagination} onPageChange={fetch} />
        </div>
      )}
    </div>
  );
};

export default MyBids;

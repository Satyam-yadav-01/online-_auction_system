import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { auctionAPI } from '../../services/api';
import Pagination from '../../components/ui/Pagination';
import { formatCurrency, getAuctionStatusColor, getAuctionStatusLabel } from '../../utils/helpers';
import { PageLoader } from '../../components/ui/Spinner';
import toast from 'react-hot-toast';

const SellerAuctions = () => {
  const [auctions, setAuctions] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetch = async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await auctionAPI.getSellerAuctions({ page, limit: 10 });
      setAuctions(data.data);
      setPagination(data.pagination);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, []);

  const handleDelete = async (id) => {
    if (!confirm('Delete this auction?')) return;
    try {
      await auctionAPI.delete(id);
      toast.success('Auction deleted');
      fetch(pagination?.page);
    } catch (err) {
      toast.error(err.response?.data?.message);
    }
  };

  const handleEnd = async (id) => {
    if (!confirm('End this auction now?')) return;
    try {
      await auctionAPI.endEarly(id);
      toast.success('Auction ended');
      fetch(pagination?.page);
    } catch (err) {
      toast.error(err.response?.data?.message);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">My Auctions</h2>
        <Link to="/seller/auctions/new" className="btn-primary">+ New Auction</Link>
      </div>

      {loading ? <PageLoader /> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-4">Title</th>
                <th className="text-left p-4">Price</th>
                <th className="text-left p-4">Bids</th>
                <th className="text-left p-4">Status</th>
                <th className="text-left p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {auctions.map((a) => (
                <tr key={a._id} className="border-t">
                  <td className="p-4">
                    <Link to={`/auctions/${a._id}`} className="font-medium hover:text-primary-600">{a.title}</Link>
                  </td>
                  <td className="p-4">{formatCurrency(a.currentPrice)}</td>
                  <td className="p-4">{a.totalBids}</td>
                  <td className="p-4"><span className={`badge ${getAuctionStatusColor(a.status)}`}>{getAuctionStatusLabel(a.status)}</span></td>
                  <td className="p-4 space-x-2">
                    <Link to={`/seller/auctions/${a._id}/edit`} className="text-primary-600 text-xs">Edit</Link>
                    {a.status === 'active' && <button onClick={() => handleEnd(a._id)} className="text-orange-600 text-xs">End</button>}
                    <button onClick={() => handleDelete(a._id)} className="text-red-600 text-xs">Delete</button>
                  </td>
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

export default SellerAuctions;

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI } from '../../services/api';
import Pagination from '../../components/ui/Pagination';
import { formatCurrency } from '../../utils/helpers';
import { PageLoader } from '../../components/ui/Spinner';
import toast from 'react-hot-toast';

const AdminAuctions = () => {
  const [auctions, setAuctions] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');

  const fetch = async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getAuctions({ page, status });
      setAuctions(data.data);
      setPagination(data.pagination);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, [status]);

  const toggleFeatured = async (id, current) => {
    try {
      await adminAPI.updateAuction(id, { isFeatured: !current });
      toast.success('Updated');
      fetch(pagination?.page);
    } catch (err) {
      toast.error(err.response?.data?.message);
    }
  };

  return (
    <div>
      <select value={status} onChange={(e) => setStatus(e.target.value)} className="input w-40 mb-6">
        <option value="">All Status</option>
        {['draft', 'scheduled', 'active', 'ended', 'sold', 'cancelled'].map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>

      {loading ? <PageLoader /> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-4">Title</th>
                <th className="text-left p-4">Seller</th>
                <th className="text-left p-4">Price</th>
                <th className="text-left p-4">Status</th>
                <th className="text-left p-4">Featured</th>
                <th className="text-left p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {auctions.map((a) => (
                <tr key={a._id} className="border-t">
                  <td className="p-4 font-medium">{a.title}</td>
                  <td className="p-4">{a.seller?.name}</td>
                  <td className="p-4">{formatCurrency(a.currentPrice)}</td>
                  <td className="p-4"><span className="badge bg-gray-100">{a.status}</span></td>
                  <td className="p-4">
                    <button onClick={() => toggleFeatured(a._id, a.isFeatured)} className={`badge ${a.isFeatured ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100'}`}>
                      {a.isFeatured ? 'Yes' : 'No'}
                    </button>
                  </td>
                  <td className="p-4">
                    <Link to={`/auctions/${a._id}`} className="text-primary-600 hover:underline">View</Link>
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

export default AdminAuctions;

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { paymentAPI } from '../../services/api';
import Pagination from '../../components/ui/Pagination';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { PageLoader } from '../../components/ui/Spinner';

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetch = async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await paymentAPI.getOrders({ page });
      setOrders(data.data);
      setPagination(data.pagination);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, []);

  if (loading) return <PageLoader />;

  return (
    <div>
      <h2 className="text-xl font-bold mb-6">Order History</h2>
      {orders.length === 0 ? (
        <p className="text-gray-500">No orders yet.</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-4">Auction</th>
                <th className="text-left p-4">Amount</th>
                <th className="text-left p-4">Provider</th>
                <th className="text-left p-4">Status</th>
                <th className="text-left p-4">Date</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id} className="border-t">
                  <td className="p-4">
                    <Link to={`/auctions/${o.auction?._id}`} className="font-medium hover:text-primary-600">
                      {o.auction?.title}
                    </Link>
                  </td>
                  <td className="p-4 font-bold">{formatCurrency(o.amount)}</td>
                  <td className="p-4 capitalize">{o.provider}</td>
                  <td className="p-4">
                    <span className={`badge ${o.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                      {o.status}
                    </span>
                  </td>
                  <td className="p-4 text-gray-500">{formatDate(o.createdAt)}</td>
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

export default OrderHistory;

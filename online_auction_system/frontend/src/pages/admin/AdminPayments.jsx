import { useEffect, useState } from 'react';
import { adminAPI } from '../../services/api';
import Pagination from '../../components/ui/Pagination';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { PageLoader } from '../../components/ui/Spinner';

const AdminPayments = () => {
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetch = async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getPayments({ page });
      setPayments(data.data);
      setPagination(data.pagination);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, []);

  if (loading) return <PageLoader />;

  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th className="text-left p-4">User</th>
            <th className="text-left p-4">Auction</th>
            <th className="text-left p-4">Amount</th>
            <th className="text-left p-4">Provider</th>
            <th className="text-left p-4">Status</th>
            <th className="text-left p-4">Date</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((p) => (
            <tr key={p._id} className="border-t">
              <td className="p-4">{p.user?.name}</td>
              <td className="p-4">{p.auction?.title}</td>
              <td className="p-4 font-bold">{formatCurrency(p.amount)}</td>
              <td className="p-4 capitalize">{p.provider}</td>
              <td className="p-4"><span className={`badge ${p.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>{p.status}</span></td>
              <td className="p-4 text-gray-500">{formatDate(p.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pagination pagination={pagination} onPageChange={fetch} />
    </div>
  );
};

export default AdminPayments;

import { useEffect, useState } from 'react';
import { adminAPI } from '../../services/api';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { PageLoader } from '../../components/ui/Spinner';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.getDashboard()
      .then(({ data: res }) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  const stats = [
    { label: 'Total Users', value: data.stats.totalUsers, color: 'bg-blue-500' },
    { label: 'Active Auctions', value: data.stats.activeAuctions, color: 'bg-green-500' },
    { label: 'Total Revenue', value: formatCurrency(data.stats.totalRevenue), color: 'bg-purple-500' },
    { label: 'Total Bids', value: data.stats.totalBids, color: 'bg-orange-500' },
    { label: 'Sellers', value: data.stats.totalSellers, color: 'bg-indigo-500' },
    { label: 'Buyers', value: data.stats.totalBuyers, color: 'bg-pink-500' },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-6">
            <div className={`w-3 h-3 rounded-full ${s.color} mb-3`} />
            <p className="text-sm text-gray-500">{s.label}</p>
            <p className="text-2xl font-bold">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="card p-6">
          <h3 className="font-bold mb-4">Recent Auctions</h3>
          <div className="space-y-3">
            {data.recentAuctions.map((a) => (
              <div key={a._id} className="flex justify-between items-center text-sm border-b pb-2">
                <div>
                  <p className="font-medium">{a.title}</p>
                  <p className="text-gray-500">{a.seller?.name} · {a.category?.name}</p>
                </div>
                <span className="badge bg-gray-100">{a.status}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-6">
          <h3 className="font-bold mb-4">Recent Payments</h3>
          <div className="space-y-3">
            {data.recentPayments.map((p) => (
              <div key={p._id} className="flex justify-between items-center text-sm border-b pb-2">
                <div>
                  <p className="font-medium">{p.auction?.title}</p>
                  <p className="text-gray-500">{p.user?.name}</p>
                </div>
                <span className="font-bold text-green-600">{formatCurrency(p.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;

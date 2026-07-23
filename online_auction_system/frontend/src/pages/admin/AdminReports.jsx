import { useEffect, useState } from 'react';
import { adminAPI } from '../../services/api';
import { formatCurrency } from '../../utils/helpers';
import { PageLoader } from '../../components/ui/Spinner';

const AdminReports = () => {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.getReports()
      .then(({ data }) => setReports(data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-8">
      <div className="card p-6">
        <h3 className="font-bold mb-4">Revenue by Month</h3>
        <div className="space-y-2">
          {reports.revenueByMonth.map((r) => (
            <div key={r._id} className="flex justify-between items-center">
              <span>{r._id}</span>
              <span className="font-bold">{formatCurrency(r.revenue)} ({r.count} payments)</span>
            </div>
          ))}
          {reports.revenueByMonth.length === 0 && <p className="text-gray-500">No data yet</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="card p-6">
          <h3 className="font-bold mb-4">Auctions by Status</h3>
          {reports.auctionsByStatus.map((s) => (
            <div key={s._id} className="flex justify-between py-2 border-b">
              <span className="capitalize">{s._id}</span>
              <span className="font-bold">{s.count}</span>
            </div>
          ))}
        </div>
        <div className="card p-6">
          <h3 className="font-bold mb-4">Top Categories</h3>
          {reports.topCategories.map((c) => (
            <div key={c.name} className="flex justify-between py-2 border-b">
              <span>{c.name}</span>
              <span className="font-bold">{c.count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-6">
        <h3 className="font-bold mb-4">Top Sellers</h3>
        <table className="w-full text-sm">
          <thead><tr><th className="text-left p-2">Seller</th><th className="text-right p-2">Sales</th><th className="text-right p-2">Count</th></tr></thead>
          <tbody>
            {reports.topSellers.map((s) => (
              <tr key={s.email} className="border-t">
                <td className="p-2">{s.name}</td>
                <td className="p-2 text-right font-bold">{formatCurrency(s.totalSales)}</td>
                <td className="p-2 text-right">{s.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminReports;

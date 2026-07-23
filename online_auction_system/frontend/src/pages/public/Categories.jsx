import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { categoryAPI, auctionAPI } from '../../services/api';
import { PageLoader } from '../../components/ui/Spinner';

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data: catData } = await categoryAPI.getAll();
        setCategories(catData.data);
        const countMap = {};
        await Promise.all(
          catData.data.map(async (cat) => {
            const { data } = await auctionAPI.getAll({ category: cat._id, limit: 1 });
            countMap[cat._id] = data.pagination?.total || 0;
          })
        );
        setCounts(countMap);
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) return <PageLoader />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-8">Categories</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {categories.map((cat) => (
          <Link key={cat._id} to={`/auctions?category=${cat._id}`} className="card p-6 hover:shadow-lg transition-shadow group">
            <h3 className="font-bold text-lg group-hover:text-primary-600">{cat.name}</h3>
            {cat.description && <p className="text-gray-500 text-sm mt-2">{cat.description}</p>}
            <p className="text-primary-600 text-sm mt-4 font-medium">{counts[cat._id] || 0} auctions</p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default Categories;

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { wishlistAPI } from '../../services/api';
import AuctionCard from '../../components/auction/AuctionCard';
import Pagination from '../../components/ui/Pagination';
import { PageLoader } from '../../components/ui/Spinner';
import toast from 'react-hot-toast';

const Wishlist = () => {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetch = async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await wishlistAPI.getAll({ page });
      setItems(data.data);
      setPagination(data.pagination);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, []);

  const handleRemove = async (auctionId) => {
    try {
      await wishlistAPI.remove(auctionId);
      toast.success('Removed from wishlist');
      fetch(pagination?.page);
    } catch (err) {
      toast.error(err.response?.data?.message);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div>
      <h2 className="text-xl font-bold mb-6">My Wishlist</h2>
      {items.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <p>Your wishlist is empty</p>
          <Link to="/auctions" className="btn-primary mt-4 inline-block">Browse Auctions</Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => (
              item.auction && (
                <AuctionCard
                  key={item._id}
                  auction={item.auction}
                  isInWishlist={true}
                  onToggleWishlist={handleRemove}
                />
              )
            ))}
          </div>
          <Pagination pagination={pagination} onPageChange={fetch} />
        </>
      )}
    </div>
  );
};

export default Wishlist;

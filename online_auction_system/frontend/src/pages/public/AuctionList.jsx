import { useEffect, useState } from 'react';
import { auctionAPI, categoryAPI, wishlistAPI } from '../../services/api';
import AuctionCard from '../../components/auction/AuctionCard';
import SearchBar from '../../components/ui/SearchBar';
import Pagination from '../../components/ui/Pagination';
import { PageLoader } from '../../components/ui/Spinner';
import useDebounce from '../../hooks/useDebounce';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const AuctionList = () => {
  const { isAuthenticated } = useAuth();
  const [auctions, setAuctions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [filters, setFilters] = useState({
    search: '', category: '', minPrice: '', maxPrice: '', condition: '', sort: 'newest', page: 1,
  });
  const debouncedSearch = useDebounce(filters.search);

  useEffect(() => {
    categoryAPI.getAll().then(({ data }) => setCategories(data.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const fetchAuctions = async () => {
      setLoading(true);
      try {
        const params = {
          page: filters.page,
          limit: 12,
          sort: filters.sort,
          search: debouncedSearch || undefined,
          category: filters.category || undefined,
          minPrice: filters.minPrice || undefined,
          maxPrice: filters.maxPrice || undefined,
          condition: filters.condition || undefined,
        };
        const { data } = await auctionAPI.getAll(params);
        setAuctions(data.data);
        setPagination(data.pagination);
      } catch {
        toast.error('Failed to load auctions');
      } finally {
        setLoading(false);
      }
    };
    fetchAuctions();
  }, [debouncedSearch, filters.category, filters.minPrice, filters.maxPrice, filters.condition, filters.sort, filters.page]);

  const handleToggleWishlist = async (auctionId) => {
    if (!isAuthenticated) {
      toast.error('Please login to add to wishlist');
      return;
    }
    try {
      const { data } = await wishlistAPI.toggle(auctionId);
      setWishlistIds((prev) => {
        const next = new Set(prev);
        if (data.inWishlist) next.add(auctionId);
        else next.delete(auctionId);
        return next;
      });
      toast.success(data.inWishlist ? 'Added to wishlist' : 'Removed from wishlist');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update wishlist');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-8">Browse Auctions</h1>

      <div className="flex flex-col lg:flex-row gap-8">
        <aside className="lg:w-64 flex-shrink-0">
          <div className="card p-4 space-y-4 sticky top-24">
            <SearchBar
              value={filters.search}
              onChange={(v) => setFilters({ ...filters, search: v, page: 1 })}
            />
            <div>
              <label className="label">Category</label>
              <select
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
                className="input"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label">Min Price</label>
                <input type="number" value={filters.minPrice} onChange={(e) => setFilters({ ...filters, minPrice: e.target.value, page: 1 })} className="input" placeholder="0" />
              </div>
              <div>
                <label className="label">Max Price</label>
                <input type="number" value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value, page: 1 })} className="input" placeholder="9999" />
              </div>
            </div>
            <div>
              <label className="label">Condition</label>
              <select value={filters.condition} onChange={(e) => setFilters({ ...filters, condition: e.target.value, page: 1 })} className="input">
                <option value="">Any</option>
                {['new', 'like-new', 'good', 'fair', 'poor'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Sort By</label>
              <select value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value, page: 1 })} className="input">
                <option value="newest">Newest</option>
                <option value="ending_soon">Ending Soon</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="most_bids">Most Bids</option>
              </select>
            </div>
          </div>
        </aside>

        <div className="flex-1">
          {loading ? (
            <PageLoader />
          ) : auctions.length === 0 ? (
            <div className="text-center py-16 text-gray-500">No auctions found</div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {auctions.map((auction) => (
                  <AuctionCard
                    key={auction._id}
                    auction={auction}
                    isInWishlist={wishlistIds.has(auction._id)}
                    onToggleWishlist={handleToggleWishlist}
                  />
                ))}
              </div>
              <Pagination
                pagination={pagination}
                onPageChange={(page) => setFilters({ ...filters, page })}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuctionList;

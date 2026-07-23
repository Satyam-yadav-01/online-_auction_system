import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { auctionAPI } from '../../services/api';
import AuctionCard from '../../components/auction/AuctionCard';
import { PageLoader } from '../../components/ui/Spinner';

const Home = () => {
  const [featured, setFeatured] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [featuredRes, recentRes] = await Promise.all([
          auctionAPI.getFeatured(),
          auctionAPI.getAll({ limit: 8, sort: 'newest' }),
        ]);
        setFeatured(featuredRes.data.data);
        setRecent(recentRes.data.data);
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <PageLoader />;

  return (
    <div>
      <section className="bg-gradient-to-br from-primary-600 to-primary-800 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-6">
            Bid. Win. Own.
          </h1>
          <p className="text-xl text-primary-100 mb-8 max-w-2xl mx-auto">
            Discover unique items in live auctions. Real-time bidding, secure payments, and trusted sellers.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/auctions" className="btn bg-white text-primary-700 hover:bg-primary-50 px-8 py-3 text-lg">
              Browse Auctions
            </Link>
            <Link to="/register" className="btn border-2 border-white text-white hover:bg-white/10 px-8 py-3 text-lg">
              Start Selling
            </Link>
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <h2 className="text-2xl font-bold mb-8">Featured Auctions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featured.map((auction) => (
              <AuctionCard key={auction._id} auction={auction} showWishlist={false} />
            ))}
          </div>
        </section>
      )}

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold">Latest Auctions</h2>
          <Link to="/auctions" className="text-primary-600 hover:underline font-medium">View All</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {recent.map((auction) => (
            <AuctionCard key={auction._id} auction={auction} showWishlist={false} />
          ))}
        </div>
      </section>

      <section className="bg-gray-100 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            {[
              { title: 'Real-Time Bidding', desc: 'Place bids instantly with live updates via WebSocket' },
              { title: 'Secure Payments', desc: 'Pay safely with Stripe or Razorpay integration' },
              { title: 'Trusted Reviews', desc: 'Rate sellers and buyers after each transaction' },
            ].map((item) => (
              <div key={item.title} className="card p-6">
                <h3 className="font-bold text-lg mb-2">{item.title}</h3>
                <p className="text-gray-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
